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
