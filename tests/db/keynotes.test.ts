import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { keynotes } from "@/db/schema";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheTag, cacheLife } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag, cacheLife }));

import {
  createKeynote,
  deleteKeynote,
  reorderKeynotes,
  updateKeynote,
} from "@/app/admin/(protected)/keynotes/actions";
import { listKeynotes } from "@/db/queries/keynotes";

let uploadDir: string;
const previousUploadDir = process.env.UPLOAD_DIR;
beforeAll(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), "keynotes-"));
  process.env.UPLOAD_DIR = uploadDir;
});
afterAll(async () => {
  process.env.UPLOAD_DIR = previousUploadDir;
  await rm(uploadDir, { recursive: true, force: true });
});
beforeEach(async () => {
  await resetDb();
  await rm(path.join(uploadDir, "keynotes"), { recursive: true, force: true });
  requireRole.mockReset().mockResolvedValue({ id: "2", name: "E", email: "e@x.org", role: "editor" });
  updateTag.mockReset();
});

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const png = () => new File([new Uint8Array(PNG)], "a.png", { type: "image/png" });

function form(overrides: Record<string, string | File> = {}) {
  const f = new FormData();
  const values: Record<string, string | File> = {
    name: "Dr. Ada Lovelace",
    affiliation: "Analytical Engines Ltd",
    talkTitle: "Securing the thinking machine",
    startsAt: "2027-07-14T10:00",
    endsAt: "2027-07-14T11:00",
    bio: "Mathematician.",
    abstract: "On engines.",
    photoAlt: "",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

const rows = () => db.select().from(keynotes).orderBy(keynotes.sortOrder);

describe("keynote actions", () => {
  it("needs an admin or editor before anything else", async () => {
    requireRole.mockRejectedValue(new Error("denied"));
    await expect(createKeynote(form())).rejects.toThrow("denied");
    expect(await rows()).toHaveLength(0);
    expect(requireRole).toHaveBeenCalledWith("admin", "editor");
  });

  it("stores the talk time entered in Eastern time as UTC and expires the public cache", async () => {
    expect(await createKeynote(form())).toEqual({ ok: true });
    const [k] = await rows();
    expect(k.startsAt?.toISOString()).toBe("2027-07-14T14:00:00.000Z");
    expect(k.endsAt?.toISOString()).toBe("2027-07-14T15:00:00.000Z");
    expect(k.talkTitle).toBe("Securing the thinking machine");
    expect(updateTag).toHaveBeenCalledWith("keynotes");
  });

  it("allows the time to be announced later, and an empty bio and abstract", async () => {
    expect(await createKeynote(form({ startsAt: "", endsAt: "", bio: "", abstract: "" }))).toEqual({ ok: true });
    const [k] = await rows();
    expect(k.startsAt).toBeNull();
    expect(k.endsAt).toBeNull();
    expect(k.bio).toBeNull();
    expect(k.abstract).toBeNull();
  });

  it("rejects missing required fields, a bad time, an end before the start, and an end with no start", async () => {
    const r = await createKeynote(form({ name: " ", talkTitle: "", startsAt: "soon" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.name).toEqual(["Name is required"]);
      expect(r.errors.talkTitle).toEqual(["Talk title is required"]);
      expect(r.errors.startsAt).toEqual(["Enter a valid date and time"]);
    }
    const before = await createKeynote(form({ endsAt: "2027-07-14T09:00" }));
    expect(before).toEqual({ ok: false, errors: { endsAt: ["The end must be after the start"] } });
    const noStart = await createKeynote(form({ startsAt: "" }));
    expect(noStart).toEqual({ ok: false, errors: { startsAt: ["Add a start time, or clear the end time"] } });
    expect(await rows()).toHaveLength(0);
  });

  it("needs alt text with a photo and stores the photo under keynotes", async () => {
    const missing = await createKeynote(form({ photo: png() }));
    expect(missing).toEqual({ ok: false, errors: { photoAlt: ["Alt text is required for a photo"] } });
    expect(await createKeynote(form({ photo: png(), photoAlt: "Ada smiling" }))).toEqual({ ok: true });
    const [k] = await rows();
    expect(k.photoPath).toMatch(/^\/uploads\/keynotes\/[0-9a-f-]+\.png$/);
    expect(await readdir(path.join(uploadDir, "keynotes"))).toHaveLength(1);
  });

  it("updates a speaker, replaces the old photo file, and deletes", async () => {
    await createKeynote(form({ photo: png(), photoAlt: "Ada" }));
    const [k] = await rows();
    expect(await updateKeynote(k.id, form({ name: "Ada L.", photo: png(), photoAlt: "Ada again" }))).toEqual({ ok: true });
    const [u] = await rows();
    expect(u.name).toBe("Ada L.");
    expect(u.photoPath).not.toBe(k.photoPath);
    expect(await readdir(path.join(uploadDir, "keynotes"))).toHaveLength(1);
    expect(await deleteKeynote(k.id)).toEqual({ ok: true });
    expect(await rows()).toHaveLength(0);
    expect(await readdir(path.join(uploadDir, "keynotes"))).toHaveLength(0);
    expect(await updateKeynote(k.id, form())).toEqual({
      ok: false,
      errors: { form: ["That speaker no longer exists. Reload the page."] },
    });
  });

  it("reorders only with exactly the current speakers", async () => {
    await createKeynote(form({ name: "A" }));
    await createKeynote(form({ name: "B" }));
    const [a, b] = await rows();
    expect(await reorderKeynotes([b.id, a.id])).toEqual({ ok: true });
    expect((await listKeynotes()).map((k) => k.name)).toEqual(["B", "A"]);
    expect((await reorderKeynotes([a.id])).ok).toBe(false);
    expect((await reorderKeynotes([a.id, a.id])).ok).toBe(false);
  });
});
