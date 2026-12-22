import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { VENUE_TOC, VenueContent, visaDeadline } from "@/content/venue";
import { listDates } from "@/db/queries/dates";
import { getSitePhotos } from "@/db/queries/photos";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "Venue · CyberPulse 2027",
  description: "Venue and travel for CyberPulse 2027: Messiah University in Mechanicsburg, PA, airports, rail and visa letters.",
};

export default async function VenuePage() {
  const [dates, photos] = await Promise.all([listDates(), getSitePhotos()]);
  const visa = visaDeadline(dates);
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="Venue and travel"
      intro="CyberPulse 2027 takes place at Messiah University near Harrisburg, Pennsylvania, with a remote option."
      crumb="venue"
      photo={photos.venue}
      chips={["Hybrid", ...(visa ? [`Visa letters by ${visa}`] : [])]}
      toc={tocItems(VENUE_TOC)}
    >
      <VenueContent dates={dates} />
    </PageShell>
  );
}
