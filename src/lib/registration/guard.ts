import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/rate-limit";

export const TOO_MANY = "Too many attempts. Please try again in a few minutes.";
export const HONEYPOT = "Registration could not be submitted.";

/** Shared by the PayPal create-order route and the bank-transfer action: 10 per 10 minutes per address. */
export function registrationAllowed(headers: Pick<Headers, "get">): boolean {
  return rateLimit(`register:${clientIp(headers)}`, 10, 10 * 60 * 1000).allowed;
}
