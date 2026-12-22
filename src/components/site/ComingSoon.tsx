import { getSitePhotos } from "@/db/queries/photos";
import type { PhotoSlot } from "@/lib/photos";
import { ComingSoonView, type ComingSoonProps } from "./ComingSoonView";

/** Loads the page's banner photo, then renders the view. */
export async function ComingSoon({ slot, ...props }: ComingSoonProps & { slot: PhotoSlot }) {
  const photos = await getSitePhotos();
  return <ComingSoonView {...props} photo={photos[slot]} />;
}
