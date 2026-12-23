/** Registration categories, modes and price periods (design doc §4). */
export const CATEGORIES = [
  "academic_ieee",
  "academic",
  "industry_ieee",
  "industry",
  "student",
  "listener",
] as const;
export const MODES = ["in_person", "virtual"] as const;
export const PERIODS = ["early", "regular"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Mode = (typeof MODES)[number];
export type Period = (typeof PERIODS)[number];

/** In-person prices in cents, approved by the organizer on 2026-12-22. */
export const DEFAULT_PRICES_CENTS: Record<Category, Record<Period, number>> = {
  academic_ieee: { early: 65000, regular: 75000 },
  academic: { early: 75000, regular: 85000 },
  industry_ieee: { early: 109900, regular: 119900 },
  industry: { early: 119500, regular: 129500 },
  student: { early: 45000, regular: 55000 },
  listener: { early: 35000, regular: 45000 },
};

export const DEFAULT_FEES_CENTS = {
  virtualDiscountCents: 20000,
  extraPaperFeeCents: 20000,
  extraPageFeeCents: 10000,
} as const;

/** New York wall times; each end minute is inclusive. */
export const DEFAULT_DATES_NY = {
  opensAt: "2027-04-15T00:00",
  earlyBirdEndsAt: "2027-05-31T23:59",
  closesAt: "2027-07-01T23:59",
} as const;

export const MAX_EXTRA_PAGES = 2;

export const CATEGORY_LABELS: Record<Category, string> = {
  academic_ieee: "Academician, IEEE member",
  academic: "Academician, non-member",
  industry_ieee: "Industry, IEEE member",
  industry: "Industry, non-member",
  student: "Student",
  listener: "Listener / Attendee",
};

export const MODE_LABELS: Record<Mode, string> = {
  in_person: "In person",
  virtual: "Virtual",
};

export type PricingConfig = {
  prices: Record<Category, Record<Period, number>>;
  virtualDiscountCents: number;
  extraPaperFeeCents: number;
  extraPageFeeCents: number;
  earlyBirdEndsAt: Date;
  opensAt: Date;
  closesAt: Date;
  inPersonClosed: boolean;
  registrationClosed: boolean;
};

export type PriceBreakdown = {
  period: Period;
  baseCents: number;
  discountCents: number;
  extraPapersCents: number;
  extraPagesCents: number;
  totalCents: number;
};

const MINUTE_MS = 60_000;

/** True while `now` is inside the end minute or before it. */
function notPast(now: Date, end: Date): boolean {
  return now.getTime() < end.getTime() + MINUTE_MS;
}

export function acceptsPapers(category: Category): boolean {
  return category !== "listener";
}

export function periodAt(now: Date, cfg: PricingConfig): Period {
  return notPast(now, cfg.earlyBirdEndsAt) ? "early" : "regular";
}

export function registrationState(now: Date, cfg: PricingConfig): "not_open" | "open" | "closed" {
  if (cfg.registrationClosed || !notPast(now, cfg.closesAt)) return "closed";
  if (now.getTime() < cfg.opensAt.getTime()) return "not_open";
  return "open";
}

/** The only price source: the fee table, the form summary and the server order all use it. */
export function getPrice(
  input: { category: Category; mode: Mode; now: Date; papers: { extraPages: number }[] },
  cfg: PricingConfig,
): PriceBreakdown {
  const { category, mode, now, papers } = input;
  if (papers.length > 0 && !acceptsPapers(category)) {
    throw new Error("Listeners cannot add papers");
  }
  for (const p of papers) {
    if (!Number.isInteger(p.extraPages) || p.extraPages < 0 || p.extraPages > MAX_EXTRA_PAGES) {
      throw new Error(`Extra pages must be 0 to ${MAX_EXTRA_PAGES}`);
    }
  }
  const period = periodAt(now, cfg);
  const baseCents = cfg.prices[category][period];
  const discountCents = mode === "virtual" ? Math.min(cfg.virtualDiscountCents, baseCents) : 0;
  const extraPapersCents = Math.max(0, papers.length - 1) * cfg.extraPaperFeeCents;
  const extraPagesCents = papers.reduce((sum, p) => sum + p.extraPages, 0) * cfg.extraPageFeeCents;
  return {
    period,
    baseCents,
    discountCents,
    extraPapersCents,
    extraPagesCents,
    totalCents: baseCents - discountCents + extraPapersCents + extraPagesCents,
  };
}

/** 109900 → "$1,099"; 5050 → "$50.50". */
export function formatUsd(cents: number): string {
  const whole = cents % 100 === 0;
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}
