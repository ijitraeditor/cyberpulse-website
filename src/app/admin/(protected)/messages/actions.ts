"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";

export type MessageResult = { ok: true } | { ok: false; errors: Record<string, string[]> };

const MISSING: MessageResult = {
  ok: false,
  errors: { form: ["That message no longer exists. Reload the page."] },
};
const isId = (id: unknown) => Number.isSafeInteger(id) && (id as number) > 0;

/** Keeps the first read time. Returns nothing so it can be a form action. */
export async function markMessageRead(id: number): Promise<void> {
  await requireRole("admin");
  if (!isId(id)) return;
  await db
    .update(contactMessages)
    .set({ readAt: new Date() })
    .where(and(eq(contactMessages.id, id), isNull(contactMessages.readAt)));
  refresh();
}

export async function deleteMessage(id: number): Promise<MessageResult> {
  await requireRole("admin");
  if (!isId(id)) return MISSING;
  const [result] = await db.delete(contactMessages).where(eq(contactMessages.id, id));
  if (result.affectedRows === 0) return MISSING;
  refresh();
  return { ok: true };
}
