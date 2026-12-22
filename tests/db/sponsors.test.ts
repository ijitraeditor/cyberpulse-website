import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { sponsors, sponsorTiers } from "@/db/schema";
import { seed } from "@/db/seed";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheLife, cacheTag } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));
vi.mock("next/cache", () => ({ updateTag, cacheTag, cacheLife }));

import {
  createSponsor,
  deleteSponsor,
  saveTier,
  updateSponsor,
} from "@/app/admin/(protected)/sponsors/actions";
import { listSponsors, listSponsorTiers } from "@/db/queries/sponsors";

let uploadDir: string;
const previousUploadDir = process.env.UPLOAD_DIR;

beforeAll(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), "sponsors-"));
  process.env.UPLOAD_DIR = uploadDir;
});
afterAll(async () => {
  process.env.UPLOAD_DIR = previousUploadDir;
  await rm(uploadDir, { recursive: true, force: true });
});

beforeEach(async () => {
  await resetDb();
  await rm(path.join(uploadDir, "sponsors"), { recursive: true, force: true });
  requireRole.mockReset().mockResolvedValue({ id: "2", name: "E", email: "e@x.org", role: "editor" });
  updateTag.mockReset();
  cacheTag.mockReset();
});

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const png = () => new File([new Uint8Array(PNG)], "a.png", { type: "image/png" });
const emptyFile = () => new File([], "", { type: "application/octet-stream" });

function form(overrides: Record<string, string | File> = {}) {
  const fd = new FormData();
  const values = {
    tier: "gold",
    name: "Acme",
    url: "",
    sortOrder: "",
    logo: png(),
    logoAlt: "Acme logo",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const rows = () => db.select().from(sponsors).orderBy(sponsors.id);
const files = () => readdir(path.join(uploadDir, "sponsors")).catch(() => [] as string[]);

async function add(extra: Record<string, string | File> = {}) {
  expect(await createSponsor(form(extra))).toEqual({ ok: true });
  return (await rows()).at(-1)!;
}

describe("sponsor actions", () => {
  it("rejects a logo without alt text and writes nothing", async () => {
    const res = await createSponsor(form({ logoAlt: "  " }));
    expect(res).toMatchObject({ ok: false, errors: { logoAlt: [expect.any(String)] } });
    expect(await rows()).toEqual([]);
    expect(await files()).toEqual([]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("requires a logo for a new sponsor", async () => {
    const res = await createSponsor(form({ logo: emptyFile() }));
    expect(res).toMatchObject({ ok: false, errors: { logo: [expect.any(String)] } });
    expect(await rows()).toEqual([]);
  });

  it("lets an editor create, and expires the sponsors tag", async () => {
    const row = await add({ url: "https://acme.example" });
    expect(requireRole).toHaveBeenCalledWith("admin", "editor");
    expect(updateTag).toHaveBeenCalledWith("sponsors");
    expect(row).toMatchObject({ edition: 2027, tier: "gold", url: "https://acme.example", sortOrder: 0 });
    expect(row.logoPath).toMatch(/^\/uploads\/sponsors\/.+\.png$/);
    expect(await files()).toHaveLength(1);
  });

  it("rejects bad names, tiers, URLs, order values and files", async () => {
    for (const [field, value] of [
      ["name", " "],
      ["tier", "bronze"],
      ["url", "javascript:alert(1)"],
      ["sortOrder", "-1"],
      ["sortOrder", "1.5"],
      ["logo", new File(["nope"], "a.png", { type: "image/png" })],
    ] as const) {
      const res = await createSponsor(form({ [field]: value }));
      expect(res).toMatchObject({ ok: false, errors: { [field]: [expect.any(String)] } });
    }
    expect(await rows()).toEqual([]);
  });

  it("lists by tier then display order", async () => {
    await add({ name: "S", tier: "silver" });
    await add({ name: "G2", sortOrder: "5" });
    await add({ name: "P", tier: "platinum" });
    await add({ name: "G1", sortOrder: "1" });
    await add({ name: "G3" });
    expect((await listSponsors()).map((s) => s.name)).toEqual(["P", "G1", "G2", "G3", "S"]);
    expect(cacheTag).toHaveBeenCalledWith("sponsors");
  });

  it("keeps the logo on update, and deletes the old one only after a replacement", async () => {
    const row = await add();
    expect(await updateSponsor(row.id, form({ name: "Acme 2", logo: emptyFile() }))).toEqual({ ok: true });
    expect((await rows())[0]).toMatchObject({ name: "Acme 2", logoPath: row.logoPath });

    expect((await updateSponsor(row.id, form({ logoAlt: "" }))).ok).toBe(false);
    expect(await files()).toEqual([path.basename(row.logoPath)]);

    expect(await updateSponsor(row.id, form())).toEqual({ ok: true });
    const [next] = await rows();
    expect(next.logoPath).not.toBe(row.logoPath);
    expect(await files()).toEqual([path.basename(next.logoPath)]);
  });

  it("deletes the row and then its logo", async () => {
    const row = await add();
    expect(await deleteSponsor(row.id)).toEqual({ ok: true });
    expect(await rows()).toEqual([]);
    expect(await files()).toEqual([]);
    expect((await deleteSponsor(row.id)).ok).toBe(false);
  });

  it("leaves other editions alone", async () => {
    const row = await add();
    vi.stubEnv("ACTIVE_EDITION", "2028");
    expect((await updateSponsor(row.id, form())).ok).toBe(false);
    expect((await deleteSponsor(row.id)).ok).toBe(false);
    vi.unstubAllEnvs();
    expect(await rows()).toHaveLength(1);
  });

  it("checks the role before touching anything", async () => {
    requireRole.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(createSponsor(form())).rejects.toThrow("FORBIDDEN");
    await expect(saveTier("gold", new FormData())).rejects.toThrow("FORBIDDEN");
    expect(await rows()).toEqual([]);
    expect(await files()).toEqual([]);
  });
});

describe("sponsor tiers", () => {
  const tierForm = (benefits: string, priceText = "") => {
    const fd = new FormData();
    fd.set("benefits", benefits);
    fd.set("priceText", priceText);
    return fd;
  };

  it("creates then updates a tier, listed platinum, gold, silver", async () => {
    expect(await saveTier("silver", tierForm("Logo"))).toEqual({ ok: true });
    expect(await saveTier("platinum", tierForm("Booth", "USD 1"))).toEqual({ ok: true });
    expect(await saveTier("silver", tierForm("Logo\r\nPass"))).toEqual({ ok: true });
    expect(await listSponsorTiers()).toMatchObject([
      { name: "platinum", benefits: "Booth", priceText: "USD 1" },
      { name: "silver", benefits: "Logo\nPass", priceText: null },
    ]);
    expect(updateTag).toHaveBeenCalledWith("sponsors");
  });

  it("rejects empty benefits and unknown tiers", async () => {
    expect(await saveTier("gold", tierForm(" "))).toMatchObject({ ok: false, errors: { benefits: [expect.any(String)] } });
    expect((await saveTier("bronze" as "gold", tierForm("x"))).ok).toBe(false);
    expect(await db.select().from(sponsorTiers)).toEqual([]);
  });

  it("is seeded once per tier and never overwritten", async () => {
    await seed();
    await saveTier("gold", tierForm("Edited"));
    await seed();
    const tiers = await listSponsorTiers();
    expect(tiers.map((t) => t.name)).toEqual(["platinum", "gold", "silver"]);
    expect(tiers[1].benefits).toBe("Edited");
  });
});
