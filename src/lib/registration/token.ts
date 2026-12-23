import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** A secret for the confirmation link; only its SHA-256 is stored. */
export function newAccessToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenMatches(token: string, hash: string): boolean {
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The token emailed later (receipt, bank instructions). The server can rebuild it
 * from the stored hash and AUTH_SECRET, so the browser's original link keeps working.
 */
export function emailToken(registrationId: number, accessTokenHash: string): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`registration-link:${registrationId}:${accessTokenHash}`).digest("base64url");
}

export function emailTokenMatches(token: string, registrationId: number, accessTokenHash: string): boolean {
  const expected = emailToken(registrationId, accessTokenHash);
  if (!expected) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
