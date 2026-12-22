import Link from "next/link";
import { IEEE_TEMPLATES_URL } from "./cfp";
import { button, h2, link, p, ul } from "./styles";

export function SubmissionContent({ submissionUrl }: { submissionUrl: string | null }) {
  return (
    <>
      <h2 id="submission-steps" className={h2}>
        Submission steps
      </h2>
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

      <h2 className={h2}>Anonymizing industry case studies</h2>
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

      <h2 className={h2}>Template downloads</h2>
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

      <h2 className={h2}>Submit your paper</h2>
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
