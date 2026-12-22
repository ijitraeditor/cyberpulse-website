import { redirect } from "next/navigation";
import { AuthGuardError, requireRole, type Role, type SessionUser } from "@/lib/auth-guard";

/** requireRole for pages: redirects instead of crashing the screen. */
export async function requirePageRole(...roles: Role[]): Promise<SessionUser> {
  try {
    return await requireRole(...roles);
  } catch (error) {
    if (!(error instanceof AuthGuardError)) throw error;
    redirect(error.code === "FORBIDDEN" ? "/admin" : "/admin/login");
  }
}
