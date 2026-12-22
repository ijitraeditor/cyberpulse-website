import type { ImportantDate } from "@/db/schema";

/**
 * The paper submission deadline, found by its label ("Paper submission", "Paper submission (extended)").
 * When an extension is added beside the original, the latest date is the one in force.
 */
export function findPaperDeadline(dates: ImportantDate[]): ImportantDate | undefined {
  return dates
    .filter((d) => d.label.startsWith("Paper submission"))
    .reduce<ImportantDate | undefined>((latest, d) => (!latest || d.date > latest.date ? d : latest), undefined);
}
