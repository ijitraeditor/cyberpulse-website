import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { SUBMISSION_TOC, SubmissionContent } from "@/content/submission";
import { getSitePhotos } from "@/db/queries/photos";
import { getSettings } from "@/db/queries/settings";
import { tocItems } from "@/lib/toc";

export const metadata: Metadata = {
  title: "Submission · CyberPulse 2027",
  description: "How to prepare, anonymize and submit your paper to CyberPulse 2027.",
};

export default async function SubmissionPage() {
  const [{ submissionUrl }, photos] = await Promise.all([getSettings(), getSitePhotos()]);
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="Paper submission"
      intro="How to prepare your paper with the IEEE template and submit it."
      crumb="submission"
      photo={photos.submission}
      toc={tocItems(SUBMISSION_TOC)}
    >
      <SubmissionContent submissionUrl={submissionUrl} />
    </PageShell>
  );
}
