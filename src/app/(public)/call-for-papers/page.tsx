import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { CFP_TOC, CfpContent } from "@/content/cfp";
import { listDates } from "@/db/queries/dates";
import { getSitePhotos } from "@/db/queries/photos";
import { getSettings } from "@/db/queries/settings";
import { findPaperDeadline } from "@/lib/dates";
import { formatCalendarDate } from "@/lib/time";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "Call for Papers · CyberPulse 2027",
  description: "Tracks, topics, paper format and key dates for submitting a paper to CyberPulse 2027.",
};

export default async function CallForPapersPage() {
  const [{ ieeeStatusText }, dates, photos] = await Promise.all([getSettings(), listDates(), getSitePhotos()]);
  const deadline = findPaperDeadline(dates);
  const chips = [
    ...(deadline ? [`deadline · ${formatCalendarDate(deadline.date)}`] : []),
    "IEEE template",
    "4 tracks",
  ];
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="Call for Papers"
      intro="Share your research in cybersecurity, AI, cloud and cyber-physical systems, in person in Pennsylvania or remotely."
      crumb="call-for-papers"
      photo={photos.cfp}
      chips={chips}
      toc={tocItems(CFP_TOC)}
    >
      <CfpContent ieeeStatusText={ieeeStatusText} dates={dates} />
    </PageShell>
  );
}
