import type { Paper, Registration, Settings } from "@/db/schema";
import type { Mail } from "@/lib/email";
import { CATEGORY_LABELS, formatUsd, MODE_LABELS } from "@/lib/pricing";

export type ReceiptPaper = Paper & { extraPages: number };
export type ReceiptLine = { label: string; cents: number };

const PAYEE_DEFAULT = "Futuregen Research Foundation";
const VENUE = "Venue: Messiah University, Mechanicsburg, PA";

/** Line items shared by the receipt email and the confirmation page. */
export function receiptLines(reg: Registration): ReceiptLine[] {
  const lines: ReceiptLine[] = [{ label: `${CATEGORY_LABELS[reg.category]} (${MODE_LABELS[reg.mode]})`, cents: reg.baseCents }];
  if (reg.discountCents) lines.push({ label: "Virtual discount", cents: -reg.discountCents });
  if (reg.extraPapersCents) lines.push({ label: "Extra papers", cents: reg.extraPapersCents });
  if (reg.extraPagesCents) lines.push({ label: "Extra pages", cents: reg.extraPagesCents });
  return lines;
}

export function money(cents: number): string {
  return cents < 0 ? `-${formatUsd(-cents)}` : formatUsd(cents);
}

export function formatPaidAt(d: Date): string {
  return `${new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    dateStyle: "long",
    timeStyle: "short",
  })
    .format(d)
    .replace(/\u202f/g, " ")} US Eastern`;
}

export function paperLine(p: ReceiptPaper): string {
  const extra = p.extraPages ? ` (${p.extraPages} extra page${p.extraPages === 1 ? "" : "s"})` : "";
  return `${p.paperId}: ${p.title}${extra}`;
}

function payeeBlock(settings: Settings): string[] {
  return [
    `Payee: ${settings.payeeLegalName ?? PAYEE_DEFAULT}`,
    ...(settings.payeeAddress ? [settings.payeeAddress] : []),
    ...(settings.payeeTaxIds ? [settings.payeeTaxIds] : []),
  ];
}

function summary(reg: Registration, papers: ReceiptPaper[]): string[] {
  return [
    `Registration number: ${reg.regNo}`,
    `Name: ${reg.fullName}`,
    `Category: ${CATEGORY_LABELS[reg.category]}`,
    `Attendance: ${MODE_LABELS[reg.mode]}`,
    ...(papers.length ? ["Papers:", ...papers.map((p) => `  ${paperLine(p)}`)] : []),
    "",
    ...receiptLines(reg).map((l) => `${l.label}: ${money(l.cents)}`),
  ];
}

function footer(settings: Settings): string[] {
  return ["", VENUE, ...(settings.contactEmail ? [`Questions: ${settings.contactEmail}`] : [])];
}

function linkBlock(link: string | null, needsVisa: boolean): string[] {
  if (!link) return [];
  return [
    "",
    needsVisa ? "View your registration and request your visa invitation letter:" : "View your registration:",
    link,
  ];
}

export function renderReceipt(
  reg: Registration,
  papers: ReceiptPaper[],
  settings: Settings,
  link: string | null = null,
): Omit<Mail, "to"> {
  const payment =
    reg.paymentMethod === "bank_transfer" || !reg.paypalCaptureId
      ? "Payment: Bank transfer"
      : `Payment: PayPal, transaction ${reg.paypalCaptureId}`;
  const text = [
    `Thank you for registering for CyberPulse 2027.`,
    "",
    ...summary(reg, papers),
    `Total paid: ${formatUsd(reg.amountCents)}`,
    ...(reg.paidAt ? [`Date paid: ${formatPaidAt(reg.paidAt)}`] : []),
    payment,
    ...linkBlock(link, reg.needsVisa),
    "",
    ...payeeBlock(settings),
    ...footer(settings),
  ].join("\n");
  return { subject: `CyberPulse 2027 receipt ${reg.regNo}`, text };
}

export function renderBankInstructions(
  reg: Registration,
  papers: ReceiptPaper[],
  settings: Settings,
  link: string | null = null,
): Omit<Mail, "to"> {
  const text = [
    `Your CyberPulse 2027 registration is saved. It is confirmed once your bank transfer arrives.`,
    "",
    ...summary(reg, papers),
    `Amount due: ${formatUsd(reg.amountCents)}`,
    "",
    `Quote ${reg.regNo} as the payment reference.`,
    settings.bankTransferDetails ?? "Bank details will be emailed to you by the organizers.",
    ...linkBlock(link, false),
    "",
    ...payeeBlock(settings),
    ...footer(settings),
  ].join("\n");
  return { subject: `CyberPulse 2027 registration ${reg.regNo}: payment by bank transfer`, text };
}
