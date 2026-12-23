import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { paymentEvents, registrations } from "@/db/schema";
import { seed } from "@/db/seed";
import { PayPalError } from "@/lib/paypal";
import { FakePayPal } from "./fake-paypal";
import { insertPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { sendMail, requireRole, fake } = vi.hoisted(() => ({
  sendMail: vi.fn(),
  requireRole: vi.fn(),
  fake: { current: null as unknown },
}));
vi.mock("@/lib/paypal", async (orig) => ({ ...(await orig<object>()), paypalClient: () => fake.current }));
vi.mock("@/lib/auth-guard", () => ({ requireRole, AuthGuardError: class extends Error {} }));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "198.51.100.7" }) }));

import { registerByBankTransfer } from "@/app/(public)/registration/actions";
import { POST as captureRoute } from "@/app/api/paypal/capture-order/route";
import { completePaypalCheckout, getRegistrationForToken, markPaidOffline, startPaypalCheckout } from "@/lib/registration/service";
import { applyWebhookEvent } from "@/lib/registration/webhook";

const NOW = new Date("2027-05-01T12:00:00Z");
const input = {
  fullName: "Grace Hopper", email: "grace@example.test", affiliation: "Navy", country: "USA",
  category: "academic", mode: "virtual", papers: [{ paperId: "P1", extraPages: 0 }], needsVisa: true, consent: true,
};
let paypal: FakePayPal;

beforeEach(async () => {
  await resetDb();
  await seed();
  await insertPaper("P1");
  paypal = new FakePayPal();
  fake.current = paypal;
  sendMail.mockReset();
  requireRole.mockReset().mockResolvedValue({ id: "1", role: "admin" });
  process.env.AUTH_SECRET = "test-secret-for-links";
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
});

function linkIn(text: string): URL {
  const m = /(https?:\/\/\S+\/registration\/confirmation\?\S+)/.exec(text);
  if (!m) throw new Error(`no confirmation link in:\n${text}`);
  return new URL(m[1]);
}

describe("emails carry a working confirmation link", () => {
  it("the bank-transfer email links to the confirmation page", async () => {
    const r = await registerByBankTransfer(input);
    expect(r.ok).toBe(true);
    const url = linkIn(sendMail.mock.calls[0][0].text);
    expect(await getRegistrationForToken(url.searchParams.get("reg")!, url.searchParams.get("t")!)).not.toBeNull();
  });

  it("the receipt sent when an admin marks it paid links to the page, and the original link still works", async () => {
    const r = await registerByBankTransfer(input);
    if (!r.ok) throw new Error("failed");
    const [row] = await db.select().from(registrations).where(eq(registrations.regNo, r.regNo));
    sendMail.mockReset();
    await markPaidOffline(row.id);
    const receipt = sendMail.mock.calls.find(([m]) => String(m.subject).includes("receipt"))![0];
    const url = linkIn(receipt.text);
    expect(await getRegistrationForToken(r.regNo, url.searchParams.get("t")!)).not.toBeNull();
    expect(await getRegistrationForToken(r.regNo, r.token)).not.toBeNull();
    expect(await getRegistrationForToken(r.regNo, "forged")).toBeNull();
  });
});

describe("webhook reliability", () => {
  it("a webhook whose apply step fails can be applied on PayPal's retry", async () => {
    const s = await startPaypalCheckout(input, paypal, NOW);
    if (!s.ok) throw new Error("start");
    const [reg] = await db.select().from(registrations);
    const event = {
      id: "WH-1",
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: { id: "CAP-1", amount: { currency_code: "USD", value: (reg.amountCents / 100).toFixed(2) }, custom_id: String(reg.id) },
    };
    const spy = vi.spyOn(db, "update").mockImplementationOnce(() => {
      throw new Error("DB timeout");
    });
    await expect(applyWebhookEvent(event, NOW)).rejects.toThrow("DB timeout");
    spy.mockRestore();
    expect(await applyWebhookEvent(event, NOW)).toBe("applied");
    const [after] = await db.select().from(registrations);
    expect(after.status).toBe("paid");
    expect(await db.select().from(paymentEvents)).toHaveLength(1);
  });

  it("CHECKOUT.ORDER.APPROVED captures an order whose browser closed after approval", async () => {
    const s = await startPaypalCheckout(input, paypal, NOW);
    if (!s.ok) throw new Error("start");
    const event = { id: "WH-2", event_type: "CHECKOUT.ORDER.APPROVED", resource: { id: s.orderId, status: "APPROVED" } };
    expect(await applyWebhookEvent(event, NOW, paypal)).toBe("applied");
    const [after] = await db.select().from(registrations);
    expect(after.status).toBe("paid");
    expect(paypal.captures).toBe(1);
  });
});

describe("capture outcomes that are not a plain success", () => {
  it("a PENDING capture tells the payer it is processing, not that they were not charged", async () => {
    const s = await startPaypalCheckout(input, paypal, NOW);
    if (!s.ok) throw new Error("start");
    paypal.next.captureStatus = "PENDING";
    const r = await completePaypalCheckout(s.orderId, paypal, NOW);
    expect(r).toEqual({
      ok: false,
      message: `PayPal is still processing your payment. Please do not pay again: we will email your receipt when it completes. Your reference is ${s.regNo}.`,
    });
    const [after] = await db.select().from(registrations);
    expect(after.status).toBe("pending");
  });

  it("a declined card asks the payer to try another way to pay", async () => {
    const s = await startPaypalCheckout(input, paypal, NOW);
    if (!s.ok) throw new Error("start");
    paypal.captureOrder = async () => {
      throw new PayPalError("declined", 422, "INSTRUMENT_DECLINED");
    };
    const res = await captureRoute(
      new Request("http://localhost/api/paypal/capture-order", { method: "POST", body: JSON.stringify({ orderId: s.orderId }) }),
    );
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({
      ok: false,
      restart: true,
      message: "Your card or PayPal balance was declined. Please choose another way to pay.",
    });
  });
});
