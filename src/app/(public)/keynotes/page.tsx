import type { Metadata } from "next";
import { ComingSoonView } from "@/components/site/ComingSoonView";
import { KeynoteGrid } from "@/components/site/KeynoteGrid";
import { PageShell } from "@/components/site/PageShell";
import { listKeynotes } from "@/db/queries/keynotes";
import { getSitePhotos } from "@/db/queries/photos";

export const metadata: Metadata = {
  title: "Keynotes · CyberPulse 2027",
  description: "Keynote speakers, talk titles and times for CyberPulse 2027, in US Eastern and India time.",
};

const intro = "Leaders in security, AI, cloud and cyber-physical systems.";

export default async function KeynotesPage() {
  const [speakers, photos] = await Promise.all([listKeynotes(), getSitePhotos()]);
  if (speakers.length === 0) {
    return <ComingSoonView title="Keynotes" opens="April 2027" intro={intro} crumb="keynotes" photo={photos.keynotes} />;
  }
  return (
    <PageShell
      title="Keynotes"
      intro={intro}
      crumb="keynotes"
      photo={photos.keynotes}
      chips={["Times in US Eastern and India (IST)"]}
      wide
    >
      <KeynoteGrid keynotes={speakers} />
    </PageShell>
  );
}
