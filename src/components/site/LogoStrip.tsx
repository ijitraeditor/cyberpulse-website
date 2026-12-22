import type { Sponsor } from "@/db/schema";

// Text only: no IEEE or indexer logos until an agreement exists.
const PLACEHOLDERS = ["IEEE (co-sponsorship requested)", "Indexing partner (TBA)"];

export function LogoStrip({
  sponsors,
  indexingPlaceholders = false,
}: {
  sponsors: Sponsor[];
  indexingPlaceholders?: boolean;
}) {
  return (
    <ul className="flex flex-wrap items-stretch justify-center gap-4">
      {sponsors.map((s) => {
        const logo = (
          // eslint-disable-next-line @next/next/no-img-element -- uploads are served by our own route
          <img src={s.logoPath} alt={s.logoAlt} loading="lazy" className="max-h-16 max-w-40 object-contain" />
        );
        return (
          <li key={s.id} className="flex min-h-24 min-w-48 items-center justify-center rounded-xl border bg-white p-4">
            {s.url ? (
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue"
              >
                {logo}
              </a>
            ) : (
              logo
            )}
          </li>
        );
      })}
      {indexingPlaceholders &&
        PLACEHOLDERS.map((label) => (
          <li
            key={label}
            className="flex min-h-24 min-w-48 items-center justify-center rounded-xl border border-dashed border-gray/50 bg-paper p-4 text-center font-mono text-xs text-gray"
          >
            {label}
          </li>
        ))}
    </ul>
  );
}
