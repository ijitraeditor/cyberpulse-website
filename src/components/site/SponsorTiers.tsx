import type { SponsorTier } from "@/db/schema";
import { DEFAULT_BENEFITS, SPONSOR_TIERS, TIER_LABELS } from "@/lib/sponsors";

/** One card per tier, whether or not the database has a row for it yet. */
export function SponsorTiers({ tiers }: { tiers: SponsorTier[] }) {
  return (
    <>
      <ul className="grid gap-4 md:grid-cols-3">
        {SPONSOR_TIERS.map((name) => {
          const tier = tiers.find((t) => t.name === name);
          const benefits = (tier?.benefits ?? DEFAULT_BENEFITS).split("\n").filter((b) => b.trim());
          return (
            <li key={name} className="rounded-xl border bg-white p-5">
              <h3 className="font-heading text-xl font-semibold text-navy">{TIER_LABELS[name]}</h3>
              {tier?.priceText && <p className="mt-1 font-mono text-sm text-ink">{tier.priceText}</p>}
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
                {benefits.map((benefit, i) => (
                  <li key={i}>{benefit}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <p className="mt-6">
        <a
          href="#contact-form"
          className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 text-sm font-bold text-white hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
        >
          Become a sponsor
        </a>
      </p>
    </>
  );
}
