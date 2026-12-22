import type { ImportantDate } from "@/db/schema";

export type TimelineStatus = "past" | "next" | "upcoming";
export type TimelineItem = ImportantDate & { status: TimelineStatus };

/**
 * `dates` must already be in display order (as listDates returns them).
 * The first date on or after `today` is "next"; `today` is a New York YYYY-MM-DD.
 */
export function getTimelineState(dates: ImportantDate[], today: string): TimelineItem[] {
  const next = dates.findIndex((d) => d.date >= today);
  return dates.map((d, i) => ({
    ...d,
    status: d.date < today ? "past" : i === next ? "next" : "upcoming",
  }));
}
