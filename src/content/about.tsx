import { h2, p, ul } from "./styles";

export function AboutContent() {
  return (
    <>
      {/* ORGANIZER: review */}
      <p className={`${p} text-lg`}>
        CyberPulse 2027 is the inaugural International Conference on Cybersecurity, AI, and
        Cyber-Physical Systems. Where Intelligent Defense Meets Connected Systems.
      </p>

      <h2 className={h2}>Mission</h2>
      {/* ORGANIZER: review */}
      <p className={p}>
        To bring researchers and practitioners together to share work that makes intelligent,
        connected systems secure and trustworthy.
      </p>

      <h2 className={h2}>Scope</h2>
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

      <h2 className={h2}>Inaugural vision</h2>
      {/* ORGANIZER: review */}
      <p className={p}>
        In its first year, CyberPulse aims to start a lasting international forum where academic
        research and industry experience inform each other.
      </p>

      <h2 className={h2}>Organizer</h2>
      {/* ORGANIZER: review */}
      <p className={p}>CyberPulse 2027 is organized by Futuregen Research Foundation (India).</p>

      <h2 className={h2}>Venue and format</h2>
      {/* ORGANIZER: review */}
      <p className={p}>
        The conference takes place in July 2027 at the venue, Messiah University in Mechanicsburg,
        Pennsylvania. It is hybrid: authors and attendees can take part in person or remotely.
      </p>
    </>
  );
}
