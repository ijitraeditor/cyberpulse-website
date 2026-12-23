import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { papers, registrationPapers, registrations, type Registration } from "@/db/schema";
import { coveringRegistration, findPapersByIds } from "@/db/queries/papers";
import { getPricingConfigUncached } from "@/db/queries/pricing";
import { getSettingsStrict } from "@/db/queries/settings";
import { requireRole } from "@/lib/auth-guard";
import { activeEdition } from "@/lib/edition";
import { sendMail } from "@/lib/email";
import type { PayPalClient } from "@/lib/paypal";
import { CATEGORY_LABELS, formatUsd, getPrice, registrationState } from "@/lib/pricing";
import { renderReceipt, type ReceiptPaper } from "./receipt";
import { registrationSchema } from "./schema";
import { siteUrl } from "@/lib/site-url";
import { emailToken, emailTokenMatches, newAccessToken, tokenMatches } from "./token";

export type Fail = { ok: false; errors?: Record<string, string[]>; message?: string };
export type PaymentMethod = "paypal" | "bank_transfer";

const fieldFail = (field: string, message: string): Fail => ({ ok: false, errors: { [field]: [message] } });

export function regNoFor(edition: number, id: number): string {
  return `CP${String(edition % 100).padStart(2, "0")}-${String(id).padStart(4, "0")}`;
}

function zodErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length ? issue.path.map(String).join(".") : "form";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

async function findById(id: number): Promise<Registration | null> {
  const [row] = await db.select().from(registrations).where(eq(registrations.id, id));
  return row ?? null;
}

export async function papersFor(registrationId: number): Promise<ReceiptPaper[]> {
  const rows = await db
    .select({ paper: papers, extraPages: registrationPapers.extraPages })
    .from(registrationPapers)
    .innerJoin(papers, eq(papers.id, registrationPapers.paperRowId))
    .where(eq(registrationPapers.registrationId, registrationId))
    .orderBy(asc(papers.paperId));
  return rows.map((r) => ({ ...r.paper, extraPages: r.extraPages }));
}

/**
 * Validates, prices on the server and saves a pending registration with its papers.
 * The browser's own price is never read.
 */
export async function createRegistration(
  input: unknown,
  method: PaymentMethod,
  now: Date = new Date(),
): Promise<{ ok: true; registration: Registration; token: string } | Fail> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error.issues) };
  const v = parsed.data;

  const cfg = await getPricingConfigUncached();
  if (registrationState(now, cfg) !== "open") return { ok: false, message: "Registration is not open" };
  if (v.mode === "in_person" && cfg.inPersonClosed) {
    return fieldFail("mode", "In-person registration is closed. Choose virtual.");
  }

  const edition = activeEdition();
  const found = await findPapersByIds(edition, v.papers.map((p) => p.paperId));
  const byId = new Map(found.map((p) => [p.paperId.toLowerCase(), p]));
  const errors: Record<string, string[]> = {};
  const links: { paperRowId: number; extraPages: number }[] = [];
  for (const [i, p] of v.papers.entries()) {
    const paper = byId.get(p.paperId.toLowerCase());
    if (!paper) {
      errors[`papers.${i}`] = [`Paper ${p.paperId} is not on the accepted list`];
      continue;
    }
    const covered = await coveringRegistration(paper.id);
    if (covered) {
      errors[`papers.${i}`] = [`Paper ${paper.paperId} is already covered by registration ${covered}`];
      continue;
    }
    links.push({ paperRowId: paper.id, extraPages: p.extraPages });
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const price = getPrice({ category: v.category, mode: v.mode, now, papers: v.papers }, cfg);
  const { token, hash } = newAccessToken();
  const id = await db.transaction(async (tx) => {
    const [res] = await tx.insert(registrations).values({
      edition,
      paymentMethod: method,
      category: v.category,
      mode: v.mode,
      fullName: v.fullName,
      email: v.email,
      affiliation: v.affiliation,
      jobTitle: v.jobTitle ?? null,
      country: v.country,
      phone: v.phone ?? null,
      ieeeMemberNo: v.ieeeMemberNo ?? null,
      studentInstitution: v.studentInstitution ?? null,
      studentId: v.studentId ?? null,
      dietary: v.dietary ?? null,
      accessibility: v.accessibility ?? null,
      needsVisa: v.needsVisa,
      baseCents: price.baseCents,
      discountCents: price.discountCents,
      extraPapersCents: price.extraPapersCents,
      extraPagesCents: price.extraPagesCents,
      amountCents: price.totalCents,
      accessTokenHash: hash,
      createdAt: now,
    });
    const newId = Number(res.insertId);
    await tx.update(registrations).set({ regNo: regNoFor(edition, newId) }).where(eq(registrations.id, newId));
    if (links.length) {
      await tx.insert(registrationPapers).values(links.map((l) => ({ registrationId: newId, ...l })));
    }
    return newId;
  });
  const registration = await findById(id);
  if (!registration) throw new Error("Registration vanished after insert");
  return { ok: true, registration, token };
}

