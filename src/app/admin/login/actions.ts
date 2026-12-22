"use server";

import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn } from "@/auth";
import { safeNext } from "@/lib/safe-next";

export type LoginState = { error: string | null };

const GENERIC = "Email or password is incorrect";

const LIMITED = "Too many sign-in attempts. Please try again in a few minutes.";

const schema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: GENERIC };
  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: safeNext(formData.get("next")),
    });
  } catch (e) {
    if (e instanceof AuthError) {
      // The limit itself is enforced in authorize() (src/auth.ts).
      return { error: (e as { code?: string }).code === "rate_limited" ? LIMITED : GENERIC };
    }
    throw e; // redirect signal
  }
  return { error: null };
}
