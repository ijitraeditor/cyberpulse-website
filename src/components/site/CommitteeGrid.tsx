import { UserRound } from "lucide-react";
import {
  COMMITTEE_GROUPS,
  COMMITTEE_HEADINGS,
  initials,
  isPlaceholder,
  type CommitteeGroups,
} from "@/lib/committee";

export function CommitteeGrid({ groups }: { groups: CommitteeGroups }) {
  const filled = COMMITTEE_GROUPS.filter((g) => groups[g].length > 0);
  if (filled.length === 0) {
    return <p className="mt-6 text-lg text-gray">Committee announcements coming soon.</p>;
  }
  return (
    <>
      {filled.map((group) => (
        <section key={group} aria-labelledby={`committee-${group}`} className="mt-10 first:mt-0">
          <h2 id={`committee-${group}`} className="font-heading text-2xl font-semibold text-navy">
            {COMMITTEE_HEADINGS[group]}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups[group].map((m) => (
              <li key={m.id} className="flex gap-4 rounded-xl border bg-white p-4">
                {m.photoPath ? (
                  // eslint-disable-next-line @next/next/no-img-element -- uploads are served by our own route
                  <img
                    src={m.photoPath}
                    alt={m.photoAlt ?? ""}
                    width={80}
                    height={80}
                    loading="lazy"
                    className="size-20 shrink-0 rounded-full object-cover"
                  />
                ) : isPlaceholder(m.name) ? (
                  <span
                    aria-hidden="true"
                    data-testid="photo-placeholder"
                    className="flex size-20 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-sky bg-paper text-navy-700"
                  >
                    <UserRound className="size-10" strokeWidth={1.5} />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-20 shrink-0 items-center justify-center rounded-full bg-navy font-heading text-xl font-semibold text-white"
                  >
                    {initials(m.name)}
                  </span>
                )}
                <div className="min-w-0 break-words">
                  <h3 className="font-heading text-lg font-semibold text-navy">{m.name}</h3>
                  <p className="text-sm text-ink">{m.title}</p>
                  <p className="text-sm text-gray">{m.affiliation}</p>
                  {m.country ? <p className="text-sm text-gray">{m.country}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