export async function startPaypalCheckout(
  input: unknown,
  paypal: PayPalClient,
  now: Date = new Date(),
): Promise<{ ok: true; orderId: string; regNo: string; token: string } | Fail> {
  const created = await createRegistration(input, "paypal", now);
  if (!created.ok) return created;
  const reg = created.registration;
  const regNo = reg.regNo!;
  try {
    const order = await paypal.createOrder({
      amountCents: reg.amountCents,
      customId: String(reg.id),
      invoiceId: regNo,
      description: `CyberPulse 2027 registration ${regNo}`,
    });
    await db.update(registrations).set({ paypalOrderId: order.id }).where(eq(registrations.id, reg.id));
    return { ok: true, orderId: order.id, regNo, token: created.token };
  } catch (error) {
    console.error("PayPal createOrder failed", regNo, error instanceof Error ? error.message : error);
    await db
      .update(registrations)
      .set({ status: "cancelled", reviewNote: "PayPal order could not be created" })
      .where(eq(registrations.id, reg.id));
    return { ok: false, message: "PayPal is not responding. Please try again in a few minutes." };
  }
}

/** The confirmation page link for emails, or null when AUTH_SECRET is not set. */
export function confirmationLink(reg: Registration): string | null {
  const t = emailToken(reg.id, reg.accessTokenHash);
  if (!t || !reg.regNo) return null;
  return `${siteUrl()}/registration/confirmation?reg=${encodeURIComponent(reg.regNo)}&t=${t}`;
}

async function appendNote(id: number, note: string): Promise<void> {
  const current = await findById(id);
  const next = current?.reviewNote ? `${current.reviewNote}; ${note}` : note;
  await db.update(registrations).set({ reviewNote: next.slice(0, 500) }).where(eq(registrations.id, id));
}

/** Records a capture that does not match what the registration owes. */
export async function flagPaymentMismatch(reg: Registration, amountCents: number | null, currency: string | null) {
  const captured = [amountCents === null ? "an unknown amount" : formatUsd(amountCents), currency].filter(Boolean).join(" ");
  await appendNote(reg.id, `Payment check failed: captured ${captured}, expected ${formatUsd(reg.amountCents)}`);
}

/**
 * pending → paid (or paid_offline), exactly once: the conditional update decides who
 * won when the capture route and the webhook race, and only the winner sends mail.
 */
export async function markPaid(
  registrationId: number,
  p: { captureId: string | null; payerEmail: string | null; method: "paypal" | "offline" },
  now: Date = new Date(),
): Promise<boolean> {
  const [res] = await db
    .update(registrations)
    .set({
      status: p.method === "offline" ? "paid_offline" : "paid",
      paypalCaptureId: p.captureId,
      payerEmail: p.payerEmail,
      paidAt: now,
    })
    .where(and(eq(registrations.id, registrationId), eq(registrations.status, "pending")));
  if (res.affectedRows === 0) return false;

  const linked = await papersFor(registrationId);
  for (const paper of linked) {
    const other = await coveringRegistration(paper.id, registrationId);
    if (other) await appendNote(registrationId, `Duplicate paper ${paper.paperId}: also covered by ${other}`);
  }
  const reg = await findById(registrationId);
  if (!reg) return true;
  await sendPaidEmails(reg, linked);
  return true;
}

async function sendPaidEmails(reg: Registration, linked: ReceiptPaper[]): Promise<void> {
  try {
    const settings = await getSettingsStrict();
    await sendMail({ to: reg.email, ...renderReceipt(reg, linked, settings, confirmationLink(reg)) });
    const organizer = process.env.ORGANIZER_NOTIFY_EMAIL;
    if (organizer) {
      await sendMail({
        to: organizer,
        subject: `New registration ${reg.regNo}: ${reg.fullName}, ${CATEGORY_LABELS[reg.category]}, ${formatUsd(reg.amountCents)}`,
        text: [
          `${reg.fullName} <${reg.email}>, ${reg.affiliation}, ${reg.country}`,
          `Papers: ${linked.map((p) => p.paperId).join(", ") || "none"}`,
          ...(reg.reviewNote ? [`Needs review: ${reg.reviewNote}`] : []),
        ].join("\n"),
      });
    }
  } catch (error) {
    // The payment is recorded either way; a mail failure must not undo it.
    console.error("Could not send registration emails", reg.regNo, error);
  }
}

