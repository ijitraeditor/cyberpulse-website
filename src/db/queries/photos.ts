import { eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/db";
import { sitePhotos } from "@/db/schema";
import { activeEdition } from "@/lib/edition";
import { DEFAULT_PHOTOS, PHOTO_SLOTS, PLACEHOLDER_SLOTS, type PhotoSlot } from "@/lib/photos";

export type ResolvedPhoto = { src: string; alt: string; isPlaceholder: boolean };
export type SitePhotos = Record<PhotoSlot, ResolvedPhoto>;

/** Each slot's uploaded photo, or its bundled default. */
export async function getSitePhotosUncached(): Promise<SitePhotos> {
  const rows = await db.select().from(sitePhotos).where(eq(sitePhotos.edition, activeEdition()));
  const uploaded = new Map(rows.map((r) => [r.slot, r]));
  return Object.fromEntries(
    PHOTO_SLOTS.map((slot) => {
      const row = uploaded.get(slot);
      const photo: ResolvedPhoto = row
        ? { src: row.path, alt: row.alt, isPlaceholder: false }
        : { ...DEFAULT_PHOTOS[slot], isPlaceholder: PLACEHOLDER_SLOTS.includes(slot) };
      return [slot, photo];
    }),
  ) as SitePhotos;
}

/** Public read. Cached; expired by revalidatePublic("photos"). */
export async function getSitePhotos(): Promise<SitePhotos> {
  "use cache";
  cacheTag("photos");
  return getSitePhotosUncached();
}
