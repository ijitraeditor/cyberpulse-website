import { Suspense } from "react";
import { getSitePhotosUncached } from "@/db/queries/photos";
import { requireRole } from "@/lib/auth-guard";
import { PHOTO_SLOTS, type PhotoSlot } from "@/lib/photos";
import { PhotoList, type AdminPhoto } from "./PhotoForm";

async function PhotoEditor() {
  await requireRole("admin", "editor");
  const resolved = await getSitePhotosUncached();
  const photos = Object.fromEntries(
    PHOTO_SLOTS.map((s) => [s, { ...resolved[s], uploaded: resolved[s].src.startsWith("/uploads/") }]),
  ) as Record<PhotoSlot, AdminPhoto>;
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Photos</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Replace the stock photos on the public site with your own. Until you do, the venue page shows a
        &ldquo;Placeholder photo&rdquo; label. Use landscape photos at least 1600 pixels wide.
      </p>
      <div className="mt-6">
        <PhotoList photos={photos} />
      </div>
    </>
  );
}

export default function PhotosPage() {
  return (
    <Suspense fallback={null}>
      <PhotoEditor />
    </Suspense>
  );
}
