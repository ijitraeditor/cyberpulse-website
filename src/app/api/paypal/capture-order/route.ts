import { connection } from "next/server";
import { PayPalError, paypalClient } from "@/lib/paypal";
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
    if (error instanceof PayPalError && error.issue === "INSTRUMENT_DECLINED") {
      // PayPal's guidance: restart the buttons so the payer can pick another funding source.
      return Response.json(
        { ok: false, restart: true, message: "Your card or PayPal balance was declined. Please choose another way to pay." },
        { status: 422 },
      );
    }
    console.error("PayPal capture failed", error instanceof Error ? error.message : error);
    return Response.json(
      { ok: false, message: "We could not reach PayPal to confirm your payment. Please contact us before paying again." },
      { status: 502 },
    );
  }
}
