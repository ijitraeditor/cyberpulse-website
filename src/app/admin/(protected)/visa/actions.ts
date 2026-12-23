"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { visaRequests } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";

export type VisaAdminResult = { ok: true } | { ok: false; errors: Record<string, string[]> };

export async function markLetterSent(id: number): Promise<VisaAdminResult> {
  await requireRole("admin");
  const [res] = await db.update(visaRequests).set({ status: "letter_sent" }).where(eq(visaRequests.id, id));
  if (!res.affectedRows) return { ok: false, errors: { form: ["That request no longer exists. Reload the page."] } };
  revalidatePath("/admin/visa");
  return { ok: true };
}

/** For the admin button: an expired session becomes a message, not a crash. */
export async function markLetterSentAction(id: number): Promise<VisaAdminResult> {
  return guardForm(() => markLetterSent(id));
}
