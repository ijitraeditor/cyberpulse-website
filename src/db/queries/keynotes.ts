import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { keynotes, type Keynote } from "@/db/schema";
import { activeEdition } from "@/lib/edition";

export type { Keynote };

/** Uncached admin read, in display order. */
export async function listKeynotesUncached(): Promise<Keynote[]> {
  return db
    .select()
    .from(keynotes)
    .where(eq(keynotes.edition, activeEdition()))
    .orderBy(asc(keynotes.sortOrder), asc(keynotes.id));
}

/** Public read. Cached under cacheComponents; expired by revalidatePublic("keynotes"). */
export async function listKeynotes(): Promise<Keynote[]> {
  "use cache";
  cacheTag("keynotes");
  const rows = await listKeynotesUncached();
  // Seeding does not expire the tag, so keep an empty result short-lived.
  if (rows.length === 0) cacheLife("minutes");
  return rows;
}
