import Link from "next/link";
import type { ImportantDate } from "@/db/schema";
import { formatCalendarDate } from "@/lib/time";
import { button, h3, link, p, ul } from "./styles";
import { H2 } from "./Heading";

/** Section headings, in page order, for the On this page menu. */
export const CFP_TOC = [
  "Tracks",
  "Paper format",
  "Credits for industry presenters",
  "Key dates",
  "Acknowledgment",
];

export const IEEE_TEMPLATES_URL = "https://www.ieee.org/conferences/publishing/templates.html";

// ORGANIZER: review the track names' topic lists.
const TRACKS = [
  {
    name: "Applied & Trustworthy AI",
    bar: "border-t-purple",
    topics: [
      "Machine learning for threat detection and response",
      "Adversarial machine learning and model robustness",
      "Security and privacy of generative AI and large language models",
      "Explainability, fairness and AI governance",
    ],
  },
  {
    name: "Cloud & Network Security",
    bar: "border-t-blue",
    topics: [
      "Cloud, container and serverless security",
      "Zero trust architectures and identity management",
      "Intrusion detection and network traffic analysis",
      "Applied cryptography and data protection",
    ],
  },
  {
    name: "Cyber-Physical Systems & IoT",
    bar: "border-t-teal",
    topics: [
      "Industrial control system and critical infrastructure security",
      "IoT device, firmware and protocol security",
      "Connected vehicles, medical devices and smart cities",
      "Safety, resilience and anomaly detection in physical processes",
    ],
  },
  {
    name: "Industry & Practice",
    bar: "border-t-navy",
    note: "For practitioners: experience from real deployments is welcome.",
    topics: [
      "Case studies from security, cloud and AI teams",
      "Lessons learned from incidents and deployments",
      "Tooling, automation and operational practice",
    ],
  },
];

export function CfpContent({
  ieeeStatusText,
  dates,
}: {
  ieeeStatusText: string;
  dates: ImportantDate[];
}) {
  return (
    <>
      {/* ORGANIZER: review */}
      <p className={`${p} text-lg`}>
        We invite papers from researchers and practitioners for CyberPulse 2027, a hybrid conference
        in July 2027. Authors can present in person or remotely.
      </p>
      <p className={`${p} font-mono text-sm`}>{ieeeStatusText}</p>
      <p className="mt-6">
        <Link href="/submission" className={button}>
          Submit Paper
        </Link>
      </p>

      <H2>Tracks</H2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
      {TRACKS.map((track) => (
        <section key={track.name} className={`rounded-2xl border border-t-4 bg-white p-5 shadow-[0_18px_36px_-28px_rgba(0,26,58,0.45)] ${track.bar}`}>
          <h3 className={h3}>{track.name}</h3>
          {track.note && <p className="mt-1">{track.note}</p>}
          <ul className={ul}>
            {track.topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        </section>
      ))}
      </div>

      <H2>Paper format</H2>
      {/* ORGANIZER: review */}
      <p className={p}>Prepare your paper with the IEEE conference template:</p>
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
      {/* ORGANIZER: review */}
      <p className={p}>
        Papers may be up to 6 pages in the IEEE conference format.
      </p>
      <p className={p}>
        You may add up to 2 additional pages (8 pages in total), with a fee per extra page. The fee
        is announced with the registration fees.
      </p>

      <H2>Credits for industry presenters</H2>
      {/* ORGANIZER: review */}
      <p className={p}>
        Conference participation is eligible for self-reported CPE credits (e.g., ISC2).
      </p>

      <H2>Key dates</H2>
      {dates.length === 0 ? (
        <p className={p}>Key dates will be announced.</p>
      ) : (
        <ul className="mt-3 divide-y">
          {dates.map((d) => (
            <li key={d.id} className="flex flex-wrap justify-between gap-x-4 py-2">
              <span>
                {d.label}
                {d.extended && " (extended)"}
              </span>
              <time dateTime={d.date} className="font-mono text-sm text-navy">
                {formatCalendarDate(d.date)}
              </time>
            </li>
          ))}
        </ul>
      )}

      <H2>Acknowledgment</H2>
      <p className={p}>
        The Microsoft CMT service was used for managing the peer-reviewing process for this conference. This service was
        provided for free by Microsoft and they bore all expenses, including costs for Azure cloud services as well as for
        software development and support.
      </p>
    </>
  );
}
