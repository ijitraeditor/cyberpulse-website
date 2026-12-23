import { beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "@/db/seed";
import { resetRateLimits } from "@/lib/rate-limit";
import { insertPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock("@/lib/auth-guard", () => ({ requireRole: vi.fn(), AuthGuardError: class extends Error {} }));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }) }));

import { lookupPaper, registerByBankTransfer } from "@/app/(public)/registration/actions";
import { getRegistrationForToken } from "@/lib/registration/service";

const valid = {
  fullName: "Ravi Kumar", email: "ravi@example.test", affiliation: "IIT", country: "India",
  category: "academic", mode: "virtual", papers: [{ paperId: "P1", extraPages: 0 }], needsVisa: false, consent: true,
};

beforeEach(async () => {
  await resetDb();
  await seed();
  await insertPaper("P1", "Grid security");
  resetRateLimits();
  sendMail.mockReset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-05-01T12:00:00Z") });
});

describe("registerByBankTransfer", () => {
  it("saves a pending bank-transfer registration and emails the instructions", async () => {
    const res = await registerByBankTransfer(valid);
    if (!res.ok) throw new Error(JSON.stringify(res));
    expect(res.regNo).toBe("CP27-0001");
    const reg = await getRegistrationForToken("CP27-0001", res.token);
    expect(reg).toMatchObject({ status: "pending", paymentMethod: "bank_transfer", amountCents: 55000 });
    const mails = sendMail.mock.calls.map(([m]) => m);
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe("ravi@example.test");
    expect(mails[0].text).toContain("Quote CP27-0001");
  });

  it("notifies the organizer when an address is set", async () => {
    process.env.ORGANIZER_NOTIFY_EMAIL = "chairs@example.test";
    await registerByBankTransfer(valid);
    delete process.env.ORGANIZER_NOTIFY_EMAIL;
    expect(sendMail.mock.calls.map(([m]) => m.subject)).toContain("New bank-transfer registration CP27-0001 (unpaid)");
  });

  it("refuses a filled honeypot", async () => {
    expect(await registerByBankTransfer({ ...valid, company_website: "x" })).toEqual({
      ok: false,
      message: "Registration could not be submitted.",
    });
  });
});

describe("lookupPaper", () => {
  it("finds an accepted paper's title", async () => {
    expect(await lookupPaper("P1")).toEqual({ ok: true, title: "Grid security" });
    expect(await lookupPaper("p1")).toEqual({ ok: true, title: "Grid security" });
  });

  it("explains an unknown paper", async () => {
    expect(await lookupPaper("Z9")).toEqual({ ok: false, message: "Paper Z9 is not on the accepted list" });
  });
});
