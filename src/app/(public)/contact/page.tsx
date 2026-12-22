import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { getSitePhotos } from "@/db/queries/photos";
import { ContactForm } from "@/components/site/ContactForm";
import { LogoStrip } from "@/components/site/LogoStrip";
import { SponsorTiers } from "@/components/site/SponsorTiers";
import { getSettings } from "@/db/queries/settings";
import { listSponsors, listSponsorTiers } from "@/db/queries/sponsors";

export const metadata: Metadata = {
  title: "Contact · CyberPulse 2027",
  description: "Contact the CyberPulse 2027 organizing team and see sponsorship tiers.",
};

const headingClass = "font-heading text-2xl font-semibold text-navy";

async function OrganizingEmail() {
  const { contactEmail } = await getSettings();
  if (!contactEmail) return null;
  return (
    <p className="mt-3 text-ink">
      Email the organizing team at{" "}
      <a href={`mailto:${contactEmail}`} className="font-semibold text-navy underline underline-offset-4">
        {contactEmail}
      </a>
    </p>
  );
}

async function Tiers() {
  return <SponsorTiers tiers={await listSponsorTiers()} />;
}

async function CurrentSponsors() {
  const sponsors = await listSponsors();
  if (sponsors.length === 0) return null;
  return (
    <section aria-labelledby="current-sponsors" className="mt-12">
      <h2 id="current-sponsors" className={`${headingClass} mb-4`}>
        Our sponsors
      </h2>
      <LogoStrip sponsors={sponsors} />
    </section>
  );
}

export default async function ContactPage() {
  const photos = await getSitePhotos();
  return (
    // ORGANIZER: review the intro sentence.
    <PageShell
      title="Contact"
      intro="Questions about papers, attending or sponsorship? Write to the organizing team."
      crumb="contact"
      photo={photos.contact}
      wide
    >
      <Suspense fallback={null}>
        <OrganizingEmail />
      </Suspense>
      <section aria-labelledby="send-message" className="mt-8 max-w-xl">
        <h2 id="send-message" className={`${headingClass} mb-4`}>
          Send us a message
        </h2>
        <ContactForm />
      </section>
      <section aria-labelledby="sponsorship" className="mt-12">
        <h2 id="sponsorship" className={`${headingClass} mb-4`}>
          Sponsorship
        </h2>
        <Suspense fallback={null}>
          <Tiers />
        </Suspense>
      </section>
      <Suspense fallback={null}>
        <CurrentSponsors />
      </Suspense>
    </PageShell>
  );
}
