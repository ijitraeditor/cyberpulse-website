import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { TermsContent, TERMS_TOC } from "@/content/terms";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "Terms · CyberPulse 2027",
  description: "Terms of use for the CyberPulse 2027 conference website.",
};

export default function TermsPage() {
  return (
    <PageShell title="Terms of use" intro="The rules for using the CyberPulse 2027 website." crumb="terms" toc={tocItems(TERMS_TOC)}>
      <TermsContent />
    </PageShell>
  );
}
