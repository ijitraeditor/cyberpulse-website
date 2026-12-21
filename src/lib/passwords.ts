import bcrypt from "bcryptjs";

/** Single bcrypt cost for seeding, user creation and the timing dummy. */
export const BCRYPT_COST = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

let dummy: Promise<string> | undefined;
/** Lazily computed once, async; compared against when an email is unknown. */
export function getDummyHash(): Promise<string> {
  dummy ??= hashPassword("not-a-real-password");
  return dummy;
}
