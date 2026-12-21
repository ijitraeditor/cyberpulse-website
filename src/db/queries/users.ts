import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getDummyHash } from "@/lib/passwords";

export type VerifiedUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "editor";
};

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<VerifiedUser | null> {
  const normalized = email.trim().toLowerCase();
  // MySQL's default collation is case-insensitive; lowercasing keeps this
  // correct regardless of collation.
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);
  const ok = await bcrypt.compare(password, row?.passwordHash ?? (await getDummyHash()));
  if (!row || !ok) return null;
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
  };
}
