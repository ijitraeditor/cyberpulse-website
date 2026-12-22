import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { VenueContent } from "@/content/venue";
import { listDates } from "@/db/queries/dates";

export const metadata: Metadata = {
  title: "Venue · CyberPulse 2027",
  description: "Venue and travel for CyberPulse 2027: Messiah University in Mechanicsburg, PA, airports, rail and visa letters.",
};

async function Venue() {
  return <VenueContent dates={await listDates()} />;
}

export default function VenuePage() {
  return (
    <PageShell title="Venue and travel">
      <Suspense fallback={<VenueContent />}>
        <Venue />
      </Suspense>
    </PageShell>
  );
}
