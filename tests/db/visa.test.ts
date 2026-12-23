import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { visaRequests } from "@/db/schema";
import { seed } from "@/db/seed";
import { hashToken } from "@/lib/registration/token";
import { insertRegistration } from "./fixtures";
import { resetDb } from "./helpers";

const { requireRole, getCurrentUser, sendMail, AuthGuardError } = vi.hoisted(() => {
  class AuthGuardError extends Error {
    constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
      super(code);
    }
  }
  return { requireRole: vi.fn(), getCurrentUser: vi.fn(), sendMail: vi.fn(), AuthGuardError };
});
vi.mock("@/lib/auth-guard", () => ({ requireRole, getCurrentUser, AuthGuardError }));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));

import { submitVisaRequest } from "@/app/(public)/registration/visa/actions";
import { markLetterSent } from "@/app/admin/(protected)/visa/actions";
import { GET as exportVisa } from "@/app/admin/(protected)/visa/export/route";
import { listVisaRequests } from "@/db/queries/visa";

const admin = { id: "1", name: "A", email: "a@x.org", role: "admin" };
const TOKEN = "secret-token";

function form(over: Record<string, string> = {}): FormData {
  const f = new FormData();
  const v = {
    passportName: "RAVI KUMAR", nationality: "Indian", passportNumber: "Z1234567", dateOfBirth: "1990-04-02",
    paperRef: "P1", embassy: "US Consulate, Chennai", ...over,
  };
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
}

beforeEach(async () => {
  await resetDb();
  await seed();
  sendMail.mockReset();
  requireRole.mockReset().mockResolvedValue(admin);
  getCurrentUser.mockReset().mockResolvedValue(admin);
});

const reg = (over = {}) =>
  insertRegistration({ status: "paid", needsVisa: true, accessTokenHash: hashToken(TOKEN), ...over });

describe("submitVisaRequest", () => {
  it("saves a request for a paid registration and notifies the organizer", async () => {
    process.env.ORGANIZER_NOTIFY_EMAIL = "chairs@example.test";
    const r = await reg();
    expect(await submitVisaRequest(r.regNo!, TOKEN, null, form())).toEqual({ ok: true });
    delete process.env.ORGANIZER_NOTIFY_EMAIL;
    const [row] = await db.select().from(visaRequests);
    expect(row).toMatchObject({ registrationId: r.id, passportNumber: "Z1234567", status: "requested" });
    expect(sendMail.mock.calls[0][0].subject).toBe(`Visa letter request ${r.regNo}`);
  });

  it("refuses an unpaid registration", async () => {
    const r = await reg({ status: "pending" });
    expect(await submitVisaRequest(r.regNo!, TOKEN, null, form())).toEqual({
      ok: false,
      errors: { form: ["Visa letters are available after payment"] },
    });
  });

  it("refuses a wrong token without saving", async () => {
    const r = await reg();
    expect((await submitVisaRequest(r.regNo!, "wrong", null, form()))?.ok).toBe(false);
    expect(await db.select().from(visaRequests)).toHaveLength(0);
  });

  it("updates rather than duplicating on resubmission", async () => {
    const r = await reg();
    await submitVisaRequest(r.regNo!, TOKEN, null, form());
    await submitVisaRequest(r.regNo!, TOKEN, null, form({ embassy: "US Embassy, New Delhi" }));
    const rows = await db.select().from(visaRequests);
    expect(rows).toHaveLength(1);
    expect(rows[0].embassy).toBe("US Embassy, New Delhi");
  });

  it("validates the date of birth", async () => {
    const r = await reg();
    const res = await submitVisaRequest(r.regNo!, TOKEN, null, form({ dateOfBirth: "2999-01-01" }));
    expect(res).toEqual({ ok: false, errors: { dateOfBirth: ["Enter your date of birth"] } });
  });
});

describe("admin visa letters", () => {
  it("lists requests and marks a letter sent", async () => {
    const r = await reg();
    await submitVisaRequest(r.regNo!, TOKEN, null, form());
    const [item] = await listVisaRequests();
    expect(item).toMatchObject({ regNo: r.regNo, passportName: "RAVI KUMAR" });
    expect(await markLetterSent(item.id)).toEqual({ ok: true });
    expect((await listVisaRequests())[0].status).toBe("letter_sent");
  });

  it("refuses an editor", async () => {
    requireRole.mockRejectedValue(new AuthGuardError("FORBIDDEN"));
    await expect(markLetterSent(1)).rejects.toMatchObject({ code: "FORBIDDEN" });
    getCurrentUser.mockResolvedValue({ ...admin, role: "editor" });
    expect((await exportVisa()).status).toBe(403);
  });

  it("exports CSV for an admin", async () => {
    const r = await reg();
    await submitVisaRequest(r.regNo!, TOKEN, null, form());
    const text = await (await exportVisa()).text();
    expect(text.split("\r\n")[0]).toBe(
      "Reg no,Full name,Email,Passport name,Nationality,Passport number,Date of birth,Paper,Embassy,Status,Requested at",
    );
    expect(text).toContain("Z1234567");
  });
});
