import { auth } from "@/auth";
import { findUserById } from "@/db/queries/users";

export type Role = "admin" | "editor";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/** Thrown by requireRole. Distinct from next-auth's own AuthError. */
export class AuthGuardError extends Error {
  constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
    super(code);
    this.name = "AuthGuardError";
  }
}

/**
 * The signed-in user as stored now, or null. The session token only says who
 * they are: name, email and role are re-read, so demoting or deleting a user
 * takes effect on their next request.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const id = Number(session?.user?.id);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const row = await findUserById(id);
  return row && { id: String(row.id), name: row.name, email: row.email, role: row.role };
}

/** Every admin server action must call this first. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthGuardError("UNAUTHENTICATED");
  if (!roles.includes(user.role)) throw new AuthGuardError("FORBIDDEN");
  return user;
}
