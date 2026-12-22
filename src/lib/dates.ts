import type { ImportantDate } from "@/db/schema";

/** The paper submission deadline, found by its label ("Paper submission", "Paper submission (extended)"). */
export function findPaperDeadline(dates: ImportantDate[]): ImportantDate | undefined {
  return dates.find((d) => d.label.startsWith("Paper submission"));
}
