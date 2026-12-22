import bcrypt from "bcryptjs";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { getDummyHash } from "@/lib/passwords";

export type VerifiedUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "editor";
};

/** A user as the app sees it: never carries the password hash. */
export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

const publicColumns = { id: users.id, name: users.name, email: users.email, role: users.role };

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

export async function listUsers(): Promise<PublicUser[]> {
  return db.select(publicColumns).from(users).orderBy(asc(users.name), asc(users.id));
}

export async function findUserById(id: number): Promise<PublicUser | null> {
  const [row] = await db.select(publicColumns).from(users).where(eq(users.id, id)).limit(1);
  return row ?? null;
}

/** `email` must already be trimmed and lowercased. */
export async function insertUser(
  values: Omit<typeof users.$inferInsert, "id" | "createdAt">,
): Promise<"ok" | "duplicate"> {
  try {
    await db.insert(users).values(values);
    return "ok";
  } catch (error) {
    // The unique index decides, so two concurrent creates cannot both succeed.
    const { cause } = error as { cause?: { code?: string } };
    if (cause?.code === "ER_DUP_ENTRY") return "duplicate";
    throw error;
  }
}

export async function setUserPasswordHash(id: number, passwordHash: string): Promise<"ok" | "missing"> {
  const [result] = await db.update(users).set({ passwordHash }).where(eq(users.id, id));
  return result.affectedRows === 0 ? "missing" : "ok";
}

export type GuardedOutcome = "ok" | "missing" | "last-admin" | "self";
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Runs `write` unless it would remove the last admin, or the actor's own admin
 * access. The admin rows stay locked until commit, so two concurrent changes
 * queue up and the second one counts what the first one left.
 */
async function guarded(
  id: number,
  actorId: number,
  losesAdmin: boolean,
  write: (tx: Transaction) => Promise<unknown>,
): Promise<GuardedOutcome> {
  return db.transaction(async (tx) => {
    const admins = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "admin"))
      .for("update");
    const [target] = await tx.select({ id: users.id }).from(users).where(eq(users.id, id)).for("update");
    if (!target) return "missing";
    if (losesAdmin && admins.some((a) => a.id === id)) {
      if (admins.length === 1) return "last-admin";
      if (id === actorId) return "self";
    }
    await write(tx);
    return "ok";
  });
}

export function setUserRole(id: number, role: User["role"], actorId: number) {
  return guarded(id, actorId, role !== "admin", (tx) =>
    tx.update(users).set({ role }).where(eq(users.id, id)),
  );
}

export function removeUser(id: number, actorId: number) {
  return guarded(id, actorId, true, (tx) => tx.delete(users).where(eq(users.id, id)));
}
