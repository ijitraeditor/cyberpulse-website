import { updateTag } from "next/cache";

export type PublicTag = "settings" | "dates" | "committee" | "sponsors" | "photos" | "keynotes" | "pricing";

/**
 * Expire cached public data. Uses `updateTag` (Next 16): server-action-only,
 * immediate expiry with read-your-own-writes. Call only from server actions.
 */
export function revalidatePublic(...tags: PublicTag[]): void {
  for (const tag of tags) updateTag(tag);
}
