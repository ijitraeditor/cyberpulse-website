import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { importantDates, type ImportantDate } from "@/db/schema";
import { activeEdition } from "@/lib/edition";

export type { ImportantDate };

/** Uncached admin read. */
export async function listDatesUncached(): Promise<ImportantDate[]> {
  return db
    .select()
    .from(importantDates)
    .where(eq(importantDates.edition, activeEdition()))
    .orderBy(asc(importantDates.date), asc(importantDates.sortOrder), asc(importantDates.id));
}

/** Public read. Cached under cacheComponents; expired by revalidatePublic("dates"). */
export async function listDates(): Promise<ImportantDate[]> {
  "use cache";
  cacheTag("dates");
  const rows = await listDatesUncached();
  // Seeding does not expire the tag, so keep an empty result short-lived.
  if (rows.length === 0) cacheLife("minutes");
  return rows;
}
