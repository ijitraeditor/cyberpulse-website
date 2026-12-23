import { connection } from "next/server";
import { paypalClient } from "@/lib/paypal";
import { applyWebhookEvent, type WebhookEvent } from "@/lib/registration/webhook";

/** PayPal retries on any non-2xx, so errors return 500 on purpose. */
export async function POST(request: Request) {
  await connection();
  const raw = await request.text();
  let verified = false;
  try {
    verified = await paypalClient().verifyWebhook(request.headers, raw);
  } catch (error) {
    console.error("PayPal webhook verification failed", error instanceof Error ? error.message : error);
    return Response.json({ ok: false }, { status: 500 });
  }
  if (!verified) return Response.json({ ok: false }, { status: 400 });
  try {
    await applyWebhookEvent(JSON.parse(raw) as WebhookEvent);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("PayPal webhook could not be applied", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
