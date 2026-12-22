import { Badge } from "@/components/ui/badge";
import type { ImportantDate } from "@/db/schema";
import { formatCalendarDate } from "@/lib/time";
import type { TimelineStatus } from "@/lib/timeline";
import { SectionTitle } from "./SectionTitle";

/** `status` is omitted while today's date is not yet known (prerendered shell). */
export type TimelineEntry = ImportantDate & { status?: TimelineStatus };

const STATUS_TEXT: Record<TimelineStatus, string> = {
  past: "Completed",
  next: "Next deadline",
  upcoming: "Upcoming",
};

const DOT: Record<TimelineStatus, string> = {
  past: "border-gray bg-gray",
  next: "border-gold bg-gold",
  upcoming: "border-blue bg-white",
};

/** `conference`, when given, ends the rail with the conference itself. */
export function Timeline({ items, conference }: { items: TimelineEntry[]; conference?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="dates-title" className="bg-paper px-4 py-20 text-ink sm:px-6">
      <div className="mx-auto max-w-6xl">
        <SectionTitle index={3} id="dates-title" title="Important dates" />
        <ol className="flex flex-col md:flex-row">
          {items.map((d) => {
            const next = d.status === "next";
            const past = d.status === "past";
            return (
              <li
                key={d.id}
                aria-current={next ? "step" : undefined}
                className="relative flex-1 border-l-2 border-sky/50 pb-8 pl-6 last:pb-0 md:border-l-0 md:border-t-2 md:pb-0 md:pl-0 md:pr-4 md:pt-6"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[9px] top-0 size-4 rounded-full border-2 md:-top-[9px] md:left-0 ${DOT[d.status ?? "upcoming"]} ${
                    next ? "shadow-[0_0_0_5px_rgba(229,174,58,0.3)] motion-safe:animate-[cp-beat_1.6s_infinite]" : ""
                  }`}
                />
                <div className={next ? "rounded-lg border-2 border-gold bg-white p-3" : ""}>
                  {/* Dimmed with gray rather than opacity, which would break AA contrast. */}
                  <time
                    dateTime={d.date}
                    className={`block font-mono text-sm ${past ? "text-gray" : "text-navy"}`}
                  >
                    {formatCalendarDate(d.date)}
                  </time>
                  <p className={`mt-1 font-heading font-semibold ${past ? "text-gray" : "text-ink"}`}>{d.label}</p>
                  {d.status && (
                    <p className={next ? "mt-1 text-xs font-semibold uppercase tracking-wide text-navy" : "sr-only"}>
                      {STATUS_TEXT[d.status]}
                    </p>
                  )}
                  {d.extended && <Badge className="mt-2 bg-navy text-white">Extended</Badge>}
                </div>
              </li>
            );
          })}
          {conference && (
            <li className="relative flex-1 border-l-2 border-sky/50 pl-6 md:border-l-0 md:border-t-2 md:pl-0 md:pt-6">
              <span aria-hidden="true" className="absolute -left-[9px] top-0 size-4 rounded-full border-2 border-blue bg-blue md:-top-[9px] md:left-0" />
              <p className="font-mono text-sm text-navy">{conference}</p>
              <p className="mt-1 font-heading font-semibold text-blue">Conference</p>
            </li>
          )}
        </ol>
      </div>
    </section>
  );
}
