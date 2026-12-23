import { connection } from "next/server";
import { paypalClient } from "@/lib/paypal";
import { HONEYPOT, registrationAllowed, TOO_MANY } from "@/lib/registration/guard";
import { startPaypalCheckout } from "@/lib/registration/service";

/** The browser sends the form; the server prices it. Any amount in the body is ignored. */
export async function POST(request: Request) {
  await connection();
  if (!registrationAllowed(request.headers)) return Response.json({ message: TOO_MANY }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ message: "Registration could not be submitted." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ message: HONEYPOT }, { status: 400 });
  if (typeof body.company_website === "string" && body.company_website !== "") {
    return Response.json({ message: HONEYPOT }, { status: 400 });
  }
  const result = await startPaypalCheckout(body, paypalClient());
  if (!result.ok) return Response.json(result, { status: 400 });
  return Response.json({ orderId: result.orderId, regNo: result.regNo, token: result.token });
}
