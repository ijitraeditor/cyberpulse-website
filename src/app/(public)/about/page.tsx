import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { AboutContent } from "@/content/about";

export const metadata: Metadata = {
  title: "About · CyberPulse 2027",
  description: "Mission, scope and organizer of CyberPulse 2027, a hybrid conference on cybersecurity, AI, cloud and cyber-physical systems.",
};

export default function AboutPage() {
  return (
    <PageShell title="About CyberPulse 2027">
      <AboutContent />
    </PageShell>
  );
}
