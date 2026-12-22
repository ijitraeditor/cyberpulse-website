import { AuthGuardError } from "@/lib/auth-guard";

const MESSAGES = {
  UNAUTHENTICATED: "Your session expired. Sign in again in a new tab, then save.",
  FORBIDDEN: "You don't have permission to do that.",
};

export type GuardFailure = { ok: false; errors: Record<string, string[]> };

/**
 * For useActionState adapters: a rejected role check becomes a form error, so the
 * screen and what was typed into it stay put. Anything else still throws.
 */
export async function guardForm<T>(save: () => Promise<T>): Promise<T | GuardFailure> {
  try {
    return await save();
  } catch (error) {
    if (!(error instanceof AuthGuardError)) throw error;
    return { ok: false, errors: { form: [MESSAGES[error.code]] } };
  }
}
