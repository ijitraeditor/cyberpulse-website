import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { registrationConfig, registrationPrices } from "@/db/schema";
import { activeEdition } from "@/lib/edition";
import {
  CATEGORIES,
  DEFAULT_DATES_NY,
  DEFAULT_FEES_CENTS,
  DEFAULT_PRICES_CENTS,

  type Category,
  type Period,
  type PricingConfig,
} from "@/lib/pricing";
import { nyWallToUtc } from "@/lib/time";

/** Used before the seed has run: the approved defaults. */
export function defaultPricingConfig(): PricingConfig {
  return {
    prices: DEFAULT_PRICES_CENTS,
    ...DEFAULT_FEES_CENTS,
    opensAt: nyWallToUtc(DEFAULT_DATES_NY.opensAt)!,
    earlyBirdEndsAt: nyWallToUtc(DEFAULT_DATES_NY.earlyBirdEndsAt)!,
    closesAt: nyWallToUtc(DEFAULT_DATES_NY.closesAt)!,
    inPersonClosed: false,
    registrationClosed: false,
  };
}

async function read(): Promise<PricingConfig | null> {
  const edition = activeEdition();
  const [cfg] = await db.select().from(registrationConfig).where(eq(registrationConfig.edition, edition));
  if (!cfg) return null;
  const rows = await db.select().from(registrationPrices).where(eq(registrationPrices.edition, edition));
  const prices = Object.fromEntries(
    CATEGORIES.map((c) => [c, { ...DEFAULT_PRICES_CENTS[c] }]),
  ) as Record<Category, Record<Period, number>>;
  for (const r of rows) prices[r.category][r.period as Period] = r.amountCents;
  return {
    prices,
    virtualDiscountCents: cfg.virtualDiscountCents,
    extraPaperFeeCents: cfg.extraPaperFeeCents,
    extraPageFeeCents: cfg.extraPageFeeCents,
    earlyBirdEndsAt: cfg.earlyBirdEndsAt,
    opensAt: cfg.opensAt,
    closesAt: cfg.closesAt,
    inPersonClosed: cfg.inPersonClosed,
    registrationClosed: cfg.registrationClosed,
  };
}

/** Uncached: the server order amount and admin screens read this. */
export async function getPricingConfigUncached(): Promise<PricingConfig> {
  return (await read()) ?? defaultPricingConfig();
}

/** Public read for the fee table. Expired by revalidatePublic("pricing"). */
export async function getPricingConfig(): Promise<PricingConfig> {
  "use cache";
  cacheTag("pricing");
  const cfg = await read();
  if (cfg) return cfg;
  cacheLife("minutes");
  return defaultPricingConfig();
}

