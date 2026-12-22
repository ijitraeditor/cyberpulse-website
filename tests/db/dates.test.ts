import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { importantDates } from "@/db/schema";
import { resetDb } from "./helpers";

const { requireRole, updateTag, cacheLife, cacheTag } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  updateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag, cacheLife }));

import { createDate, deleteDate, saveDate, updateDate } from "@/app/admin/(protected)/dates/actions";
import { listDates } from "@/db/queries/dates";

const valid = { label: "Paper submission", date: "2027-03-15", extended: false };
const rows = () => db.select().from(importantDates);

beforeEach(async () => {
  await resetDb();
  requireRole.mockReset().mockResolvedValue({ id: "2", name: "E", email: "e@x.org", role: "editor" });
  updateTag.mockReset();
  cacheLife.mockReset();
  cacheTag.mockReset();
});

describe("important dates actions", () => {
  it("lets an editor create a date that the list then includes", async () => {
    expect(await createDate(valid)).toEqual({ ok: true });
    expect(requireRole).toHaveBeenCalledWith("admin", "editor");
    expect(updateTag).toHaveBeenCalledWith("dates");
    expect(await listDates()).toMatchObject([{ ...valid, edition: 2027 }]);
    expect(cacheTag).toHaveBeenCalledWith("dates");
  });

  it("orders by date, then by creation order", async () => {
    await createDate({ ...valid, label: "B", date: "2027-05-31" });
    await createDate({ ...valid, label: "C", date: "2027-05-31" });
    await createDate({ ...valid, label: "A", date: "2027-03-15" });
    expect((await listDates()).map((d) => d.label)).toEqual(["A", "B", "C"]);
  });

  it("lists only the active edition", async () => {
    await db.insert(importantDates).values({ edition: 2026, label: "Old", date: "2026-01-01" });
    expect(await listDates()).toEqual([]);
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  it("updates a date and invalidates the tag", async () => {
    await createDate(valid);
    const [{ id }] = await rows();
    updateTag.mockReset();
    expect(await updateDate(id, { label: "Moved", date: "2027-03-22", extended: true })).toEqual({ ok: true });
    expect(await rows()).toMatchObject([{ id, label: "Moved", date: "2027-03-22", extended: true }]);
    expect(updateTag).toHaveBeenCalledWith("dates");
  });

  it("deletes a date and invalidates the tag", async () => {
    await createDate(valid);
    const [{ id }] = await rows();
    updateTag.mockReset();
    expect(await deleteDate(id)).toEqual({ ok: true });
    expect(await listDates()).toEqual([]);
    expect(updateTag).toHaveBeenCalledWith("dates");
  });

  it("rejects bad input without writing or invalidating", async () => {
    for (const [field, value] of [
      ["label", "   "],
      ["label", "x".repeat(161)],
      ["date", "2027-02-30"],
      ["date", ""],
      ["date", "0001-01-01"],
      ["extended", "yes"],
    ] as const) {
      const res = await createDate({ ...valid, [field]: value });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errors[field]?.length).toBeGreaterThan(0);
    }
    expect(await rows()).toEqual([]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("reports a missing or invalid id", async () => {
    for (const res of [await updateDate(999, valid), await deleteDate(999), await deleteDate(-1)]) {
      expect(res.ok).toBe(false);
    }
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("cannot update or delete another edition's date", async () => {
    await db.insert(importantDates).values({ edition: 2026, label: "Old", date: "2026-01-01" });
    const [{ id }] = await rows();
    updateTag.mockReset();
    expect((await updateDate(id, valid)).ok).toBe(false);
    expect((await deleteDate(id)).ok).toBe(false);
    expect(await rows()).toMatchObject([{ id, edition: 2026, label: "Old" }]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("maps form data for create and update", async () => {
    const fd = new FormData();
    fd.set("label", "From form");
    fd.set("date", "2027-04-01");
    fd.set("extended", "on");
    expect(await saveDate(null, null, fd)).toEqual({ ok: true });
    const [{ id }] = await rows();
    fd.delete("extended");
    expect(await saveDate(id, null, fd)).toEqual({ ok: true });
    expect(await rows()).toMatchObject([{ id, label: "From form", extended: false }]);
  });

  it("changes nothing when requireRole throws", async () => {
    await createDate(valid);
    const [{ id }] = await rows();
    updateTag.mockReset();
    requireRole.mockRejectedValue(Object.assign(new Error("FORBIDDEN"), { code: "FORBIDDEN" }));
    await expect(createDate(valid)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(updateDate(id, { ...valid, label: "X" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(deleteDate(id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await rows()).toMatchObject([{ id, label: valid.label }]);
    expect(updateTag).not.toHaveBeenCalled();
  });
});
