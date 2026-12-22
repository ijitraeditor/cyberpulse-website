import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PrivacyContent, PRIVACY_TOC } from "@/content/privacy";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "Privacy · CyberPulse 2027",
  description: "How CyberPulse 2027 and its organizer handle personal information.",
};

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy policy" intro="What personal information this website collects, why, and your rights." crumb="privacy" toc={tocItems(PRIVACY_TOC)}>
      <PrivacyContent />
    </PageShell>
  );
}
