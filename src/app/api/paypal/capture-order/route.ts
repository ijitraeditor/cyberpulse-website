import { connection } from "next/server";
import { paypalClient } from "@/lib/paypal";
import { completePaypalCheckout } from "@/lib/registration/service";

export async function POST(request: Request) {
  await connection();
  let orderId: unknown;
  try {
    orderId = ((await request.json()) as { orderId?: unknown })?.orderId;
  } catch {
    orderId = undefined;
  }
  if (typeof orderId !== "string") {
    return Response.json({ ok: false, message: "We could not find this registration." }, { status: 400 });
  }
  try {
    const result = await completePaypalCheckout(orderId, paypalClient());
    if (!result.ok) return Response.json(result, { status: 400 });
    return Response.json({ regNo: result.regNo });
  } catch (error) {
    console.error("PayPal capture failed", error instanceof Error ? error.message : error);
    return Response.json(
      { ok: false, message: "We could not reach PayPal to confirm your payment. Please contact us before paying again." },
      { status: 502 },
    );
  }
}
