import { auth } from "@/auth";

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

/** Every admin server action must call this first. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const session = await auth();
  const u = session?.user;
  if (!u) throw new AuthGuardError("UNAUTHENTICATED");
  if (!roles.includes(u.role)) throw new AuthGuardError("FORBIDDEN");
  return {
    id: u.id,
    name: u.name ?? "",
    email: u.email ?? "",
    role: u.role,
  };
}
