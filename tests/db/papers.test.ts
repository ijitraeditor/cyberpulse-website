import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { papers } from "@/db/schema";
import { insertPaper, insertRegistration, linkPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { requireRole, getCurrentUser, AuthGuardError } = vi.hoisted(() => {
  class AuthGuardError extends Error {
    constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
      super(code);
    }
  }
  return { requireRole: vi.fn(), getCurrentUser: vi.fn(), AuthGuardError };
});
vi.mock("@/lib/auth-guard", () => ({ requireRole, getCurrentUser, AuthGuardError }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

import { deletePaper, importPapers } from "@/app/admin/(protected)/papers/actions";
import { GET as exportPapers } from "@/app/admin/(protected)/papers/export/route";
import { coveringRegistration, findPapersByIds, listPapersWithCoverage } from "@/db/queries/papers";

const admin = { id: "1", name: "A", email: "a@x.org", role: "admin" };

function csvForm(text: string): FormData {
  const f = new FormData();
  f.set("file", new File([text], "papers.csv", { type: "text/csv" }));
  return f;
}

describe("accepted papers", () => {
  beforeEach(async () => {
    await resetDb();
    requireRole.mockReset().mockResolvedValue(admin);
  });

  it("imports, then updates on re-import", async () => {
    const first = await importPapers(null, csvForm("Paper ID,Title,Authors\n101,Old title,A\n102,Other,B\n"));
    expect(first).toEqual({ ok: true, inserted: 2, updated: 0, skipped: [] });
    const second = await importPapers(null, csvForm("Paper ID,Title,Authors\n101,New title,A\n"));
    expect(second).toEqual({ ok: true, inserted: 0, updated: 1, skipped: [] });
    const [p] = await db.select().from(papers).where(eq(papers.paperId, "101"));
    expect(p.title).toBe("New title");
  });

  it("keeps coverage links when re-importing", async () => {
    await importPapers(null, csvForm("Paper ID,Title\n101,T\n"));
    const [p] = await findPapersByIds(2027, ["101"]);
    const reg = await insertRegistration({ status: "paid" });
    await linkPaper(reg.id, p.id);
    await importPapers(null, csvForm("Paper ID,Title\n101,T2\n"));
    expect(await coveringRegistration(p.id)).toBe(reg.regNo);
  });

  it("reports a file without the needed columns", async () => {
    const res = await importPapers(null, csvForm("Authors\nx\n"));
    expect(res).toEqual({ ok: false, errors: { file: ["The file needs Paper ID and Title columns"] } });
  });

  it("lists coverage: paid covers, refunded does not", async () => {
    const a = await insertPaper("A1");
    const b = await insertPaper("B1");
    await linkPaper((await insertRegistration({ status: "paid" })).id, a);
    await linkPaper((await insertRegistration({ status: "refunded" })).id, b);
    const notCovered = await listPapersWithCoverage({ notCovered: true });
    expect(notCovered.map((p) => p.paperId)).toEqual(["B1"]);
    const all = await listPapersWithCoverage();
    expect(all.find((p) => p.paperId === "A1")?.coveredBy).toMatch(/^CP27-\d{4}$/);
  });

  it("excludes a given registration when checking coverage", async () => {
    const a = await insertPaper("A1");
    const reg = await insertRegistration({ status: "paid" });
    await linkPaper(reg.id, a);
    expect(await coveringRegistration(a, reg.id)).toBeNull();
  });

  it("refuses an editor", async () => {
    requireRole.mockRejectedValue(new AuthGuardError("FORBIDDEN"));
    const res = await importPapers(null, csvForm("Paper ID,Title\n1,T\n"));
    expect(res).toEqual({ ok: false, errors: { form: ["You don't have permission to do that."] } });
  });

  it("will not delete a paper linked to a registration", async () => {
    const a = await insertPaper("A1");
    await linkPaper((await insertRegistration()).id, a);
    expect(await deletePaper(a)).toEqual({ ok: false, errors: { form: ["This paper is linked to a registration"] } });
    const b = await insertPaper("B1");
    expect(await deletePaper(b)).toEqual({ ok: true });
  });

  it("exports CSV for an admin and refuses an editor", async () => {
    await insertPaper("A1", "Title, with comma");
    getCurrentUser.mockResolvedValue({ ...admin, role: "editor" });
    expect((await exportPapers(new Request("http://x/admin/papers/export"))).status).toBe(403);
    getCurrentUser.mockResolvedValue(admin);
    const res = await exportPapers(new Request("http://x/admin/papers/export"));
    expect(await res.text()).toBe('Paper ID,Title,Authors,Author emails,Track,Covered by\r\nA1,"Title, with comma",A,a@x.test,,\r\n');
  });
});
