import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { registrations } from "@/db/schema";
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
vi.mock("@/lib/email", () => ({ sendMail: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));

import { manualRefundAction, updateRegistrationDetails } from "@/app/admin/(protected)/registrations/actions";
import { GET as exportRegistrations } from "@/app/admin/(protected)/registrations/export/route";
import { listRegistrations, registrationStats } from "@/db/queries/registrations";

const admin = { id: "1", name: "A", email: "a@x.org", role: "admin" };

function form(values: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

beforeEach(async () => {
  await resetDb();
  requireRole.mockReset().mockResolvedValue(admin);
  getCurrentUser.mockReset().mockResolvedValue(admin);
});

describe("listRegistrations", () => {
  it("filters by status, papers and search text", async () => {
    const a = await insertRegistration({ status: "paid", email: "ada@example.test" });
    await insertRegistration({ status: "pending" });
    await linkPaper(a.id, await insertPaper("P1"));
    expect((await listRegistrations({ status: "paid" })).map((r) => r.id)).toEqual([a.id]);
    expect((await listRegistrations({ papers: "yes" })).map((r) => r.id)).toEqual([a.id]);
    expect((await listRegistrations({ papers: "no" })).map((r) => r.status)).toEqual(["pending"]);
    expect((await listRegistrations({ q: "ada@" })).map((r) => r.id)).toEqual([a.id]);
    expect((await listRegistrations({ q: a.regNo! })).map((r) => r.id)).toEqual([a.id]);
    expect(await listRegistrations({})).toHaveLength(2);
  });

  it("treats % and _ in the search as plain text", async () => {
    await insertRegistration();
    await insertRegistration();
    expect(await listRegistrations({ q: "%" })).toHaveLength(0);
    expect(await listRegistrations({ q: "_" })).toHaveLength(0);
  });

  it("filters review notes and visa", async () => {
    const a = await insertRegistration({ reviewNote: "Duplicate paper P1", needsVisa: true });
    await insertRegistration();
    expect((await listRegistrations({ review: "yes" })).map((r) => r.id)).toEqual([a.id]);
    expect((await listRegistrations({ visa: "yes" })).map((r) => r.id)).toEqual([a.id]);
  });
});

describe("registrationStats", () => {
  it("counts by status and nets refunds out of revenue", async () => {
    await insertRegistration({ status: "paid", amountCents: 95000 });
    await insertRegistration({ status: "paid_offline", amountCents: 75000 });
    await insertRegistration({ status: "partially_refunded", amountCents: 75000, refundedCents: 20000 });
    await insertRegistration({ status: "pending", amountCents: 50000 });
    const s = await registrationStats();
    expect(s.revenueCents).toBe(95000 + 75000 + 75000 - 20000);
    expect(s.byStatus.paid).toBe(1);
    expect(s.byStatus.pending).toBe(1);
    expect(s.byStatus.cancelled).toBe(0);
    expect(s.byCategory.academic).toBe(4);
    expect(s.byMode.in_person).toBe(4);
  });
});

describe("admin edits", () => {
  it("edits details but never the amount", async () => {
    const r = await insertRegistration();
    const res = await updateRegistrationDetails(
      r.id,
      null,
      form({ fullName: "New Name", email: "new@example.test", affiliation: "Uni", country: "USA", amountCents: "1", reviewNote: "Checked ID" }),
    );
    expect(res).toEqual({ ok: true });
    const [after] = await db.select().from(registrations).where(eq(registrations.id, r.id));
    expect(after).toMatchObject({ fullName: "New Name", email: "new@example.test", amountCents: 75000, reviewNote: "Checked ID" });
  });

  it("refuses an editor", async () => {
    const r = await insertRegistration();
    requireRole.mockRejectedValue(new AuthGuardError("FORBIDDEN"));
    expect(await updateRegistrationDetails(r.id, null, form({ fullName: "X" }))).toEqual({
      ok: false,
      errors: { form: ["You don't have permission to do that."] },
    });
  });

  it("records a manual refund for an offline payment", async () => {
    const r = await insertRegistration({ status: "paid_offline", paymentMethod: "bank_transfer" });
    expect(await manualRefundAction(r.id, null, form({ refund: "200" }))).toEqual({ ok: true });
    const [after] = await db.select().from(registrations).where(eq(registrations.id, r.id));
    expect(after).toMatchObject({ status: "partially_refunded", refundedCents: 20000 });
  });
});

describe("CSV export", () => {
  it("refuses an editor", async () => {
    getCurrentUser.mockResolvedValue({ ...admin, role: "editor" });
    const res = await exportRegistrations(new Request("http://x/admin/registrations/export"));
    expect(res.status).toBe(403);
  });

  it("exports the filtered set for an admin", async () => {
    const a = await insertRegistration({ status: "paid" });
    await insertRegistration({ status: "pending" });
    await linkPaper(a.id, await insertPaper("P1"));
    const res = await exportRegistrations(new Request("http://x/admin/registrations/export?status=paid"));
    const text = await res.text();
    const lines = text.trim().split("\r\n");
    expect(lines[0].startsWith("Reg no,Status,Payment method,Category,Mode,Full name,Email")).toBe(true);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain(a.regNo!);
    expect(lines[1]).toContain("P1");
  });
});
