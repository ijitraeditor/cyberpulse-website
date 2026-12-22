import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { sitePhotos } from "@/db/schema";
import { AuthGuardError } from "@/lib/auth-guard";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheLife, cacheTag, deleteImage } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  deleteImage: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/auth-guard", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth-guard")>()),
  requireRole,
}));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag, cacheLife }));
vi.mock("@/lib/uploads", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/uploads")>();
  deleteImage.mockImplementation(real.deleteImage);
  return { ...real, deleteImage };
});

import { resetPhoto, savePhoto } from "@/app/admin/(protected)/photos/actions";
import { getSitePhotos, getSitePhotosUncached } from "@/db/queries/photos";
import { DEFAULT_PHOTOS } from "@/lib/photos";

let uploadDir: string;
const previousUploadDir = process.env.UPLOAD_DIR;
beforeAll(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), "photos-"));
  process.env.UPLOAD_DIR = uploadDir;
});
afterAll(async () => {
  process.env.UPLOAD_DIR = previousUploadDir;
  await rm(uploadDir, { recursive: true, force: true });
});
beforeEach(async () => {
  await resetDb();
  await rm(path.join(uploadDir, "site"), { recursive: true, force: true });
  requireRole.mockReset().mockResolvedValue({ id: "2", name: "E", email: "e@x.org", role: "editor" });
  updateTag.mockReset();
  deleteImage.mockClear();
});

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const png = () => new File([new Uint8Array(PNG)], "a.png", { type: "image/png" });
function fd(file: File | null, alt: string) {
  const f = new FormData();
  f.set("photo", file ?? new File([], "", { type: "application/octet-stream" }));
  f.set("photoAlt", alt);
  return f;
}
const files = () => readdir(path.join(uploadDir, "site")).catch(() => [] as string[]);

describe("site photos", () => {
  it("returns the bundled defaults when nothing was uploaded", async () => {
    const photos = await getSitePhotosUncached();
    expect(photos.home_hero).toEqual({ ...DEFAULT_PHOTOS.home_hero, isPlaceholder: false });
    expect(photos.venue).toEqual({ ...DEFAULT_PHOTOS.venue, isPlaceholder: true });
  });

  it("tags the cached read", async () => {
    await getSitePhotos();
    expect(cacheTag).toHaveBeenCalledWith("photos");
  });

  it("uses an uploaded photo and drops the placeholder label", async () => {
    expect(await savePhoto("venue", fd(png(), "Campus hall"))).toEqual({ ok: true });
    const { venue } = await getSitePhotosUncached();
    expect(venue.src).toMatch(/^\/uploads\/site\//);
    expect(venue).toMatchObject({ alt: "Campus hall", isPlaceholder: false });
    expect(updateTag).toHaveBeenCalledWith("photos");
  });

  it("replacing a photo deletes the old file after the write", async () => {
    await savePhoto("about", fd(png(), "First"));
    const first = (await getSitePhotosUncached()).about.src;
    await savePhoto("about", fd(png(), "Second"));
    expect(deleteImage).toHaveBeenCalledWith(first);
    expect(await files()).toHaveLength(1);
  });

  it("changes only the alt text when no new file is chosen", async () => {
    await savePhoto("about", fd(png(), "First"));
    const src = (await getSitePhotosUncached()).about.src;
    expect(await savePhoto("about", fd(null, "Better alt"))).toEqual({ ok: true });
    expect((await getSitePhotosUncached()).about).toMatchObject({ src, alt: "Better alt" });
  });

  it("refuses a save with no file and no existing photo", async () => {
    const result = await savePhoto("about", fd(null, "Alt"));
    expect(result).toEqual({ ok: false, errors: { photo: ["Choose a photo to upload."] } });
  });

  it("requires alt text", async () => {
    const result = await savePhoto("venue", fd(png(), "  "));
    expect(result).toEqual({ ok: false, errors: { photoAlt: ["Alt text is required for a photo"] } });
    expect(await files()).toHaveLength(0);
  });

  it("rejects an unknown slot without writing", async () => {
    // @ts-expect-error unknown slot from a tampered request
    expect(await savePhoto("evil", fd(png(), "x"))).toMatchObject({ ok: false });
    expect(await db.select().from(sitePhotos)).toHaveLength(0);
    expect(await files()).toHaveLength(0);
  });

  it("resetting restores the default, deletes the file and the placeholder label returns", async () => {
    await savePhoto("venue", fd(png(), "Campus hall"));
    const src = (await getSitePhotosUncached()).venue.src;
    expect(await resetPhoto("venue")).toEqual({ ok: true });
    expect(deleteImage).toHaveBeenCalledWith(src);
    expect((await getSitePhotosUncached()).venue).toEqual({ ...DEFAULT_PHOTOS.venue, isPlaceholder: true });
  });

  it("propagates a rejected role check", async () => {
    requireRole.mockRejectedValue(new AuthGuardError("UNAUTHENTICATED"));
    await expect(savePhoto("venue", fd(png(), "x"))).rejects.toBeInstanceOf(AuthGuardError);
    await expect(resetPhoto("venue")).rejects.toBeInstanceOf(AuthGuardError);
    expect(requireRole).toHaveBeenCalledWith("admin", "editor");
  });
});
