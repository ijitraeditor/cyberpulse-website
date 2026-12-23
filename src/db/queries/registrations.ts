import { and, desc, eq, exists, inArray, isNotNull, like, not, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  papers,
  REGISTRATION_STATUSES,
  registrationPapers,
  registrations,
  type Registration,
  type RegistrationStatus,
} from "@/db/schema";
import { activeEdition } from "@/lib/edition";
import { CATEGORIES, MODES, type Category, type Mode } from "@/lib/pricing";

export type RegistrationFilter = {
  q?: string;
  status?: RegistrationStatus;
  category?: Category;
  mode?: Mode;
  papers?: "yes" | "no";
  visa?: "yes";
  review?: "yes";
};

export type RegistrationListRow = Registration & { paperIds: string[]; extraPages: number };

/** Revenue counts money still held: paid in any form, minus refunds. */
const REVENUE_STATUSES = ["paid", "paid_offline", "partially_refunded", "refunded"] as const;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Reads only known values, so a hand-edited URL cannot inject anything. */
export function parseRegistrationFilter(params: Record<string, string | string[] | undefined>): RegistrationFilter {
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const pick = <T extends string>(k: string, allowed: readonly T[]) => {
    const v = one(k);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
  };
  return {
    q: one("q")?.trim().slice(0, 100) || undefined,
    status: pick("status", REGISTRATION_STATUSES),
    category: pick("category", CATEGORIES),
    mode: pick("mode", MODES),
    papers: pick("papers", ["yes", "no"] as const),
    visa: pick("visa", ["yes"] as const),
    review: pick("review", ["yes"] as const),
  };
}

export function filterToQuery(f: RegistrationFilter): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export async function listRegistrations(f: RegistrationFilter): Promise<RegistrationListRow[]> {
  const where: SQL[] = [eq(registrations.edition, activeEdition())];
  if (f.status) where.push(eq(registrations.status, f.status));
  if (f.category) where.push(eq(registrations.category, f.category));
  if (f.mode) where.push(eq(registrations.mode, f.mode));
  if (f.visa) where.push(eq(registrations.needsVisa, true));
  if (f.review) where.push(isNotNull(registrations.reviewNote));
  if (f.q) {
    const pattern = `%${escapeLike(f.q)}%`;
    where.push(
      or(
        like(registrations.regNo, pattern),
        like(registrations.fullName, pattern),
        like(registrations.email, pattern),
        like(registrations.affiliation, pattern),
      )!,
    );
  }
  if (f.papers) {
    const hasPaper = exists(
      db.select({ one: sql`1` }).from(registrationPapers).where(eq(registrationPapers.registrationId, registrations.id)),
    );
    where.push(f.papers === "yes" ? hasPaper : not(hasPaper));
  }
  const rows = await db.select().from(registrations).where(and(...where)).orderBy(desc(registrations.id));
  if (rows.length === 0) return [];
  const links = await db
    .select({ registrationId: registrationPapers.registrationId, paperId: papers.paperId, extraPages: registrationPapers.extraPages })
    .from(registrationPapers)
    .innerJoin(papers, eq(papers.id, registrationPapers.paperRowId))
    .where(inArray(registrationPapers.registrationId, rows.map((r) => r.id)));
  const byReg = new Map<number, { ids: string[]; pages: number }>();
  for (const l of links) {
    const entry = byReg.get(l.registrationId) ?? { ids: [], pages: 0 };
    entry.ids.push(l.paperId);
    entry.pages += l.extraPages;
    byReg.set(l.registrationId, entry);
  }
  return rows.map((r) => ({ ...r, paperIds: (byReg.get(r.id)?.ids ?? []).sort(), extraPages: byReg.get(r.id)?.pages ?? 0 }));
}

export async function findRegistration(id: number): Promise<Registration | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const [row] = await db
    .select()
    .from(registrations)
    .where(and(eq(registrations.id, id), eq(registrations.edition, activeEdition())));
  return row ?? null;
}

export async function registrationStats(): Promise<{
  byStatus: Record<RegistrationStatus, number>;
  byCategory: Record<Category, number>;
  byMode: Record<Mode, number>;
  revenueCents: number;
}> {
  const rows = await db
    .select({
      status: registrations.status,
      category: registrations.category,
      mode: registrations.mode,
      amountCents: registrations.amountCents,
      refundedCents: registrations.refundedCents,
    })
    .from(registrations)
    .where(eq(registrations.edition, activeEdition()));
  const zero = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  const byStatus = zero(REGISTRATION_STATUSES);
  const byCategory = zero(CATEGORIES);
  const byMode = zero(MODES);
  let revenueCents = 0;
  for (const r of rows) {
    byStatus[r.status] += 1;
    if (r.status === "cancelled") continue;
    byCategory[r.category] += 1;
    byMode[r.mode] += 1;
    if ((REVENUE_STATUSES as readonly string[]).includes(r.status)) revenueCents += r.amountCents - r.refundedCents;
  }
  return { byStatus, byCategory, byMode, revenueCents };
}
