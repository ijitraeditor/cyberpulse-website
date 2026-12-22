import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { committeeMembers } from "@/db/schema";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheLife, cacheTag, deleteImage } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  deleteImage: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag, cacheLife }));
// Real uploads, with deleteImage observable.
vi.mock("@/lib/uploads", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/uploads")>();
  deleteImage.mockImplementation(real.deleteImage);
  return { ...real, deleteImage };
});

import {
  createMember,
  deleteMember,
  reorderMembers,
  saveMember,
  updateMember,
} from "@/app/admin/(protected)/committee/actions";
import { listCommitteeByGroup } from "@/db/queries/committee";

let uploadDir: string;
const previousUploadDir = process.env.UPLOAD_DIR;

beforeAll(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), "committee-"));
  process.env.UPLOAD_DIR = uploadDir;
});
afterAll(async () => {
  process.env.UPLOAD_DIR = previousUploadDir;
  await rm(uploadDir, { recursive: true, force: true });
});

beforeEach(async () => {
  await resetDb();
  await rm(path.join(uploadDir, "committee"), { recursive: true, force: true });
  requireRole.mockReset().mockResolvedValue({ id: "2", name: "E", email: "e@x.org", role: "editor" });
  updateTag.mockReset();
  cacheLife.mockReset();
  cacheTag.mockReset();
  deleteImage.mockClear();
});

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const png = () => new File([new Uint8Array(PNG)], "a.png", { type: "image/png" });
const emptyFile = () => new File([], "", { type: "application/octet-stream" });

