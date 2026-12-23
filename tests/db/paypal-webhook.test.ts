import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { paymentEvents, registrations } from "@/db/schema";
import { seed } from "@/db/seed";
import { FakePayPal } from "./fake-paypal";
import { insertPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock("@/lib/auth-guard", () => ({ requireRole: vi.fn(), AuthGuardError: class extends Error {} }));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

import { completePaypalCheckout, startPaypalCheckout } from "@/lib/registration/service";
import { applyWebhookEvent } from "@/lib/registration/webhook";

const NOW = new Date("2027-05-01T12:00:00Z");
const input = {
  fullName: "Grace Hopper", email: "grace@example.test", affiliation: "Navy", country: "USA",
  category: "academic", mode: "virtual", papers: [{ paperId: "P1", extraPages: 2 }, { paperId: "P2", extraPages: 0 }],
  needsVisa: false, consent: true,
};
const receipts = () => sendMail.mock.calls.filter(([m]) => String(m.subject).includes("receipt"));
const row = async () => (await db.select().from(registrations).where(eq(registrations.regNo, "CP27-0001")))[0];

function completed(id: string, regId: number, orderId: string, value = "950.00") {
  return {
    id,
    event_type: "PAYMENT.CAPTURE.COMPLETED",
    resource: {
      id: `CAP-${orderId}`,
      status: "COMPLETED",
      amount: { currency_code: "USD", value },
      custom_id: String(regId),
      supplementary_data: { related_ids: { order_id: orderId } },
    },
  };
}

function refunded(id: string, captureId: string, value: string, total?: string) {
  return {
    id,
    event_type: "PAYMENT.CAPTURE.REFUNDED",
    resource: {
      id: `REF-${id}`,
      status: "COMPLETED",
      amount: { currency_code: "USD", value },
      ...(total ? { seller_payable_breakdown: { total_refunded_amount: { currency_code: "USD", value: total } } } : {}),
      links: [{ rel: "up", href: `https://api.sandbox.paypal.com/v2/payments/captures/${captureId}` }],
    },
  };
}

let paypal: FakePayPal;
beforeEach(async () => {
  await resetDb();
  await seed();
  await insertPaper("P1");
  await insertPaper("P2");
  paypal = new FakePayPal();
  sendMail.mockReset();
});

async function start() {
  const s = await startPaypalCheckout(input, paypal, NOW);
  if (!s.ok) throw new Error("start failed");
  return { ...s, reg: await row() };
}

describe("applyWebhookEvent", () => {
  it("marks a registration paid when the browser never captured", async () => {
    const { orderId, reg } = await start();
    expect(await applyWebhookEvent(completed("WH-1", reg.id, orderId), NOW)).toBe("applied");
    expect(await row()).toMatchObject({ status: "paid", paypalCaptureId: `CAP-${orderId}` });
    expect(receipts()).toHaveLength(1);
  });

  it("ignores a replayed event", async () => {
    const { orderId, reg } = await start();
    await applyWebhookEvent(completed("WH-1", reg.id, orderId), NOW);
    expect(await applyWebhookEvent(completed("WH-1", reg.id, orderId), NOW)).toBe("duplicate");
    expect(receipts()).toHaveLength(1);
    expect(await db.select().from(paymentEvents)).toHaveLength(1);
  });

  it("sends one receipt when capture and webhook both arrive", async () => {
    const { orderId, reg } = await start();
    await completePaypalCheckout(orderId, paypal, NOW);
    await applyWebhookEvent(completed("WH-1", reg.id, orderId), NOW);
    expect(receipts()).toHaveLength(1);
  });

  it("finds the registration by order id when custom_id is missing", async () => {
    const { orderId, reg } = await start();
    const event = completed("WH-1", reg.id, orderId);
    delete (event.resource as { custom_id?: string }).custom_id;
    await applyWebhookEvent(event, NOW);
    expect((await row()).status).toBe("paid");
  });

  it("flags a completed capture with the wrong amount", async () => {
    const { orderId, reg } = await start();
    await applyWebhookEvent(completed("WH-1", reg.id, orderId, "10.00"), NOW);
    const r = await row();
    expect(r.status).toBe("pending");
    expect(r.reviewNote).toBe("Payment check failed: captured $10 USD, expected $950");
  });

  it("records partial and full refunds", async () => {
    const { orderId } = await start();
    await completePaypalCheckout(orderId, paypal, NOW);
    await applyWebhookEvent(refunded("WH-R1", `CAP-${orderId}`, "200.00"), NOW);
    expect(await row()).toMatchObject({ status: "partially_refunded", refundedCents: 20000 });
    await applyWebhookEvent(refunded("WH-R2", `CAP-${orderId}`, "750.00", "950.00"), NOW);
    expect(await row()).toMatchObject({ status: "refunded", refundedCents: 95000 });
  });

  it("notes a denied payment", async () => {
    const { orderId, reg } = await start();
    const event = { ...completed("WH-D", reg.id, orderId), event_type: "PAYMENT.CAPTURE.DENIED" };
    await applyWebhookEvent(event, NOW);
    expect(await row()).toMatchObject({ status: "pending", reviewNote: "PayPal denied the payment" });
  });

  it("ignores other events", async () => {
    expect(await applyWebhookEvent({ id: "WH-X", event_type: "CHECKOUT.ORDER.APPROVED", resource: {} }, NOW)).toBe("ignored");
  });
});
