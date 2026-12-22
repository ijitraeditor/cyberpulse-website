import { asc, count, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { sponsors, sponsorTiers, type Sponsor, type SponsorTier } from "@/db/schema";
import { activeEdition } from "@/lib/edition";

export type { Sponsor, SponsorTier };

/** Uncached admin read. Ordering by the enum column follows its declared order. */
export async function listSponsorsUncached(): Promise<Sponsor[]> {
  return db
    .select()
    .from(sponsors)
    .where(eq(sponsors.edition, activeEdition()))
    .orderBy(asc(sponsors.tier), asc(sponsors.sortOrder), asc(sponsors.id));
}

/** Uncached admin read. */
export async function listSponsorTiersUncached(): Promise<SponsorTier[]> {
  return db
    .select()
    .from(sponsorTiers)
    .where(eq(sponsorTiers.edition, activeEdition()))
    .orderBy(asc(sponsorTiers.name), asc(sponsorTiers.id));
}

/** Public read. Cached under cacheComponents; expired by revalidatePublic("sponsors"). */
export async function listSponsors(): Promise<Sponsor[]> {
  "use cache";
  cacheTag("sponsors");
  const rows = await listSponsorsUncached();
  if (rows.length === 0) cacheLife("minutes");
  return rows;
}

/** Public read, cached like listSponsors. */
export async function listSponsorTiers(): Promise<SponsorTier[]> {
  "use cache";
  cacheTag("sponsors");
  const rows = await listSponsorTiersUncached();
  // Seeding does not expire the tag, so keep an empty result short-lived.
  if (rows.length === 0) cacheLife("minutes");
  return rows;
}

export async function countSponsors(): Promise<number> {
  const [{ total }] = await db
    .select({ total: count() })
    .from(sponsors)
    .where(eq(sponsors.edition, activeEdition()));
  return total;
}
