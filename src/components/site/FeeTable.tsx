import { CATEGORIES, CATEGORY_LABELS, formatUsd, MAX_EXTRA_PAGES, periodAt, type PricingConfig } from "@/lib/pricing";
import { formatEventDate } from "@/lib/time";

/** Public fee table: in-person prices, with the virtual discount and extra fees below. */
export function FeeTable({ config, now }: { config: PricingConfig; now: Date }) {
  const current = periodAt(now, config);
  const currentTag = <span className="ml-2 rounded-full bg-sky/15 px-2 py-0.5 text-xs font-semibold text-navy">current</span>;
  return (
    <div>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[30rem] text-left text-sm sm:text-base">
          <caption className="px-4 pt-4 pb-2 text-left font-heading text-lg font-semibold text-navy">
            Registration fees (USD)
          </caption>
          <thead className="bg-paper">
            <tr>
              <th scope="col" className="px-4 py-3">Category</th>
              <th scope="col" className="px-4 py-3">
                Early Bird (until {formatEventDate(config.earlyBirdEndsAt)}){current === "early" && currentTag}
              </th>
              <th scope="col" className="px-4 py-3">
                Regular{current === "regular" && currentTag}
              </th>
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((c) => (
              <tr key={c} className="border-t">
                <th scope="row" className="px-4 py-3 font-medium">{CATEGORY_LABELS[c]}</th>
                <td className="px-4 py-3 tabular-nums">{formatUsd(config.prices[c].early)}</td>
                <td className="px-4 py-3 tabular-nums">{formatUsd(config.prices[c].regular)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-4 space-y-1 text-sm text-ink">
        <li>Prices are for attending in person in Mechanicsburg, PA.</li>
        <li>Virtual attendance: {formatUsd(config.virtualDiscountCents)} less than in person.</li>
        <li>Extra paper: {formatUsd(config.extraPaperFeeCents)} for each paper after the first on one registration.</li>
        <li>
          Extra page: {formatUsd(config.extraPageFeeCents)} per page, up to {MAX_EXTRA_PAGES} pages per paper (papers
          over 6 pages).
        </li>
      </ul>
    </div>
  );
}
