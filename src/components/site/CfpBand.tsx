import Link from "next/link";
import type { ImportantDate } from "@/db/schema";
import { findPaperDeadline } from "@/lib/dates";
import { formatCalendarDate } from "@/lib/time";

export function CfpBand({ dates }: { dates: ImportantDate[] }) {
  const deadline = findPaperDeadline(dates);
  return (
    <section aria-labelledby="cfp-band-title" className="bg-navy px-4 py-12 text-white sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
        <div>
          <h2 id="cfp-band-title" className="font-heading text-3xl font-bold">
            Call for Papers is open
          </h2>
          <p className="mt-2 font-mono text-sm text-[#CADFED]">
            {deadline ? (
              <>
                Submission deadline:{" "}
                <time dateTime={deadline.date} className="font-bold text-white">
                  {formatCalendarDate(deadline.date)}
                </time>
              </>
            ) : (
              "Submission deadline to be announced"
            )}
          </p>
        </div>
        <Link
          href="/call-for-papers"
          className="inline-flex min-h-11 items-center rounded-full bg-gold px-6 font-bold text-navy-deep hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Read the Call for Papers
        </Link>
      </div>
    </section>
  );
}
