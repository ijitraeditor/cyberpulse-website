import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_PHOTOS, PHOTO_LABELS, PHOTO_SLOTS, PLACEHOLDER_SLOTS } from "@/lib/photos";

const pub = (src: string) => path.join(process.cwd(), "public", src);

describe("photo registry", () => {
  it("lists the slots in page order", () => {
    expect(PHOTO_SLOTS).toEqual([
      "home_hero",
      "about",
      "cfp",
      "committees",
      "submission",
      "venue",
      "contact",
      "keynotes",
      "program",
      "registration",
    ]);
  });

  it("has a bundled default of at most 400 KB, with alt text and a label, for every slot", () => {
    for (const slot of PHOTO_SLOTS) {
      const { src, alt } = DEFAULT_PHOTOS[slot];
      expect(src).toMatch(/^\/images\/stock\/[a-z-]+\.jpg$/);
      expect(statSync(pub(src)).size).toBeLessThanOrEqual(400_000);
      expect(alt.trim()).not.toBe("");
      expect(PHOTO_LABELS[slot].trim()).not.toBe("");
    }
  });

  it("marks only the venue default as a placeholder", () => {
    expect(PLACEHOLDER_SLOTS).toEqual(["venue"]);
  });

  it("credits every bundled file", () => {
    const credits = readFileSync(pub("/images/stock/CREDITS.md"), "utf8");
    for (const slot of PHOTO_SLOTS) {
      expect(credits).toContain(path.basename(DEFAULT_PHOTOS[slot].src));
    }
  });
});
