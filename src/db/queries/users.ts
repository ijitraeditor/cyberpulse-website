import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export type VerifiedUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "editor";
};

// Compared against when the email is unknown, so timing does not reveal
// whether an account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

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
  const ok = await bcrypt.compare(password, row?.passwordHash ?? DUMMY_HASH);
  if (!row || !ok) return null;
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
  };
}
