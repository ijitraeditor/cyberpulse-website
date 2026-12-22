import { UserRound } from "lucide-react";
import {
  COMMITTEE_GROUPS,
  COMMITTEE_HEADINGS,
  initials,
  isPlaceholder,
  type CommitteeGroups,
} from "@/lib/committee";

/** Small groups (the chairs) share a row; a group of four or more takes the full width. */
function layout(count: number): { section: string; list: string } {
  if (count === 1) return { section: "col-span-1", list: "grid-cols-1" };
  if (count === 2) return { section: "col-span-2", list: "grid-cols-2" };
  if (count === 3) return { section: "col-span-full sm:col-span-3", list: "grid-cols-2 sm:grid-cols-3" };
  return { section: "col-span-full", list: "grid-cols-2 sm:grid-cols-4 lg:grid-cols-5" };
}

export function CommitteeGrid({ groups }: { groups: CommitteeGroups }) {
  const filled = COMMITTEE_GROUPS.filter((g) => groups[g].length > 0);
  if (filled.length === 0) {
    return <p className="mt-6 text-lg text-gray">Committee announcements coming soon.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 lg:grid-cols-5">
      {filled.map((group) => (
        <section key={group} aria-labelledby={`committee-${group}`} className={layout(groups[group].length).section}>
          <h2 id={`committee-${group}`} className="font-heading text-xl font-semibold text-navy sm:text-2xl">
            {COMMITTEE_HEADINGS[group]}
          </h2>
          <ul className={`mt-4 grid gap-4 ${layout(groups[group].length).list}`}>
            {groups[group].map((m) => (
              <li key={m.id} className="flex flex-col overflow-hidden rounded-xl border bg-white p-3 shadow-[0_18px_36px_-30px_rgba(0,26,58,0.45)]">
                {m.photoPath ? (
                  // eslint-disable-next-line @next/next/no-img-element -- uploads are served by our own route
                  <img
                    src={m.photoPath}
                    alt={m.photoAlt ?? ""}
                    width={400}
                    height={500}
                    loading="lazy"
                    // Portrait photos: crop from near the top so the face, not the shirt, fills the frame.
                    className="aspect-[4/5] w-full rounded-lg bg-paper object-cover object-[50%_20%]"
                  />
                ) : isPlaceholder(m.name) ? (
                  <span
                    aria-hidden="true"
                    data-testid="photo-placeholder"
                    className="flex aspect-[4/5] w-full items-center justify-center rounded-lg border-2 border-dashed border-sky bg-paper text-navy-700"
                  >
                    <UserRound className="size-12" strokeWidth={1.25} />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex aspect-[4/5] w-full items-center justify-center rounded-lg bg-navy font-heading text-3xl font-semibold text-white"
                  >
                    {initials(m.name)}
                  </span>
                )}
                <div className="min-w-0 break-words px-1 pb-1 pt-3">
                  <h3 className="font-heading text-base font-semibold text-navy">{m.name}</h3>
                  <p className="text-sm text-ink">{m.title}</p>
                  <p className="text-sm text-gray">{m.affiliation}</p>
                  {m.country ? <p className="text-sm text-gray">{m.country}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
