import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { registrationConfig, registrationPrices, registrations } from "@/db/schema";
import { seed } from "@/db/seed";
import { FakePayPal } from "./fake-paypal";
import { insertPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { requireRole, sendMail, AuthGuardError } = vi.hoisted(() => {
  class AuthGuardError extends Error {
    constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
      super(code);
    }
  }
  return { requireRole: vi.fn(), sendMail: vi.fn(), AuthGuardError };
});
vi.mock("@/lib/auth-guard", () => ({ requireRole, AuthGuardError }));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

import {
  completePaypalCheckout,
  createRegistration,
  getRegistrationForToken,
  markPaidOffline,
  startPaypalCheckout,
} from "@/lib/registration/service";

const NOW = new Date("2027-05-01T12:00:00Z"); // open, Early Bird
const admin = { id: "1", name: "A", email: "a@x.org", role: "admin" };

const input = (over: object = {}) => ({
  fullName: "Grace Hopper",
  email: "grace@example.test",
  affiliation: "Navy",
  country: "USA",
  category: "academic",
  mode: "virtual",
  papers: [
    { paperId: "P1", extraPages: 2 },
    { paperId: "P2", extraPages: 0 },
  ],
  needsVisa: false,
  consent: true,
  ...over,
});

async function row(regNo: string) {
  const [r] = await db.select().from(registrations).where(eq(registrations.regNo, regNo));
  return r;
}

const receipts = () => sendMail.mock.calls.filter(([m]) => String(m.subject).includes("receipt"));

let paypal: FakePayPal;

beforeEach(async () => {
  await resetDb();
  await seed();
  await insertPaper("P1", "Securing grids");
  await insertPaper("P2", "Cloud trust");
  paypal = new FakePayPal();
  sendMail.mockReset();
  requireRole.mockReset().mockResolvedValue(admin);
  delete process.env.ORGANIZER_NOTIFY_EMAIL;
});

