"use server";

import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { importantDates } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import { activeEdition } from "@/lib/edition";
import { revalidatePublic } from "@/lib/revalidate";
import { importantDateSchema } from "@/lib/validation";

export type DateResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type DateFormState = DateResult | null;

const MISSING: DateResult = { ok: false, errors: { form: ["That date no longer exists. Reload the page."] } };

function parse(input: unknown) {
  const parsed = importantDateSchema.safeParse(input);
  if (parsed.success) return { data: parsed.data };
  const errors: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    (errors[key] ??= []).push(issue.message);
  }
  return { errors };
}

/** A date of the active edition. */
const inEdition = (id: number) =>
  and(eq(importantDates.id, id), eq(importantDates.edition, activeEdition()));

async function exists(id: number): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id < 1) return false;
  const rows = await db.select({ id: importantDates.id }).from(importantDates).where(inEdition(id));
  return rows.length > 0;
}

export async function createDate(input: unknown): Promise<DateResult> {
  await requireRole("admin", "editor");
  const { data, errors } = parse(input);
  if (!data) return { ok: false, errors };
  const edition = activeEdition();
  // Same-day deadlines keep the order they were added in.
  const [{ last }] = await db
    .select({ last: max(importantDates.sortOrder) })
    .from(importantDates)
    .where(eq(importantDates.edition, edition));
  await db.insert(importantDates).values({ ...data, edition, sortOrder: (last ?? -1) + 1 });
  revalidatePublic("dates");
  return { ok: true };
}

export async function updateDate(id: number, input: unknown): Promise<DateResult> {
  await requireRole("admin", "editor");
  const { data, errors } = parse(input);
  if (!data) return { ok: false, errors };
  if (!(await exists(id))) return MISSING;
  await db.update(importantDates).set(data).where(inEdition(id));
  revalidatePublic("dates");
  return { ok: true };
}

export async function deleteDate(id: number): Promise<DateResult> {
  await requireRole("admin", "editor");
  if (!(await exists(id))) return MISSING;
  await db.delete(importantDates).where(inEdition(id));
  revalidatePublic("dates");
  return { ok: true };
}

/** useActionState adapter: a null id creates, otherwise updates. */
export async function saveDate(
  id: number | null,
  _prev: DateFormState,
  formData: FormData,
): Promise<DateFormState> {
  const input = {
    label: String(formData.get("label") ?? ""),
    date: String(formData.get("date") ?? ""),
    extended: formData.get("extended") === "on",
  };
  return guardForm(() => (id === null ? createDate(input) : updateDate(id, input)));
}
