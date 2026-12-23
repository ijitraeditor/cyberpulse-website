import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { seed } from "@/db/seed";
import { CATEGORIES } from "@/lib/pricing";
import { resetDb } from "./helpers";

const { requireRole, updateTag, AuthGuardError } = vi.hoisted(() => {
  class AuthGuardError extends Error {
    constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
      super(code);
    }
  }
  return { requireRole: vi.fn(), updateTag: vi.fn(), AuthGuardError };
});
vi.mock("@/lib/auth-guard", () => ({ requireRole, AuthGuardError }));
vi.mock("next/cache", () => ({ updateTag, revalidateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

import { savePricing } from "@/app/admin/(protected)/settings/pricing-actions";
import { updateSettings } from "@/app/admin/(protected)/settings/actions";
import { getPricingConfigUncached } from "@/db/queries/pricing";

const admin = { id: "1", name: "A", email: "a@x.org", role: "admin" };

function form(overrides: Record<string, string> = {}): FormData {
  const f = new FormData();
  const dollars: Record<string, string> = {
    academic_ieee: "650/750", academic: "750/850", industry_ieee: "1099/1199",
    industry: "1195/1295", student: "450/550", listener: "350/450",
  };
  for (const c of CATEGORIES) {
    const [e, r] = dollars[c].split("/");
    f.set(`price.${c}.early`, e);
    f.set(`price.${c}.regular`, r);
  }
  f.set("virtualDiscount", "200");
  f.set("extraPaperFee", "200");
  f.set("extraPageFee", "100");
  f.set("opensAt", "2027-04-15T00:00");
  f.set("earlyBirdEndsAt", "2027-05-31T23:59");
  f.set("closesAt", "2027-07-01T23:59");
  for (const [k, v] of Object.entries(overrides)) f.set(k, v);
  return f;
}

describe("savePricing", () => {
  beforeEach(async () => {
    await resetDb();
    await seed();
    requireRole.mockReset().mockResolvedValue(admin);
    updateTag.mockReset();
  });

  it("saves a new price in cents and expires the pricing tag", async () => {
    const res = await savePricing(null, form({ "price.academic.early": "700" }));
    expect(res).toEqual({ ok: true });
    const cfg = await getPricingConfigUncached();
    expect(cfg.prices.academic.early).toBe(70000);
    expect(cfg.earlyBirdEndsAt.toISOString()).toBe("2027-06-01T03:59:00.000Z");
    expect(updateTag).toHaveBeenCalledWith("pricing");
  });

  it("saves the closing switches", async () => {
    await savePricing(null, form({ inPersonClosed: "on" }));
    const cfg = await getPricingConfigUncached();
    expect(cfg.inPersonClosed).toBe(true);
    expect(cfg.registrationClosed).toBe(false);
  });

  it("refuses an editor", async () => {
    requireRole.mockRejectedValue(new AuthGuardError("FORBIDDEN"));
    const res = await savePricing(null, form());
    expect(res).toEqual({ ok: false, errors: { form: ["You don't have permission to do that."] } });
  });

  it("rejects closing before opening", async () => {
    const res = await savePricing(null, form({ closesAt: "2027-04-01T00:00" }));
    expect(res?.ok).toBe(false);
    expect(res && !res.ok && res.errors.closesAt).toEqual(["Registration must open before it closes"]);
  });

  it("rejects an Early Bird end outside the window", async () => {
    const res = await savePricing(null, form({ earlyBirdEndsAt: "2027-08-01T00:00" }));
    expect(res && !res.ok && res.errors.earlyBirdEndsAt).toEqual(["Early Bird must end between opening and closing"]);
  });

  it("rejects cents", async () => {
    const res = await savePricing(null, form({ "price.student.early": "12.5" }));
    expect(res && !res.ok && res.errors["price.student.early"]).toEqual(["Enter a whole dollar amount"]);
  });
});

describe("payee settings", () => {
  beforeEach(async () => {
    await resetDb();
    await seed();
    requireRole.mockReset().mockResolvedValue(admin);
  });

  it("saves and reads back payee and bank details", async () => {
    const res = await updateSettings({
      locationLine: "Messiah University, Mechanicsburg, PA",
      contactEmail: "chairs@example.org",
      ieeeStatusText: "IEEE technical co-sponsorship requested",
      payeeLegalName: "Futuregen Research Foundation",
      payeeAddress: "Chennai, India",
      payeeTaxIds: "PAN ABCDE1234F",
      bankTransferDetails: "Bank: X\nIFSC: Y",
    });
    expect(res).toEqual({ ok: true });
    const [r] = await db.select().from(settings).where(eq(settings.id, 1));
    expect(r.payeeLegalName).toBe("Futuregen Research Foundation");
    expect(r.bankTransferDetails).toBe("Bank: X\nIFSC: Y");
  });

  it("stores blank payee fields as null", async () => {
    await updateSettings({
      locationLine: "L", contactEmail: "c@example.org", ieeeStatusText: "I",
      payeeLegalName: "  ", payeeAddress: "", payeeTaxIds: "", bankTransferDetails: "",
    });
    const [r] = await db.select().from(settings).where(eq(settings.id, 1));
    expect(r.payeeLegalName).toBeNull();
  });
});
