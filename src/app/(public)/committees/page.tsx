import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { CommitteeGrid } from "@/components/site/CommitteeGrid";
import { listCommitteeByGroup } from "@/db/queries/committee";
import { getSitePhotos } from "@/db/queries/photos";

export const metadata: Metadata = {
  title: "Committees · CyberPulse 2027",
  description: "The general, publication and TPC chairs and the program committee of CyberPulse 2027.",
};

export default async function CommitteesPage() {
  const [groups, photos] = await Promise.all([listCommitteeByGroup(), getSitePhotos()]);
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="Committees"
      intro="The people organizing and reviewing CyberPulse 2027."
      crumb="committees"
      photo={photos.committees}
      wide
    >
      <CommitteeGrid groups={groups} />
    </PageShell>
  );
}