export async function completePaypalCheckout(
  orderId: string,
  paypal: PayPalClient,
  now: Date = new Date(),
): Promise<{ ok: true; regNo: string } | Fail> {
  if (typeof orderId !== "string" || orderId.length === 0 || orderId.length > 64) {
    return { ok: false, message: "We could not find this registration." };
  }
  const [reg] = await db.select().from(registrations).where(eq(registrations.paypalOrderId, orderId));
  if (!reg) return { ok: false, message: "We could not find this registration." };
  const regNo = reg.regNo!;
  if (reg.status !== "pending") {
    return reg.status === "cancelled"
      ? { ok: false, message: "This registration was cancelled. Please start again." }
      : { ok: true, regNo };
  }

  const capture = await paypal.captureOrder(orderId);
  if (capture.status === "PENDING") {
    // eCheck or a PayPal review: the money moves later and the webhook records it.
    return {
      ok: false,
      message: `PayPal is still processing your payment. Please do not pay again: we will email your receipt when it completes. Your reference is ${regNo}.`,
    };
  }
  if (capture.status !== "COMPLETED") {
    return { ok: false, message: "The payment was not completed. You have not been charged." };
  }
  const matches =
    capture.amountCents === reg.amountCents && capture.currency === "USD" && capture.customId === String(reg.id);
  if (!matches) {
    await flagPaymentMismatch(reg, capture.amountCents, capture.currency);
    return {
      ok: false,
      message: `We received your payment but could not confirm it automatically. We will email you within 2 working days. Your reference is ${regNo}.`,
    };
  }
  await markPaid(reg.id, { captureId: capture.captureId, payerEmail: capture.payerEmail, method: "paypal" }, now);
  return { ok: true, regNo };
}

export async function getRegistrationForToken(
  regNo: string,
  token: string,
): Promise<(Registration & { papers: ReceiptPaper[] }) | null> {
  if (typeof regNo !== "string" || typeof token !== "string" || !token || regNo.length > 20) return null;
  const [reg] = await db.select().from(registrations).where(eq(registrations.regNo, regNo));
  if (!reg) return null;
  if (!tokenMatches(token, reg.accessTokenHash) && !emailTokenMatches(token, reg.id, reg.accessTokenHash)) return null;
  return { ...reg, papers: await papersFor(reg.id) };
}

export type AdminResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
const adminFail = (message: string): AdminResult => ({ ok: false, errors: { form: [message] } });

export async function markPaidOffline(id: number): Promise<AdminResult> {
  await requireRole("admin");
  const reg = await findById(id);
  if (!reg) return adminFail("That registration no longer exists. Reload the page.");
  if (reg.status !== "pending") return adminFail("Only a pending registration can be marked paid.");
  await markPaid(id, { captureId: null, payerEmail: null, method: "offline" });
  return { ok: true };
}

export async function cancelRegistration(id: number): Promise<AdminResult> {
  await requireRole("admin");
  const [res] = await db
    .update(registrations)
    .set({ status: "cancelled" })
    .where(and(eq(registrations.id, id), eq(registrations.status, "pending")));
  return res.affectedRows ? { ok: true } : adminFail("Only a pending registration can be cancelled.");
}

/** Refund statuses shared with the webhook. */
export function refundStatus(amountCents: number, refundedCents: number): "refunded" | "partially_refunded" {
  return refundedCents >= amountCents ? "refunded" : "partially_refunded";
}

/** For offline payments only; PayPal refunds arrive by webhook. `cents` is the total refunded so far. */
export async function recordManualRefund(id: number, cents: number, now: Date = new Date()): Promise<AdminResult> {
  await requireRole("admin");
  const reg = await findById(id);
  if (!reg) return adminFail("That registration no longer exists. Reload the page.");
  if (reg.status !== "paid_offline" && !(reg.paymentMethod === "bank_transfer" && reg.status === "partially_refunded")) {
    return adminFail("Refunds for PayPal payments are recorded automatically. Issue them in PayPal.");
  }
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > reg.amountCents) {
    return { ok: false, errors: { refund: [`Enter an amount up to ${formatUsd(reg.amountCents)}`] } };
  }
  await db
    .update(registrations)
    .set({ refundedCents: cents, refundedAt: now, status: refundStatus(reg.amountCents, cents) })
    .where(eq(registrations.id, id));
  return { ok: true };
}
