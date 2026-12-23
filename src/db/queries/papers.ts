import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { papers, registrationPapers, registrations, type Paper } from "@/db/schema";
import { activeEdition } from "@/lib/edition";

/** Statuses whose registration covers its papers (plan Global Constraints). */
export const COVERING_STATUSES = ["paid", "paid_offline", "partially_refunded"] as const;

export type PaperWithCoverage = Paper & { coveredBy: string | null };

export async function findPapersByIds(edition: number, paperIds: string[]): Promise<Paper[]> {
  if (paperIds.length === 0) return [];
  return db.select().from(papers).where(and(eq(papers.edition, edition), inArray(papers.paperId, paperIds)));
}

/** The reg number of a covering registration for this paper, or null. */
export async function coveringRegistration(paperRowId: number, excludeRegistrationId?: number): Promise<string | null> {
  const conditions = [
    eq(registrationPapers.paperRowId, paperRowId),
    inArray(registrations.status, [...COVERING_STATUSES]),
  ];
  if (excludeRegistrationId !== undefined) conditions.push(ne(registrations.id, excludeRegistrationId));
  const [row] = await db
    .select({ regNo: registrations.regNo })
    .from(registrationPapers)
    .innerJoin(registrations, eq(registrations.id, registrationPapers.registrationId))
    .where(and(...conditions))
    .orderBy(asc(registrations.paidAt), asc(registrations.id))
    .limit(1);
  return row?.regNo ?? null;
}

export async function listPapersWithCoverage(filter: { notCovered?: boolean } = {}): Promise<PaperWithCoverage[]> {
  const rows = await db
    .select()
    .from(papers)
    .where(eq(papers.edition, activeEdition()))
    .orderBy(asc(papers.paperId));
  const covers = await db
    .select({ paperRowId: registrationPapers.paperRowId, regNo: registrations.regNo })
    .from(registrationPapers)
    .innerJoin(registrations, eq(registrations.id, registrationPapers.registrationId))
    .where(inArray(registrations.status, [...COVERING_STATUSES]))
    .orderBy(asc(registrations.id));
  const byPaper = new Map<number, string>();
  for (const c of covers) if (c.regNo && !byPaper.has(c.paperRowId)) byPaper.set(c.paperRowId, c.regNo);
  const list = rows.map((p) => ({ ...p, coveredBy: byPaper.get(p.id) ?? null }));
  return filter.notCovered ? list.filter((p) => !p.coveredBy) : list;
}

export async function isPaperLinked(paperRowId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: registrationPapers.registrationId })
    .from(registrationPapers)
    .where(eq(registrationPapers.paperRowId, paperRowId))
    .limit(1);
  return Boolean(row);
}
