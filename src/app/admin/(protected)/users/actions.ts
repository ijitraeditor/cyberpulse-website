"use server";

import { refresh } from "next/cache";
import { insertUser, removeUser, setUserPasswordHash, setUserRole, type GuardedOutcome } from "@/db/queries/users";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import { hashPassword } from "@/lib/passwords";
import { fieldErrors, newUserSchema, passwordSchema, userRoleSchema } from "@/lib/validation";

export type UserResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type UserFormState = UserResult | null;

const fail = (field: string, message: string): UserResult => ({ ok: false, errors: { [field]: [message] } });
const MISSING = () => fail("form", "That user no longer exists. Reload the page.");

const isId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;

export async function createUser(input: unknown): Promise<UserResult> {
  await requireRole("admin");
  const parsed = newUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const { password, ...user } = parsed.data;
  const outcome = await insertUser({ ...user, passwordHash: await hashPassword(password) });
  if (outcome === "duplicate") return fail("email", "A user with this email already exists");
  refresh();
  return { ok: true };
}

/** Turns the outcome of a guarded role change or deletion into a result. */
function settle(outcome: GuardedOutcome, verb: "delete" | "demote" | "reset"): UserResult {
  if (outcome === "missing") return MISSING();
  if (outcome === "last-admin") return fail("form", "At least one admin is required");
  if (outcome === "self") return fail("form", `You can't ${verb} your own account`);
  if (outcome === "not-owner") return fail("form", "Only the owner can change another admin's account");
  refresh();
  return { ok: true };
}

export async function updateUserRole(id: number, role: "admin" | "editor"): Promise<UserResult> {
  const actor = await requireRole("admin");
  if (!isId(id)) return MISSING();
  const parsed = userRoleSchema.safeParse(role);
  if (!parsed.success) return fail("role", "Choose a role");
  return settle(await setUserRole(id, parsed.data, Number(actor.id)), "demote");
}

export async function deleteUser(id: number): Promise<UserResult> {
  const actor = await requireRole("admin");
  if (!isId(id)) return MISSING();
  return settle(await removeUser(id, Number(actor.id)), "delete");
}

export async function resetPassword(id: number, newPassword: string): Promise<UserResult> {
  const actor = await requireRole("admin");
  if (!isId(id)) return MISSING();
  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) {
    return { ok: false, errors: { password: parsed.error.issues.map((i) => i.message) } };
  }
  return settle(await setUserPasswordHash(id, await hashPassword(parsed.data), Number(actor.id)), "reset");
}

/** useActionState adapter for createUser. */
export async function createUserAction(_prev: UserFormState, formData: FormData): Promise<UserFormState> {
  return guardForm(() => createUser(Object.fromEntries(formData)));
}

/** useActionState adapter for resetPassword. */
export async function resetPasswordAction(
  id: number,
  _prev: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  return guardForm(() => resetPassword(id, String(formData.get("password") ?? "")));
}
