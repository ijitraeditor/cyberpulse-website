import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { VenueContent } from "@/content/venue";

export const metadata: Metadata = {
  title: "Venue · CyberPulse 2027",
  description: "Venue and travel for CyberPulse 2027: Messiah University in Mechanicsburg, PA, airports, rail and visa letters.",
};

export default function VenuePage() {
  return (
    <PageShell title="Venue and travel">
      <VenueContent />
    </PageShell>
  );
}
