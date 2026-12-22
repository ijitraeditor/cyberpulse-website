import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { ABOUT_TOC, AboutContent } from "@/content/about";
import { getSitePhotos } from "@/db/queries/photos";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "About · CyberPulse 2027",
  description: "Mission, scope and organizer of CyberPulse 2027, a hybrid conference on cybersecurity, AI, cloud and cyber-physical systems.",
};

export default async function AboutPage() {
  const photos = await getSitePhotos();
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="About CyberPulse 2027"
      intro="An inaugural, hybrid conference on securing intelligent, connected systems."
      crumb="about"
      photo={photos.about}
      toc={tocItems(ABOUT_TOC)}
    >
      <AboutContent />
    </PageShell>
  );
}
