import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { TermsContent } from "@/content/terms";

export const metadata: Metadata = {
  title: "Terms · CyberPulse 2027",
  description: "Terms of use for the CyberPulse 2027 conference website.",
};

export default function TermsPage() {
  return (
    <PageShell title="Terms of use">
      <TermsContent />
    </PageShell>
  );
}
