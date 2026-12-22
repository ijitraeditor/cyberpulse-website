import { CONFERENCE_NAME, TAGLINE } from "@/lib/brand";
import { p, ul } from "./styles";
import { H2 } from "./Heading";

/** Section headings, in page order, for the On this page menu. */
export const ABOUT_TOC = [
  "Mission",
  "Scope",
  "Inaugural vision",
  "Organizer",
  "Venue and format",
];

export function AboutContent() {
  return (
    <>
      {/* ORGANIZER: review */}
      <p className={`${p} text-lg`}>
        CyberPulse 2027 is the inaugural {CONFERENCE_NAME}. {TAGLINE}.
      </p>

      <H2>Mission</H2>
      {/* ORGANIZER: review */}
      <p className={p}>
        To bring researchers and practitioners together to share work that makes intelligent,
        connected systems secure and trustworthy.
      </p>

      <H2>Scope</H2>
      {/* ORGANIZER: review */}
      <ul className={ul}>
        <li>Applied &amp; Trustworthy AI</li>
        <li>Cloud &amp; Network Security</li>
        <li>Cyber-Physical Systems &amp; IoT</li>
        <li>Industry &amp; Practice</li>
      </ul>
      <p className={p}>
        The audience includes university faculty, PhD researchers, IEEE members, and industry
        security, cloud and AI professionals worldwide.
      </p>

      <H2>Inaugural vision</H2>
      {/* ORGANIZER: review */}
      <p className={p}>
        In its first year, CyberPulse aims to start a lasting international forum where academic
        research and industry experience inform each other.
      </p>

      <H2>Organizer</H2>
      {/* ORGANIZER: review */}
      <p className={p}>CyberPulse 2027 is organized by Futuregen Research Foundation (India).</p>

      <H2>Venue and format</H2>
      {/* ORGANIZER: review */}
      <p className={p}>
        The conference takes place in July 2027 at the venue, Messiah University in Mechanicsburg,
        Pennsylvania. It is hybrid: authors and attendees can take part in person or remotely.
      </p>
    </>
  );
}
