import { eq } from "drizzle-orm";
import { db } from "@/db";
import { paymentEvents, registrations, type Registration } from "@/db/schema";
import { paypalClient, paypalToCents, type PayPalClient } from "@/lib/paypal";
import { completePaypalCheckout, flagPaymentMismatch, markPaid, refundStatus } from "./service";

export type WebhookEvent = { id: string; event_type: string; resource: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const HANDLED = new Set([
  "CHECKOUT.ORDER.APPROVED",
  "PAYMENT.CAPTURE.COMPLETED",
  "PAYMENT.CAPTURE.REFUNDED",
  "PAYMENT.CAPTURE.DENIED",
]);

function cents(value: unknown): number | null {
  try {
    return typeof value === "string" ? paypalToCents(value) : null;
  } catch {
    return null;
  }
}

async function byCustomOrOrder(resource: WebhookEvent["resource"]): Promise<Registration | null> {
  const customId = Number(resource?.custom_id);
  if (Number.isSafeInteger(customId) && customId > 0) {
    const [r] = await db.select().from(registrations).where(eq(registrations.id, customId));
    if (r) return r;
  }
  const orderId = resource?.supplementary_data?.related_ids?.order_id;
  if (typeof orderId === "string" && orderId) {
    const [r] = await db.select().from(registrations).where(eq(registrations.paypalOrderId, orderId));
    if (r) return r;
  }
  return null;
}

function captureIdFromRefund(resource: WebhookEvent["resource"]): string | null {
  const links: { rel?: string; href?: string }[] = Array.isArray(resource?.links) ? resource.links : [];
  const up = links.find((l) => l.rel === "up")?.href ?? "";
  const m = /\/captures\/([^/?#]+)/.exec(up);
  return m ? decodeURIComponent(m[1]) : null;
}

/**
 * Applies a verified PayPal webhook. Each event id is stored first, so a replay
 * (PayPal retries until it gets a 2xx) changes nothing.
 */
export async function applyWebhookEvent(
  event: WebhookEvent,
  now: Date = new Date(),
  paypal?: PayPalClient,
): Promise<"duplicate" | "ignored" | "applied"> {
  if (!event || typeof event.id !== "string" || !event.id) return "ignored";
  try {
    await db.insert(paymentEvents).values({
      eventId: event.id.slice(0, 64),
      eventType: String(event.event_type ?? "").slice(0, 80),
      resourceId: typeof event.resource?.id === "string" ? event.resource.id.slice(0, 64) : null,
      payload: JSON.stringify(event),
      receivedAt: now,
    });
  } catch (error) {
    if ((error as { code?: string; cause?: { code?: string } }).code === "ER_DUP_ENTRY" ||
        (error as { cause?: { code?: string } }).cause?.code === "ER_DUP_ENTRY") {
      return "duplicate";
    }
    throw error;
  }
  if (!HANDLED.has(event.event_type)) return "ignored";
  try {
    return await apply(event, now, paypal);
  } catch (error) {
    // Forget the event so PayPal's retry is applied, not skipped as a duplicate.
    await db.delete(paymentEvents).where(eq(paymentEvents.eventId, event.id.slice(0, 64)));
    throw error;
  }
}

async function apply(event: WebhookEvent, now: Date, paypal?: PayPalClient): Promise<"ignored" | "applied"> {
  const resource = event.resource ?? {};

  if (event.event_type === "CHECKOUT.ORDER.APPROVED") {
    // The payer approved but their browser never reached our capture call.
    if (typeof resource.id !== "string" || !resource.id) return "ignored";
    const result = await completePaypalCheckout(resource.id, paypal ?? paypalClient(), now);
    return result.ok ? "applied" : "ignored";
  }

  if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const reg = await byCustomOrOrder(resource);
    if (!reg) return "ignored";
    if (reg.status !== "pending") return "applied";
    const amount = cents(resource.amount?.value);
    const currency = resource.amount?.currency_code ?? null;
    if (amount !== reg.amountCents || currency !== "USD") {
      await flagPaymentMismatch(reg, amount, currency);
      return "applied";
    }
    await markPaid(reg.id, { captureId: resource.id ?? null, payerEmail: null, method: "paypal" }, now);
    return "applied";
  }

  if (event.event_type === "PAYMENT.CAPTURE.DENIED") {
    const reg = await byCustomOrOrder(resource);
    if (reg?.status === "pending") {
      await db.update(registrations).set({ reviewNote: "PayPal denied the payment" }).where(eq(registrations.id, reg.id));
    }
    return "applied";
  }

  // PAYMENT.CAPTURE.REFUNDED: the resource is the refund; its "up" link names the capture.
  const captureId = captureIdFromRefund(resource);
  if (!captureId) return "ignored";
  const [reg] = await db.select().from(registrations).where(eq(registrations.paypalCaptureId, captureId));
  if (!reg) return "ignored";
  const total = cents(resource.seller_payable_breakdown?.total_refunded_amount?.value);
  const refundedCents = total ?? reg.refundedCents + (cents(resource.amount?.value) ?? 0);
  await db
    .update(registrations)
    .set({ refundedCents, refundedAt: now, status: refundStatus(reg.amountCents, refundedCents) })
    .where(eq(registrations.id, reg.id));
  return "applied";
}
