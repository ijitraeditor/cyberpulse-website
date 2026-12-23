"use server";

import { db } from "@/db";
import { registrationConfig, registrationPrices } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { activeEdition } from "@/lib/edition";
import { guardForm } from "@/lib/form-guard";
import { CATEGORIES, PERIODS } from "@/lib/pricing";
import { revalidatePublic } from "@/lib/revalidate";
import { nyWallToUtc } from "@/lib/time";
import { pricingSchema } from "@/lib/validation";

export type PricingResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type PricingFormState = PricingResult | null;

async function updatePricing(input: unknown): Promise<PricingResult> {
  await requireRole("admin");
  const parsed = pricingSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      // prices.academic.early → price.academic.early, matching the input names.
      const path = issue.path.map(String);
      const key = path[0] === "prices" ? `price.${path.slice(1).join(".")}` : (path[0] ?? "form");
      (errors[key] ??= []).push(issue.message);
    }
    return { ok: false, errors };
  }
  const v = parsed.data;
  const edition = activeEdition();
  const values = {
    virtualDiscountCents: v.virtualDiscount * 100,
    extraPaperFeeCents: v.extraPaperFee * 100,
    extraPageFeeCents: v.extraPageFee * 100,
    opensAt: new Date(v.opensAt),
    earlyBirdEndsAt: new Date(v.earlyBirdEndsAt),
    closesAt: new Date(v.closesAt),
    inPersonClosed: v.inPersonClosed,
    registrationClosed: v.registrationClosed,
  };
  await db.transaction(async (tx) => {
    await tx
      .insert(registrationConfig)
      .values({ edition, ...values })
      .onDuplicateKeyUpdate({ set: values });
    for (const category of CATEGORIES) {
      for (const period of PERIODS) {
        const amountCents = v.prices[category][period] * 100;
        await tx
          .insert(registrationPrices)
          .values({ edition, category, period, amountCents })
          .onDuplicateKeyUpdate({ set: { amountCents } });
      }
    }
  });
  revalidatePublic("pricing");
  return { ok: true };
}

/** useActionState adapter: dates are New York wall time, prices whole dollars. */
export async function savePricing(_prev: PricingFormState, formData: FormData): Promise<PricingFormState> {
  const str = (k: string) => String(formData.get(k) ?? "");
  const toUtc = (k: string) => nyWallToUtc(str(k))?.toISOString() ?? "invalid";
  return guardForm(() =>
    updatePricing({
      prices: Object.fromEntries(
        CATEGORIES.map((c) => [c, { early: str(`price.${c}.early`), regular: str(`price.${c}.regular`) }]),
      ),
      virtualDiscount: str("virtualDiscount"),
      extraPaperFee: str("extraPaperFee"),
      extraPageFee: str("extraPageFee"),
      opensAt: toUtc("opensAt"),
      earlyBirdEndsAt: toUtc("earlyBirdEndsAt"),
      closesAt: toUtc("closesAt"),
      inPersonClosed: formData.get("inPersonClosed") === "on",
      registrationClosed: formData.get("registrationClosed") === "on",
    }),
  );
}
