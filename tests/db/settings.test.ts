import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheLife } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheLife: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag: vi.fn(), cacheLife }));

import { updateSettings } from "@/app/admin/(protected)/settings/actions";
import { getSettings, getSettingsStrict } from "@/db/queries/settings";

const valid = {
  conferenceStartsAt: "2027-07-14T13:00:00.000Z",
  conferenceEndsAt: "2027-07-16T21:00:00.000Z",
  locationLine: "Messiah University, Mechanicsburg, PA",
  submissionUrl: "https://example.org/submit",
  contactEmail: "chairs@example.org",
  ieeeStatusText: "IEEE technical co-sponsorship requested",
};

async function row() {
  const [r] = await db.select().from(settings).where(eq(settings.id, 1));
  return r;
}

describe("updateSettings", () => {
  beforeEach(async () => {
    await resetDb();
    await db.insert(settings).values({
      id: 1, edition: 2027, locationLine: "Old place",
      contactEmail: "old@example.org", ieeeStatusText: "Old",
    });
    requireRole.mockReset().mockResolvedValue({ id: "1", name: "A", email: "a@x.org", role: "admin" });
    updateTag.mockReset();
  });

  it("persists valid input and invalidates the settings tag", async () => {
    expect(await updateSettings(valid)).toEqual({ ok: true });
    expect(requireRole).toHaveBeenCalledWith("admin");
    const r = await row();
    expect(r.conferenceStartsAt?.toISOString()).toBe(valid.conferenceStartsAt);
    expect(r.submissionUrl).toBe("https://example.org/submit");
    expect(r.contactEmail).toBe("chairs@example.org");
    expect(updateTag).toHaveBeenCalledWith("settings");
    expect((await getSettings()).locationLine).toBe(valid.locationLine);
  });

  it("saves empty optional fields as null", async () => {
    const res = await updateSettings({ ...valid, conferenceStartsAt: "", conferenceEndsAt: "", submissionUrl: "" });
    expect(res).toEqual({ ok: true });
    const r = await row();
    expect(r.conferenceStartsAt).toBeNull();
    expect(r.conferenceEndsAt).toBeNull();
    expect(r.submissionUrl).toBeNull();
  });

  it("rejects end before start", async () => {
    const res = await updateSettings({ ...valid, conferenceEndsAt: "2027-07-01T00:00:00.000Z" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.conferenceEndsAt?.length).toBeGreaterThan(0);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("rejects a javascript: submission URL and non-https", async () => {
    for (const u of ["javascript:alert(1)", "http://example.org/x"]) {
      const res = await updateSettings({ ...valid, submissionUrl: u });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errors.submissionUrl?.length).toBeGreaterThan(0);
    }
    expect((await row()).locationLine).toBe("Old place");
  });

  it("rejects an invalid email and empty location", async () => {
    const res = await updateSettings({ ...valid, contactEmail: "bad", locationLine: "" });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.contactEmail).toBeDefined();
      expect(res.errors.locationLine).toBeDefined();
    }
  });

  it("rejects when requireRole throws FORBIDDEN and leaves the DB unchanged", async () => {
    requireRole.mockRejectedValue(Object.assign(new Error("FORBIDDEN"), { code: "FORBIDDEN" }));
    await expect(updateSettings(valid)).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await row()).locationLine).toBe("Old place");
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe("settings row missing", () => {
  beforeEach(async () => {
    await resetDb();
    cacheLife.mockReset();
  });

  it("returns short-lived public defaults instead of throwing", async () => {
    expect(await getSettings()).toMatchObject({
      edition: 2027,
      conferenceStartsAt: null,
      conferenceEndsAt: null,
      submissionUrl: null,
      contactEmail: "",
      locationLine: "Messiah University · Mechanicsburg, PA",
      ieeeStatusText: "IEEE technical co-sponsorship requested",
    });
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  it("still fails the strict read used by admin", async () => {
    await expect(getSettingsStrict()).rejects.toThrow(/db:seed/);
  });
});
