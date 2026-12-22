import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { SubmissionContent } from "@/content/submission";
import { getSettings } from "@/db/queries/settings";

export const metadata: Metadata = {
  title: "Submission · CyberPulse 2027",
  description: "How to prepare, anonymize and submit your paper to CyberPulse 2027.",
};

async function Submission() {
  const { submissionUrl } = await getSettings();
  return <SubmissionContent submissionUrl={submissionUrl} />;
}

export default function SubmissionPage() {
  return (
    <PageShell title="Paper submission">
      <Suspense fallback={null}>
        <Submission />
      </Suspense>
    </PageShell>
  );
}
