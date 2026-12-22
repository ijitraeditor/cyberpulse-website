/** Display order, highest first. Matches the database enum. */
export const SPONSOR_TIERS = ["platinum", "gold", "silver"] as const;
export type SponsorTierName = (typeof SPONSOR_TIERS)[number];
export const TIER_LABELS: Record<SponsorTierName, string> = {
  platinum: "Platinum",
  gold: "Gold",
  silver: "Silver",
};
/** Shown (and seeded) until the organizers enter real benefits. */
export const DEFAULT_BENEFITS = "Benefits to be announced.";
