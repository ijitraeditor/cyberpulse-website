import Link from "next/link";
import { IEEE_TEMPLATES_URL } from "./cfp";
import { button, link, p, ul } from "./styles";
import { H2 } from "./Heading";

/** Section headings, in page order, for the On this page menu. */
export const SUBMISSION_TOC = [
  "Submission steps",
  "Anonymizing industry case studies",
  "Template downloads",
  "Submit your paper",
];

export function SubmissionContent({ submissionUrl }: { submissionUrl: string | null }) {
  return (
    <>
      <H2 id="submission-steps">Submission steps</H2>
      {/* ORGANIZER: review */}
      <ol aria-labelledby="submission-steps" className="mt-3 list-decimal space-y-2 pl-5">
        <li>
          Choose a track in the{" "}
          <Link href="/call-for-papers" className={link}>
            Call for Papers
          </Link>
          .
        </li>
        <li>Write your paper using the IEEE conference template.</li>
        <li>Industry case studies: anonymize your paper as described below.</li>
        <li>Upload your paper to the submission system before the deadline.</li>
        <li>Watch your email for the acceptance notification.</li>
      </ol>

      <H2>Anonymizing industry case studies</H2>
      {/* ORGANIZER: review */}
      <p className={p}>Before you submit a case study, remove:</p>
      <ul className={ul}>
        <li>company names</li>
        <li>customer identifiers</li>
        <li>IP addresses and hostnames</li>
        <li>internal tool names</li>
      </ul>
      <p className={p}>
        Obtain employer clearance before submitting any work based on your organization&apos;s
        systems or incidents.
      </p>

      <H2>Template downloads</H2>
      {/* ORGANIZER: review */}
      <p className={p}>Templates are downloaded from IEEE&apos;s official template page:</p>
      <ul className={ul}>
        <li>
          <a href={IEEE_TEMPLATES_URL} className={link}>
            IEEE Word template (IEEE templates page)
          </a>
        </li>
        <li>
          <a href={IEEE_TEMPLATES_URL} className={link}>
            IEEE LaTeX template (IEEE templates page)
          </a>
        </li>
      </ul>

      <H2>Submit your paper</H2>
      <p className="mt-4">
        {submissionUrl ? (
          <a href={submissionUrl} className={button}>
            Go to submission system
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex min-h-11 cursor-not-allowed items-center rounded-full border bg-paper px-6 text-sm font-bold text-gray"
          >
            Submission system opens soon
          </button>
        )}
      </p>
    </>
  );
}
