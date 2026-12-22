import { io } from "next/cache";
import { Suspense } from "react";
import { listDates } from "@/db/queries/dates";
import type { ImportantDate } from "@/db/schema";
import { todayInNewYork } from "@/lib/time";
import { getTimelineState } from "@/lib/timeline";
import { Timeline } from "./Timeline";

/** Reads the clock per request; io() keeps it out of the prerendered shell. */
async function DatedTimeline({ dates }: { dates: ImportantDate[] }) {
  await io();
  return <Timeline items={getTimelineState(dates, todayInNewYork())} />;
}

/** The dates are cached; only their past/next status is computed per request. */
export async function HomeTimeline() {
  const dates = await listDates();
  return (
    <Suspense fallback={<Timeline items={dates} />}>
      <DatedTimeline dates={dates} />
    </Suspense>
  );
}
