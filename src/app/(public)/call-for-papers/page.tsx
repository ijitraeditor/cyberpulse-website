import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { CfpContent } from "@/content/cfp";
import { listDates } from "@/db/queries/dates";
import { getSettings } from "@/db/queries/settings";

export const metadata: Metadata = {
  title: "Call for Papers · CyberPulse 2027",
  description: "Tracks, topics, paper format and key dates for submitting a paper to CyberPulse 2027.",
};

async function Cfp() {
  const [{ ieeeStatusText }, dates] = await Promise.all([getSettings(), listDates()]);
  return <CfpContent ieeeStatusText={ieeeStatusText} dates={dates} />;
}

export default function CallForPapersPage() {
  return (
    <PageShell title="Call for Papers">
      <Suspense fallback={null}>
        <Cfp />
      </Suspense>
    </PageShell>
  );
}
