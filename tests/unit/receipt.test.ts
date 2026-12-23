import { describe, expect, it } from "vitest";
import type { Paper, Registration, Settings } from "@/db/schema";
import { renderBankInstructions, renderReceipt } from "@/lib/registration/receipt";

const reg = {
  id: 1, edition: 2027, regNo: "CP27-0001", status: "paid", paymentMethod: "paypal",
  category: "academic", mode: "virtual", fullName: "Grace Hopper", email: "g@x.test", affiliation: "Navy",
  jobTitle: null, country: "USA", phone: null, ieeeMemberNo: null, studentInstitution: null, studentId: null,
  dietary: null, accessibility: null, needsVisa: false,
  baseCents: 75000, discountCents: 20000, extraPapersCents: 20000, extraPagesCents: 20000, amountCents: 95000,
  currency: "USD", paypalOrderId: "O1", paypalCaptureId: "CAP1", payerEmail: "g@x.test",
  paidAt: new Date("2027-05-01T14:30:00Z"), refundedCents: 0, refundedAt: null, reviewNote: null,
  accessTokenHash: "0".repeat(64), createdAt: new Date("2027-05-01T14:00:00Z"),
} as Registration;
const papers = [
  { id: 1, edition: 2027, paperId: "P1", title: "Securing grids", authors: "", authorEmails: "", track: null, extraPages: 2 },
  { id: 2, edition: 2027, paperId: "P2", title: "Cloud trust", authors: "", authorEmails: "", track: null, extraPages: 0 },
] as (Paper & { extraPages: number })[];
const settings = {
  id: 1, edition: 2027, conferenceStartsAt: null, conferenceEndsAt: null,
  locationLine: "Messiah University · Mechanicsburg, PA", submissionUrl: null, contactEmail: "chairs@example.org",
  ieeeStatusText: "x", payeeLegalName: null, payeeAddress: "Chennai, India", payeeTaxIds: "PAN ABC",
  bankTransferDetails: null, updatedAt: new Date(0),
} as Settings;

describe("renderReceipt", () => {
  it("lists the registration, line items and payee", () => {
    const mail = renderReceipt(reg, papers, settings);
    expect(mail.subject).toBe("CyberPulse 2027 receipt CP27-0001");
    for (const s of [
      "CP27-0001", "Grace Hopper", "Academician, non-member", "Virtual", "P1: Securing grids (2 extra pages)",
      "Virtual discount", "-$200", "Extra papers", "Extra pages", "Total paid: $950", "CAP1",
      "Futuregen Research Foundation", "Chennai, India", "PAN ABC", "Venue: Messiah University, Mechanicsburg, PA",
      "chairs@example.org", "May 1, 2027",
    ]) {
      expect(mail.text).toContain(s);
    }
    expect(mail.text).not.toMatch(/hosted by messiah/i);
  });

  it("says Bank transfer for offline payments", () => {
    const mail = renderReceipt({ ...reg, status: "paid_offline", paymentMethod: "bank_transfer", paypalCaptureId: null }, papers, settings);
    expect(mail.text).toContain("Payment: Bank transfer");
  });
});

describe("renderBankInstructions", () => {
  it("falls back when no bank details are set", () => {
    const mail = renderBankInstructions({ ...reg, status: "pending", paidAt: null }, papers, settings);
    expect(mail.text).toContain("Amount due: $950");
    expect(mail.text).toContain("Quote CP27-0001 as the payment reference");
    expect(mail.text).toContain("Bank details will be emailed to you by the organizers.");
  });

  it("shows the bank details when set", () => {
    const mail = renderBankInstructions(reg, papers, { ...settings, bankTransferDetails: "IFSC: ABCD0001" });
    expect(mail.text).toContain("IFSC: ABCD0001");
  });
});
