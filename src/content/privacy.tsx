import Link from "next/link";
import { h2, link, p, ul } from "./styles";

/*
 * ORGANIZER: review — drafted by the site builder, not by a lawyer.
 * Have it checked before launch, and update it before registration and
 * payments open (Launch 2), when PayPal, registration and visa data arrive.
 */
export const PRIVACY_UPDATED = "December 22, 2026";

export function PrivacyContent() {
  return (
    <>
      <p className={`${p} text-sm text-gray`}>Last updated: {PRIVACY_UPDATED}</p>
      <p className={p}>
        This policy explains what personal information the CyberPulse 2027 website collects, why,
        and what you can ask us to do with it. We collect as little as we can.
      </p>

      <h2 className={h2}>Who we are</h2>
      <p className={p}>
        CyberPulse 2027 is organized by Futuregen Research Foundation (India), which is responsible
        for the personal information described here. Messiah University (Mechanicsburg, PA) is the
        conference venue only and does not receive information you submit through this website.
      </p>

      <h2 className={h2}>What we collect</h2>
      <ul className={ul}>
        <li>
          <strong>Contact form:</strong> your name, email address, subject and message. We use them
          only to answer you and to handle your enquiry (for example, about sponsorship or the
          program).
        </li>
        <li>
          <strong>Technical data:</strong> to protect the forms from abuse, the server briefly uses
          your IP address to limit repeated submissions. It is held in memory for a few minutes and
          is not stored with your message. Our hosting provider may keep standard server logs for
          security.
        </li>
        <li>
          <strong>Organizer accounts:</strong> for the committee members who edit this website, we
          store a name, email address, role and a securely hashed password.
        </li>
        <li>
          <strong>Committee and speaker listings:</strong> names, affiliations and photos are
          published with the permission of the people shown.
        </li>
      </ul>
      <p className={p}>
        We do not sell personal information, and we do not use it for advertising.
      </p>

      <h2 className={h2}>Registration and payments</h2>
      <p className={p}>
        Registration is not open yet. Before it opens, this policy will be updated to explain what
        registration collects, how payments are handled by PayPal (we never see or store your card
        details), and how visa-letter information is protected and deleted after the conference.
      </p>

      <h2 className={h2}>Who we share it with</h2>
      <p className={p}>
        Only the service providers needed to run the website: our web host (Hostinger), which stores
        the website and its database, and our email provider, which delivers contact-form messages
        to the organizers. They process the data on our behalf. We may also disclose information if
        the law requires it.
      </p>

      <h2 className={h2}>Cookies</h2>
      <p className={p}>
        Visitors to the public website receive no analytics, advertising or tracking cookies. The
        only cookie is a strictly necessary sign-in cookie used by organizers in the admin area,
        which expires after 8 hours.
      </p>

      <h2 className={h2}>How long we keep it</h2>
      <p className={p}>
        {/* ORGANIZER: review — confirm you can keep to these periods. */}
        Contact-form messages are kept only as long as needed to deal with your enquiry, and are
        deleted no later than 12 months after the conference ends. Organizer accounts are deleted
        when the person no longer helps run the website.
      </p>

      <h2 className={h2}>How we protect it</h2>
      <p className={p}>
        The website uses HTTPS. Admin access is limited to named organizers with individual
        accounts, passwords are stored only as secure hashes, and sign-in attempts are rate-limited.
      </p>

      <h2 className={h2}>Your rights</h2>
      <p className={p}>
        Depending on where you live (for example, under India&apos;s Digital Personal Data
        Protection Act, the EU or UK GDPR, or US state privacy laws), you may have the right to:
      </p>
      <ul className={ul}>
        <li>ask what personal information we hold about you and get a copy;</li>
        <li>ask us to correct or delete it;</li>
        <li>withdraw consent you gave earlier;</li>
        <li>complain to your local data protection authority.</li>
      </ul>
      <p className={p}>We will reply within 30 days. We will not charge you for a reasonable request.</p>

      <h2 className={h2}>Children</h2>
      <p className={p}>
        This website is meant for researchers and professionals. We do not knowingly collect
        information from children under 16.
      </p>

      <h2 className={h2}>Changes to this policy</h2>
      <p className={p}>
        We will update this page when the website changes, for example when registration opens. The
        date at the top shows the latest version.
      </p>

      <h2 className={h2}>Contact</h2>
      <p className={p}>
        For any privacy question or request, write to us through the{" "}
        <Link href="/contact" className={link}>
          contact form
        </Link>{" "}
        and put &ldquo;Privacy&rdquo; in the subject.
      </p>
    </>
  );
}