function form(overrides: Record<string, string | File> = {}) {
  const fd = new FormData();
  const values = {
    group: "organizing",
    name: "Ada Lovelace",
    title: "Professor",
    affiliation: "Analytical Society",
    country: "United Kingdom",
    photo: emptyFile(),
    photoAlt: "",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const rows = () => db.select().from(committeeMembers).orderBy(committeeMembers.id);
const files = () => readdir(path.join(uploadDir, "committee")).catch(() => [] as string[]);
const names = async () => (await listCommitteeByGroup()).organizing.map((m) => m.name);

async function add(name: string, extra: Record<string, string | File> = {}) {
  expect(await createMember(form({ name, ...extra }))).toEqual({ ok: true });
  return (await rows()).at(-1)!;
}

describe("committee actions", () => {
  it("creates a member without a photo and lists it under its group", async () => {
    await add("Ada Lovelace");
    expect(requireRole).toHaveBeenCalledWith("admin", "editor");
    expect(updateTag).toHaveBeenCalledWith("committee");
    const groups = await listCommitteeByGroup();
    expect(groups.organizing).toMatchObject([{ name: "Ada Lovelace", edition: 2027, photoPath: null, photoAlt: null }]);
    expect(groups.general_chair).toEqual([]);
    expect(groups.tpc_chair).toEqual([]);
    expect(groups.advisory).toEqual([]);
    expect(cacheTag).toHaveBeenCalledWith("committee");
  });

  it("requires alt text with a photo and writes nothing", async () => {
    const res = await createMember(form({ photo: png(), photoAlt: "  " }));
    expect(res).toMatchObject({ ok: false, errors: { photoAlt: [expect.any(String)] } });
    expect(await rows()).toEqual([]);
    expect(await files()).toEqual([]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("stores a photo with its alt text", async () => {
    const member = await add("Ada", { photo: png(), photoAlt: "Ada smiling" });
    expect(member.photoPath).toMatch(/^\/uploads\/committee\/.+\.png$/);
    expect(member.photoAlt).toBe("Ada smiling");
    expect(await files()).toHaveLength(1);
  });

  it("reports a rejected file on the photo field", async () => {
    const bad = new File(["nope"], "a.png", { type: "image/png" });
    const res = await createMember(form({ photo: bad, photoAlt: "x" }));
    expect(res).toMatchObject({ ok: false, errors: { photo: [expect.any(String)] } });
    expect(await rows()).toEqual([]);
  });

  it("rejects missing fields and unknown groups", async () => {
    for (const [field, value] of [
      ["name", " "],
      ["title", ""],
      ["affiliation", ""],
      ["country", ""],
      ["group", "staff"],
      ["name", "x".repeat(161)],
    ]) {
      const res = await createMember(form({ [field]: value }));
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errors[field]?.length).toBeGreaterThan(0);
    }
    expect(await rows()).toEqual([]);
  });

  it("keeps the photo on update without a new file, and still requires alt", async () => {
    const before = await add("Ada", { photo: png(), photoAlt: "Ada" });
    expect(await updateMember(before.id, form({ photoAlt: "" }))).toMatchObject({
      ok: false,
      errors: { photoAlt: [expect.any(String)] },
    });
    expect(await updateMember(before.id, form({ name: "Countess", photoAlt: "New alt" }))).toEqual({ ok: true });
    expect(await rows()).toMatchObject([{ name: "Countess", photoPath: before.photoPath, photoAlt: "New alt" }]);
    expect(deleteImage).not.toHaveBeenCalled();
  });

  it("replaces a photo and deletes the old one", async () => {
    const before = await add("Ada", { photo: png(), photoAlt: "Ada" });
    expect(await updateMember(before.id, form({ photo: png(), photoAlt: "Ada" }))).toEqual({ ok: true });
    const [after] = await rows();
    expect(after.photoPath).not.toBe(before.photoPath);
    expect(deleteImage).toHaveBeenCalledWith(before.photoPath);
    expect(await files()).toEqual([path.basename(after.photoPath!)]);
  });

  it("deletes the member and its stored photo", async () => {
    const member = await add("Ada", { photo: png(), photoAlt: "Ada" });
    updateTag.mockReset();
    expect(await deleteMember(member.id)).toEqual({ ok: true });
    expect(await rows()).toEqual([]);
    expect(deleteImage).toHaveBeenCalledWith(member.photoPath);
    expect(await files()).toEqual([]);
    expect(updateTag).toHaveBeenCalledWith("committee");
  });

  it("does not touch another edition's member", async () => {
    await db.insert(committeeMembers).values({
      edition: 2026, group: "organizing", name: "Old", title: "T", affiliation: "A", country: "C",
    });
    const [{ id }] = await rows();
    expect((await updateMember(id, form())).ok).toBe(false);
    expect((await deleteMember(id)).ok).toBe(false);
    expect((await reorderMembers("organizing", [id])).ok).toBe(false);
    expect(await rows()).toMatchObject([{ id, name: "Old", sortOrder: 0 }]);
    expect(await names()).toEqual([]);
    expect(cacheLife).toHaveBeenCalledWith("minutes");
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("appends new members and persists a new order", async () => {
    const a = await add("A");
    const b = await add("B");
    const c = await add("C");
    expect(await names()).toEqual(["A", "B", "C"]);
    updateTag.mockReset();
    expect(await reorderMembers("organizing", [c.id, a.id, b.id])).toEqual({ ok: true });
    expect(await names()).toEqual(["C", "A", "B"]);
    expect(updateTag).toHaveBeenCalledWith("committee");
  });

  it("moves a member to the end of its new group", async () => {
    await add("Adv", { group: "advisory" });
    const b = await add("B");
    expect(await updateMember(b.id, form({ name: "B", group: "advisory" }))).toEqual({ ok: true });
    expect((await listCommitteeByGroup()).advisory.map((m) => m.name)).toEqual(["Adv", "B"]);
  });

  it("rejects an order with foreign, missing, repeated, or malformed ids without writing", async () => {
    const a = await add("A");
    const b = await add("B");
    const other = await add("Z", { group: "advisory" });
    updateTag.mockReset();
    for (const ids of [[other.id, b.id, a.id], [b.id], [b.id, b.id], [b.id, a.id, 999], [b.id, -1]]) {
      expect((await reorderMembers("organizing", ids)).ok).toBe(false);
    }
    expect((await reorderMembers("staff" as never, [a.id])).ok).toBe(false);
    expect((await rows()).map((m) => m.sortOrder)).toEqual([0, 1, 0]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("creates and updates through the form-state adapter", async () => {
    expect(await saveMember(null, null, form())).toEqual({ ok: true });
    const [{ id }] = await rows();
    expect(await saveMember(id, null, form({ name: "Edited" }))).toEqual({ ok: true });
    expect(await rows()).toMatchObject([{ name: "Edited" }]);
  });

  it("changes nothing when requireRole throws", async () => {
    const a = await add("A");
    updateTag.mockReset();
    requireRole.mockRejectedValue(Object.assign(new Error("FORBIDDEN"), { code: "FORBIDDEN" }));
    for (const call of [
      () => createMember(form()),
      () => updateMember(a.id, form({ name: "X" })),
      () => deleteMember(a.id),
      () => reorderMembers("organizing", [a.id]),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(await rows()).toMatchObject([{ name: "A" }]);
    expect(updateTag).not.toHaveBeenCalled();
  });
});
