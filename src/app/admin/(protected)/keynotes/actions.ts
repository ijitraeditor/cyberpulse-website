"use server";

import { and, asc, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { keynotes } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { activeEdition } from "@/lib/edition";
import { guardForm } from "@/lib/form-guard";
import { revalidatePublic } from "@/lib/revalidate";
import { nyWallToUtc } from "@/lib/time";
import { deleteImage, saveImage, UploadError } from "@/lib/uploads";
import { keynoteSchema } from "@/lib/validation";

export type KeynoteResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type KeynoteFormState = KeynoteResult | null;

const fail = (field: string, message: string): KeynoteResult => ({ ok: false, errors: { [field]: [message] } });
const MISSING = () => fail("form", "That speaker no longer exists. Reload the page.");
const STALE = () => fail("form", "The list has changed. Reload the page and try again.");

const isId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;
const inEdition = (id: number) => and(eq(keynotes.id, id), eq(keynotes.edition, activeEdition()));

async function find(id: number) {
  if (!isId(id)) return null;
  const [row] = await db.select().from(keynotes).where(inEdition(id));
  return row ?? null;
}

/** Validates everything, including times (entered as US Eastern wall time) and the alt rule, before any write. */
function parse(formData: FormData, existingPhoto: string | null) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const file = formData.get("photo");
  const photo = file instanceof File && file.size > 0 ? file : null;
  const errors: Record<string, string[]> = {};
  const add = (field: string, message: string) => (errors[field] ??= []).push(message);

  const parsed = keynoteSchema.safeParse({
    name: text("name"),
    affiliation: text("affiliation"),
    talkTitle: text("talkTitle"),
    bio: text("bio"),
    abstract: text("abstract"),
    photoAlt: text("photoAlt"),
  });
  if (!parsed.success) for (const issue of parsed.error.issues) add(String(issue.path[0] ?? "form"), issue.message);

  const time = (name: "startsAt" | "endsAt") => {
    const raw = text(name).trim();
    if (!raw) return null;
    const utc = nyWallToUtc(raw);
    if (!utc) add(name, "Enter a valid date and time");
    return utc;
  };
  const startsAt = time("startsAt");
  const endsAt = time("endsAt");
  if (!errors.startsAt && !errors.endsAt) {
    if (endsAt && !startsAt) add("startsAt", "Add a start time, or clear the end time");
    else if (startsAt && endsAt && endsAt <= startsAt) add("endsAt", "The end must be after the start");
  }
  if ((photo || existingPhoto) && !text("photoAlt").trim()) add("photoAlt", "Alt text is required for a photo");

  if (!parsed.success || Object.keys(errors).length > 0) return { errors };
  const { bio, abstract, ...rest } = parsed.data;
  return { data: { ...rest, bio: bio || null, abstract: abstract || null, startsAt, endsAt }, photo };
}

async function store(photo: File) {
  try {
    return { path: (await saveImage(photo, "keynotes")).path };
  } catch (error) {
    if (!(error instanceof UploadError)) throw error;
    return {
      failure: fail(
        "photo",
        error.code === "TOO_LARGE" ? "Image must be 2 MB or smaller." : "Choose a JPG, PNG, or WebP image.",
      ),
    };
  }
}

/** The database is already updated by now, so a leftover file is only logged. */
async function discard(photoPath: string | null | undefined) {
  if (!photoPath) return;
  try {
    await deleteImage(photoPath);
  } catch (error) {
    console.error("Could not delete keynote photo", photoPath, error);
  }
}

async function nextSortOrder() {
  const [{ last }] = await db
    .select({ last: max(keynotes.sortOrder) })
    .from(keynotes)
    .where(eq(keynotes.edition, activeEdition()));
  return (last ?? -1) + 1;
}

export async function createKeynote(formData: FormData): Promise<KeynoteResult> {
  await requireRole("admin", "editor");
  const { data, photo, errors } = parse(formData, null);
  if (!data) return { ok: false, errors };
  let photoPath: string | null = null;
  if (photo) {
    const saved = await store(photo);
    if (saved.failure) return saved.failure;
    photoPath = saved.path;
  }
  try {
    await db.insert(keynotes).values({
      ...data,
      photoPath,
      photoAlt: photoPath ? data.photoAlt : null,
      edition: activeEdition(),
      sortOrder: await nextSortOrder(),
    });
  } catch (error) {
    await discard(photoPath);
    throw error;
  }
  revalidatePublic("keynotes");
  return { ok: true };
}

export async function updateKeynote(id: number, formData: FormData): Promise<KeynoteResult> {
  await requireRole("admin", "editor");
  const current = await find(id);
  if (!current) return MISSING();
  const { data, photo, errors } = parse(formData, current.photoPath);
  if (!data) return { ok: false, errors };
  let photoPath = current.photoPath;
  if (photo) {
    const saved = await store(photo);
    if (saved.failure) return saved.failure;
    photoPath = saved.path;
  }
  try {
    await db
      .update(keynotes)
      .set({ ...data, photoPath, photoAlt: photoPath ? data.photoAlt : null })
      .where(inEdition(id));
  } catch (error) {
    if (photo) await discard(photoPath);
    throw error;
  }
  if (photo) await discard(current.photoPath);
  revalidatePublic("keynotes");
  return { ok: true };
}

export async function deleteKeynote(id: number): Promise<KeynoteResult> {
  await requireRole("admin", "editor");
  const current = await find(id);
  if (!current) return MISSING();
  await db.delete(keynotes).where(inEdition(id));
  await discard(current.photoPath);
  revalidatePublic("keynotes");
  return { ok: true };
}

/** `orderedIds` must be exactly the current speakers, in their new order. */
export async function reorderKeynotes(orderedIds: number[]): Promise<KeynoteResult> {
  await requireRole("admin", "editor");
  if (!Array.isArray(orderedIds) || !orderedIds.every(isId) || new Set(orderedIds).size !== orderedIds.length) {
    return STALE();
  }
  const written = await db.transaction(async (tx) => {
    const current = await tx
      .select({ id: keynotes.id })
      .from(keynotes)
      .where(eq(keynotes.edition, activeEdition()))
      .orderBy(asc(keynotes.id))
      .for("update");
    const known = new Set(current.map((k) => k.id));
    if (known.size !== orderedIds.length || !orderedIds.every((id) => known.has(id))) return false;
    for (const [sortOrder, id] of orderedIds.entries()) {
      await tx.update(keynotes).set({ sortOrder }).where(inEdition(id));
    }
    return true;
  });
  if (!written) return STALE();
  revalidatePublic("keynotes");
  return { ok: true };
}

/** useActionState adapter: a null id creates, otherwise updates. */
export async function saveKeynote(
  id: number | null,
  _prev: KeynoteFormState,
  formData: FormData,
): Promise<KeynoteFormState> {
  return guardForm(() => (id === null ? createKeynote(formData) : updateKeynote(id, formData)));
}
