import Link from "next/link";
import { link, p, ul } from "./styles";
import { H2 } from "./Heading";

/** Section headings, in page order, for the On this page menu. */
export const TERMS_TOC = [
  "Using this website",
  "Accuracy and changes",
  "Paper submissions",
  "Registration and refunds",
  "Intellectual property",
  "Links to other websites",
  "Limitation of liability",
  "Privacy",
  "Governing law",
  "Changes to these terms",
];

/*
 * ORGANIZER: review — drafted by the site builder, not by a lawyer.
 * Registration, payment, cancellation and refund terms are added before
 * registration opens (Launch 2).
 */
export const TERMS_UPDATED = "December 22, 2026";

export function TermsContent() {
  return (
    <>
      <p className={`${p} text-sm text-gray`}>Last updated: {TERMS_UPDATED}</p>
      <p className={p}>
        These terms apply to your use of the CyberPulse 2027 website, which is run by Futuregen
        Research Foundation (India), the conference organizer. By using the website you accept
        these terms.
      </p>

      <H2>Using this website</H2>
      <ul className={ul}>
        <li>Use the website lawfully and only for purposes related to the conference.</li>
        <li>
          Do not try to break, overload or gain unauthorized access to the website, its admin area
          or its data, and do not send spam or automated submissions through its forms.
        </li>
        <li>Information you send us must be accurate and must not infringe anyone&apos;s rights.</li>
      </ul>

      <H2>Accuracy and changes</H2>
      <p className={p}>
        We work to keep dates, the program and other details correct, but they may change. Speakers,
        sessions and deadlines may be updated, and the conference format may be adjusted if
        circumstances require. The website is the authoritative source for the latest information.
        Messiah University is the conference venue; it is not the organizer and is not responsible
        for the conference or this website.
      </p>

      <H2>Paper submissions</H2>
      <p className={p}>
        Papers are submitted through the external submission system linked on the Submission page,
        which has its own terms. Review, acceptance and publication follow the rules stated in the
        Call for Papers. IEEE technical co-sponsorship has been requested and is not yet confirmed.
      </p>

      <H2>Registration and refunds</H2>
      <p className={p}>
        {/* ORGANIZER: review — supply the refund and cancellation policy before Launch 2. */}
        Registration is not open yet. The fees, payment, cancellation, substitution and refund terms
        will be published here before registration opens and will apply to every registration.
      </p>

      <H2>Intellectual property</H2>
      <p className={p}>
        The website&apos;s text, design and the CyberPulse name and logo belong to Futuregen
        Research Foundation. Sponsor logos and speaker photos belong to their owners and are shown
        with permission. You may share links to the website and quote short passages with credit.
      </p>

      <H2>Links to other websites</H2>
      <p className={p}>
        The website links to other services, such as the paper submission system, IEEE templates,
        maps and PayPal. We are not responsible for their content or their privacy practices.
      </p>

      <H2>Limitation of liability</H2>
      <p className={p}>
        The website is provided &ldquo;as is&rdquo;. To the extent the law allows, Futuregen
        Research Foundation is not liable for indirect or consequential loss arising from using the
        website, from relying on its content, or from it being unavailable. Nothing in these terms
        limits liability that cannot be limited by law.
      </p>

      <H2>Privacy</H2>
      <p className={p}>
        How we handle personal information is explained in our{" "}
        <Link href="/privacy" className={link}>
          privacy policy
        </Link>
        .
      </p>

      <H2>Governing law</H2>
      <p className={p}>
        {/* ORGANIZER: review — confirm governing law and courts with your adviser. */}
        These terms are governed by the laws of India. Before going to court, we will first try to
        resolve any dispute informally with you.
      </p>

      <H2>Changes to these terms</H2>
      <p className={p}>
        We may update these terms, for example when registration opens. The date at the top shows the
        latest version. Questions? Use the{" "}
        <Link href="/contact" className={link}>
          contact form
        </Link>
        .
      </p>
    </>
  );
}
