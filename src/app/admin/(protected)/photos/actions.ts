"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sitePhotos } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { activeEdition } from "@/lib/edition";
import { guardForm } from "@/lib/form-guard";
import { PHOTO_SLOTS, type PhotoSlot } from "@/lib/photos";
import { revalidatePublic } from "@/lib/revalidate";
import { deleteImage, saveImage, UploadError } from "@/lib/uploads";

export type PhotoResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type PhotoFormState = PhotoResult | null;

const fail = (field: string, message: string): PhotoResult => ({ ok: false, errors: { [field]: [message] } });
const isSlot = (slot: unknown): slot is PhotoSlot => PHOTO_SLOTS.includes(slot as PhotoSlot);
const bySlot = (slot: PhotoSlot) => and(eq(sitePhotos.edition, activeEdition()), eq(sitePhotos.slot, slot));

async function current(slot: PhotoSlot) {
  const [row] = await db.select().from(sitePhotos).where(bySlot(slot));
  return row ?? null;
}

/** The database is already updated by now, so a leftover file is only logged. */
async function discard(photoPath: string) {
  try {
    await deleteImage(photoPath);
  } catch (error) {
    console.error("Could not delete site photo", photoPath, error);
  }
}

export async function savePhoto(slot: PhotoSlot, formData: FormData): Promise<PhotoResult> {
  await requireRole("admin", "editor");
  if (!isSlot(slot)) return fail("form", "Unknown photo. Reload the page.");
  const file = formData.get("photo");
  const photo = file instanceof File && file.size > 0 ? file : null;
  const alt = String(formData.get("photoAlt") ?? "").trim();
  if (!alt) return fail("photoAlt", "Alt text is required for a photo");
  if (alt.length > 255) return fail("photoAlt", "Use 255 characters or fewer");
  const existing = await current(slot);
  if (!photo && !existing) return fail("photo", "Choose a photo to upload.");

  let path = existing?.path ?? "";
  if (photo) {
    try {
      path = (await saveImage(photo, "site")).path;
    } catch (error) {
      if (!(error instanceof UploadError)) throw error;
      return fail(
        "photo",
        error.code === "TOO_LARGE" ? "Image must be 2 MB or smaller." : "Choose a JPG, PNG, or WebP image.",
      );
    }
  }
  try {
    await db
      .insert(sitePhotos)
      .values({ edition: activeEdition(), slot, path, alt })
      .onDuplicateKeyUpdate({ set: { path, alt } });
  } catch (error) {
    if (photo) await discard(path);
    throw error;
  }
  if (photo && existing) await discard(existing.path);
  revalidatePublic("photos");
  return { ok: true };
}

/** Go back to the bundled stock photo. */
export async function resetPhoto(slot: PhotoSlot): Promise<PhotoResult> {
  await requireRole("admin", "editor");
  if (!isSlot(slot)) return fail("form", "Unknown photo. Reload the page.");
  const existing = await current(slot);
  if (existing) {
    await db.delete(sitePhotos).where(bySlot(slot));
    await discard(existing.path);
  }
  revalidatePublic("photos");
  return { ok: true };
}

/** useActionState adapter. */
export async function savePhotoForm(
  slot: PhotoSlot,
  _prev: PhotoFormState,
  formData: FormData,
): Promise<PhotoFormState> {
  return guardForm(() => savePhoto(slot, formData));
}
