import type { CaptureResult, PayPalClient } from "@/lib/paypal";

type Order = { amountCents: number; customId: string; invoiceId: string };

/** In-memory PayPal for DB tests. Tweak `next` to simulate failures. */
export class FakePayPal implements PayPalClient {
  orders = new Map<string, Order>();
  captures = 0;
  next: { failCreate?: boolean; captureAmountCents?: number; captureStatus?: string; verify?: boolean } = {};

  async createOrder(i: { amountCents: number; customId: string; invoiceId: string; description: string }) {
    if (this.next.failCreate) throw new Error("PayPal down");
    const id = `ORDER-${this.orders.size + 1}`;
    this.orders.set(id, { amountCents: i.amountCents, customId: i.customId, invoiceId: i.invoiceId });
    return { id };
  }

  async captureOrder(orderId: string): Promise<CaptureResult> {
    const o = this.orders.get(orderId);
    if (!o) throw new Error("unknown order");
    this.captures += 1;
    return {
      status: this.next.captureStatus ?? "COMPLETED",
      captureId: `CAP-${orderId}`,
      amountCents: this.next.captureAmountCents ?? o.amountCents,
      currency: "USD",
      customId: o.customId,
      payerEmail: "buyer@example.test",
    };
  }

  async verifyWebhook() {
    return this.next.verify ?? true;
  }
}
