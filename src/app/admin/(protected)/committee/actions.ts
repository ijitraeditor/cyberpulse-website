"use server";

import { and, asc, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { committeeMembers } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import type { CommitteeGroup } from "@/lib/committee";
import { activeEdition } from "@/lib/edition";
import { revalidatePublic } from "@/lib/revalidate";
import { deleteImage, saveImage, UploadError } from "@/lib/uploads";
import { committeeGroupSchema, committeeMemberSchema } from "@/lib/validation";

export type MemberResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type MemberFormState = MemberResult | null;

const fail = (field: string, message: string): MemberResult => ({ ok: false, errors: { [field]: [message] } });
const MISSING = () => fail("form", "That member no longer exists. Reload the page.");
const STALE = () => fail("form", "The list has changed. Reload the page and try again.");

const isId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;

/** A member of the active edition. */
const inEdition = (id: number) =>
  and(eq(committeeMembers.id, id), eq(committeeMembers.edition, activeEdition()));

async function find(id: number) {
  if (!isId(id)) return null;
  const [row] = await db.select().from(committeeMembers).where(inEdition(id));
  return row ?? null;
}

/** Validates everything, including the alt rule, before anything is written. */
function parse(formData: FormData, existingPhoto: string | null) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const file = formData.get("photo");
  const photo = file instanceof File && file.size > 0 ? file : null;
  const parsed = committeeMemberSchema.safeParse({
    group: text("group"),
    name: text("name"),
    title: text("title"),
    affiliation: text("affiliation"),
    country: text("country"),
    photoAlt: text("photoAlt"),
  });
  const errors: Record<string, string[]> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      (errors[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
    }
  }
  if ((photo || existingPhoto) && !text("photoAlt").trim()) {
    (errors.photoAlt ??= []).push("Alt text is required for a photo");
  }
  if (!parsed.success || Object.keys(errors).length > 0) return { errors };
  return { data: parsed.data, photo };
}

async function store(photo: File) {
  try {
    return { path: (await saveImage(photo, "committee")).path };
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
    console.error("Could not delete committee photo", photoPath, error);
  }
}

async function nextSortOrder(group: CommitteeGroup) {
  const [{ last }] = await db
    .select({ last: max(committeeMembers.sortOrder) })
    .from(committeeMembers)
    .where(and(eq(committeeMembers.group, group), eq(committeeMembers.edition, activeEdition())));
  return (last ?? -1) + 1;
}

export async function createMember(formData: FormData): Promise<MemberResult> {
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
    await db.insert(committeeMembers).values({
      ...data,
      photoPath,
      photoAlt: photoPath ? data.photoAlt : null,
      edition: activeEdition(),
      sortOrder: await nextSortOrder(data.group),
    });
  } catch (error) {
    await discard(photoPath);
    throw error;
  }
  revalidatePublic("committee");
  return { ok: true };
}

export async function updateMember(id: number, formData: FormData): Promise<MemberResult> {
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
      .update(committeeMembers)
      .set({
        ...data,
        photoPath,
        photoAlt: photoPath ? data.photoAlt : null,
        // A member who changes group joins the end of the new one.
        sortOrder: data.group === current.group ? current.sortOrder : await nextSortOrder(data.group),
      })
      .where(inEdition(id));
  } catch (error) {
    if (photo) await discard(photoPath);
    throw error;
  }
  if (photo) await discard(current.photoPath);
  revalidatePublic("committee");
  return { ok: true };
}

export async function deleteMember(id: number): Promise<MemberResult> {
  await requireRole("admin", "editor");
  const current = await find(id);
  if (!current) return MISSING();
  await db.delete(committeeMembers).where(inEdition(id));
  await discard(current.photoPath);
  revalidatePublic("committee");
  return { ok: true };
}

/** `orderedIds` must be exactly the group's members, in their new order. */
export async function reorderMembers(group: CommitteeGroup, orderedIds: number[]): Promise<MemberResult> {
  await requireRole("admin", "editor");
  const parsed = committeeGroupSchema.safeParse(group);
  if (
    !parsed.success ||
    !Array.isArray(orderedIds) ||
    !orderedIds.every(isId) ||
    new Set(orderedIds).size !== orderedIds.length
  ) {
    return STALE();
  }
  const written = await db.transaction(async (tx) => {
    const members = await tx
      .select({ id: committeeMembers.id })
      .from(committeeMembers)
      .where(and(eq(committeeMembers.group, parsed.data), eq(committeeMembers.edition, activeEdition())))
      .orderBy(asc(committeeMembers.id))
      .for("update");
    const known = new Set(members.map((m) => m.id));
    if (known.size !== orderedIds.length || !orderedIds.every((id) => known.has(id))) return false;
    for (const [sortOrder, id] of orderedIds.entries()) {
      await tx.update(committeeMembers).set({ sortOrder }).where(inEdition(id));
    }
    return true;
  });
  if (!written) return STALE();
  revalidatePublic("committee");
  return { ok: true };
}

/** useActionState adapter: a null id creates, otherwise updates. */
export async function saveMember(
  id: number | null,
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  return guardForm(() => (id === null ? createMember(formData) : updateMember(id, formData)));
}