describe("PayPal checkout", () => {
  it("creates a pending registration, then marks it paid after capture", async () => {
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error(JSON.stringify(start));
    expect(start.regNo).toBe("CP27-0001");
    const pending = await row("CP27-0001");
    expect(pending).toMatchObject({ status: "pending", paypalOrderId: start.orderId, amountCents: 95000 });
    expect(paypal.orders.get(start.orderId)).toMatchObject({ amountCents: 95000, customId: String(pending.id), invoiceId: "CP27-0001" });

    const done = await completePaypalCheckout(start.orderId, paypal, NOW);
    expect(done).toEqual({ ok: true, regNo: "CP27-0001" });
    const paid = await row("CP27-0001");
    expect(paid).toMatchObject({ status: "paid", paypalCaptureId: `CAP-${start.orderId}`, payerEmail: "buyer@example.test" });
    expect(paid.paidAt).toEqual(NOW);
    expect(receipts()).toHaveLength(1);
    expect(receipts()[0][0].to).toBe("grace@example.test");
  });

  it("is idempotent: completing twice sends one receipt", async () => {
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error("start failed");
    await completePaypalCheckout(start.orderId, paypal, NOW);
    expect(await completePaypalCheckout(start.orderId, paypal, NOW)).toEqual({ ok: true, regNo: "CP27-0001" });
    expect(receipts()).toHaveLength(1);
  });

  it("notifies the organizer when an address is set", async () => {
    process.env.ORGANIZER_NOTIFY_EMAIL = "chairs@example.test";
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error("start failed");
    await completePaypalCheckout(start.orderId, paypal, NOW);
    const note = sendMail.mock.calls.find(([m]) => m.to === "chairs@example.test")?.[0];
    expect(note.subject).toBe("New registration CP27-0001: Grace Hopper, Academician, non-member, $950");
  });

  it("charges the stored amount even after an admin changes the price", async () => {
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error("start failed");
    await db.update(registrationPrices).set({ amountCents: 99900 }).where(eq(registrationPrices.category, "academic"));
    expect((await completePaypalCheckout(start.orderId, paypal, NOW)).ok).toBe(true);
    expect((await row("CP27-0001")).status).toBe("paid");
  });

  it("keeps a registration pending when the captured amount differs", async () => {
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error("start failed");
    paypal.next.captureAmountCents = 90000;
    const done = await completePaypalCheckout(start.orderId, paypal, NOW);
    expect(done).toEqual({
      ok: false,
      message:
        "We received your payment but could not confirm it automatically. We will email you within 2 working days. Your reference is CP27-0001.",
    });
    const r = await row("CP27-0001");
    expect(r.status).toBe("pending");
    expect(r.reviewNote).toMatch(/^Payment check failed: captured \$900 USD, expected \$950/);
    expect(receipts()).toHaveLength(0);
  });

  it("reports a payment that was not completed", async () => {
    const start = await startPaypalCheckout(input(), paypal, NOW);
    if (!start.ok) throw new Error("start failed");
    paypal.next.captureStatus = "DECLINED";
    expect(await completePaypalCheckout(start.orderId, paypal, NOW)).toEqual({
      ok: false,
      message: "The payment was not completed. You have not been charged.",
    });
  });

  it("flags a duplicate paper when two pending registrations both pay", async () => {
    const one = input({ papers: [{ paperId: "P1", extraPages: 0 }] });
    const a = await startPaypalCheckout(one, paypal, NOW);
    const b = await startPaypalCheckout({ ...one, email: "other@example.test" }, paypal, NOW);
    if (!a.ok || !b.ok) throw new Error("start failed");
    await completePaypalCheckout(a.orderId, paypal, NOW);
    await completePaypalCheckout(b.orderId, paypal, NOW);
    expect((await row("CP27-0001")).reviewNote).toBeNull();
    const second = await row("CP27-0002");
    expect(second.status).toBe("paid");
    expect(second.reviewNote).toBe("Duplicate paper P1: also covered by CP27-0001");
  });

  it("rejects a paper that a paid registration already covers", async () => {
    const one = input({ papers: [{ paperId: "P1", extraPages: 0 }] });
    const a = await startPaypalCheckout(one, paypal, NOW);
    if (!a.ok) throw new Error("start failed");
    await completePaypalCheckout(a.orderId, paypal, NOW);
    const c = await startPaypalCheckout(one, paypal, NOW);
    expect(c).toEqual({ ok: false, errors: { "papers.0": ["Paper P1 is already covered by registration CP27-0001"] } });
  });

  it("rejects an unknown paper", async () => {
    const r = await createRegistration(input({ papers: [{ paperId: "X9", extraPages: 0 }] }), "paypal", NOW);
    expect(r).toEqual({ ok: false, errors: { "papers.0": ["Paper X9 is not on the accepted list"] } });
  });

  it("rejects in person when in-person registration is closed", async () => {
    await db.update(registrationConfig).set({ inPersonClosed: true });
    const r = await createRegistration(input({ mode: "in_person" }), "paypal", NOW);
    expect(r).toEqual({ ok: false, errors: { mode: ["In-person registration is closed. Choose virtual."] } });
  });

  it("rejects before registration opens", async () => {
    const r = await createRegistration(input(), "paypal", new Date("2027-01-01T00:00:00Z"));
    expect(r).toEqual({ ok: false, message: "Registration is not open" });
  });

  it("returns field errors for invalid input", async () => {
    const r = await createRegistration({ ...input(), email: "nope" }, "paypal", NOW);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors?.email).toEqual(["Enter a valid email address"]);
  });

  it("cancels the registration when PayPal cannot create the order", async () => {
    paypal.next.failCreate = true;
    const r = await startPaypalCheckout(input(), paypal, NOW);
    expect(r).toEqual({ ok: false, message: "PayPal is not responding. Please try again in a few minutes." });
    const saved = await row("CP27-0001");
    expect(saved).toMatchObject({ status: "cancelled", reviewNote: "PayPal order could not be created" });
  });

  it("does not let a cancelled registration's papers block a new one", async () => {
    paypal.next.failCreate = true;
    await startPaypalCheckout(input(), paypal, NOW);
    paypal.next.failCreate = false;
    expect((await startPaypalCheckout(input(), paypal, NOW)).ok).toBe(true);
  });

  it("reports an unknown order", async () => {
    expect(await completePaypalCheckout("ORDER-404", paypal, NOW)).toEqual({
      ok: false,
      message: "We could not find this registration.",
    });
  });
});

describe("tokens and offline payments", () => {
  it("finds a registration only with its token", async () => {
    const created = await createRegistration(input(), "bank_transfer", NOW);
    if (!created.ok) throw new Error("create failed");
    const found = await getRegistrationForToken("CP27-0001", created.token);
    expect(found?.papers.map((p) => [p.paperId, p.extraPages])).toEqual([["P1", 2], ["P2", 0]]);
    expect(await getRegistrationForToken("CP27-0001", "wrong")).toBeNull();
    expect(await getRegistrationForToken("CP27-9999", created.token)).toBeNull();
  });

  it("marks a bank transfer paid offline and sends the receipt", async () => {
    const created = await createRegistration(input(), "bank_transfer", NOW);
    if (!created.ok) throw new Error("create failed");
    expect(await markPaidOffline(created.registration.id)).toEqual({ ok: true });
    expect((await row("CP27-0001")).status).toBe("paid_offline");
    expect(receipts()).toHaveLength(1);
  });

  it("refuses an editor", async () => {
    const created = await createRegistration(input(), "bank_transfer", NOW);
    if (!created.ok) throw new Error("create failed");
    requireRole.mockRejectedValue(new AuthGuardError("FORBIDDEN"));
    await expect(markPaidOffline(created.registration.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
