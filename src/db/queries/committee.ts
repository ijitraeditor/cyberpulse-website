import { asc, count, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { committeeMembers, type CommitteeMember } from "@/db/schema";
import { groupMembers, type CommitteeGroups } from "@/lib/committee";
import { activeEdition } from "@/lib/edition";

export type { CommitteeMember };

/** Uncached admin read. */
export async function listCommitteeByGroupUncached(): Promise<CommitteeGroups> {
  const rows = await db
    .select()
    .from(committeeMembers)
    .where(eq(committeeMembers.edition, activeEdition()))
    .orderBy(asc(committeeMembers.sortOrder), asc(committeeMembers.id));
  return groupMembers(rows);
}

/** Public read. Cached under cacheComponents; expired by revalidatePublic("committee"). */
export async function listCommitteeByGroup(): Promise<CommitteeGroups> {
  "use cache";
  cacheTag("committee");
  const groups = await listCommitteeByGroupUncached();
  // Seeding does not expire the tag, so keep an empty result short-lived.
  if (Object.values(groups).every((g) => g.length === 0)) cacheLife("minutes");
  return groups;
}

export async function countCommitteeMembers(): Promise<number> {
  const [{ total }] = await db
    .select({ total: count() })
    .from(committeeMembers)
    .where(eq(committeeMembers.edition, activeEdition()));
  return total;
}
