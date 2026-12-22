import { desc } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, type ContactMessage } from "@/db/schema";

export type { ContactMessage };

/** Admin only, newest first. Never cached: these are private. */
export async function listMessages(): Promise<ContactMessage[]> {
  return db
    .select()
    .from(contactMessages)
    .orderBy(desc(contactMessages.createdAt), desc(contactMessages.id));
}
