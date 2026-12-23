"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { papers } from "@/db/schema";
import { findPapersByIds, isPaperLinked } from "@/db/queries/papers";
import { requireRole } from "@/lib/auth-guard";
import { mapCmtRows, parseCsv } from "@/lib/csv";
import { activeEdition } from "@/lib/edition";
import { guardForm } from "@/lib/form-guard";
import { fieldErrors } from "@/lib/validation";

type Errors = Record<string, string[]>;
export type ImportResult =
  | { ok: true; inserted: number; updated: number; skipped: { line: number; reason: string }[] }
  | { ok: false; errors: Errors };
export type ImportFormState = ImportResult | null;
export type PaperResult = { ok: true } | { ok: false; errors: Errors };
export type PaperFormState = PaperResult | null;

const MAX_CSV_BYTES = 2 * 1024 * 1024;
const fail = (field: string, message: string) => ({ ok: false as const, errors: { [field]: [message] } });

async function runImport(formData: FormData): Promise<ImportResult> {
  await requireRole("admin");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("file", "Choose a CSV file");
  if (file.size > MAX_CSV_BYTES) return fail("file", "The file is larger than 2 MB");
  let mapped: ReturnType<typeof mapCmtRows>;
  try {
    mapped = mapCmtRows(parseCsv(await file.text()));
  } catch (error) {
    return fail("file", error instanceof Error ? error.message : "The file could not be read");
  }
  const edition = activeEdition();
  const existing = new Set(
    (await findPapersByIds(edition, mapped.papers.map((p) => p.paperId))).map((p) => p.paperId),
  );
  await db.transaction(async (tx) => {
    for (const p of mapped.papers) {
      await tx
        .insert(papers)
        .values({ edition, ...p })
        .onDuplicateKeyUpdate({ set: { title: p.title, authors: p.authors, authorEmails: p.authorEmails, track: p.track } });
    }
  });
  revalidatePath("/admin/papers");
  const updated = mapped.papers.filter((p) => existing.has(p.paperId)).length;
  return { ok: true, inserted: mapped.papers.length - updated, updated, skipped: mapped.skipped };
}

/** useActionState adapter for the CSV import form (file field `file`). */
export async function importPapers(_prev: ImportFormState, formData: FormData): Promise<ImportFormState> {
  return guardForm(() => runImport(formData));
}

const paperSchema = z.object({
  paperId: z.string().trim().min(1, "Enter the paper ID").max(40),
  title: z.string().trim().min(1, "Enter the title").max(500),
  authors: z.string().trim().max(5000),
  authorEmails: z.string().trim().max(5000),
  track: z.string().trim().max(255),
});

async function runSave(id: number | null, formData: FormData): Promise<PaperResult> {
  await requireRole("admin");
  const text = (k: string) => String(formData.get(k) ?? "");
  const parsed = paperSchema.safeParse({
    paperId: text("paperId"),
    title: text("title"),
    authors: text("authors"),
    authorEmails: text("authorEmails"),
    track: text("track"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const v = { ...parsed.data, track: parsed.data.track || null };
  const edition = activeEdition();
  const clash = (await findPapersByIds(edition, [v.paperId]))[0];
  if (clash && clash.id !== id) return fail("paperId", `Paper ${v.paperId} is already on the list`);
  if (id === null) {
    await db.insert(papers).values({ edition, ...v });
  } else {
    await db.update(papers).set(v).where(and(eq(papers.id, id), eq(papers.edition, edition)));
  }
  revalidatePath("/admin/papers");
  return { ok: true };
}

export async function savePaper(id: number | null, _prev: PaperFormState, formData: FormData): Promise<PaperFormState> {
  return guardForm(() => runSave(id, formData));
}

export async function deletePaper(id: number): Promise<PaperResult> {
  await requireRole("admin");
  if (await isPaperLinked(id)) return fail("form", "This paper is linked to a registration");
  await db.delete(papers).where(and(eq(papers.id, id), eq(papers.edition, activeEdition())));
  revalidatePath("/admin/papers");
  return { ok: true };
}
