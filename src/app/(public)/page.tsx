import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CfpBand } from "@/components/site/CfpBand";
import { Hero } from "@/components/site/Hero";
import { HomeTimeline } from "@/components/site/HomeTimeline";
import { LogoStrip } from "@/components/site/LogoStrip";
import { Pillars } from "@/components/site/Pillars";
import { link } from "@/content/styles";
import { listDates } from "@/db/queries/dates";
import { getSitePhotos } from "@/db/queries/photos";
import { getSettings } from "@/db/queries/settings";
import { findPaperDeadline } from "@/lib/dates";
import { listSponsors } from "@/db/queries/sponsors";

export const metadata: Metadata = {
  title: "Home · CyberPulse 2027",
  description:
    "CyberPulse 2027: a hybrid international conference on cybersecurity, AI, cloud and cyber-physical systems, July 2027.",
};

async function HomeHero() {
  const [settings, photos, dates] = await Promise.all([getSettings(), getSitePhotos(), listDates()]);
  return <Hero settings={settings} photo={photos.home_hero} deadline={findPaperDeadline(dates)} />;
}

async function HomeCfpBand() {
  return <CfpBand dates={await listDates()} />;
}

async function HomeSponsors() {
  return (
    <section aria-labelledby="home-sponsors" className="mx-auto w-full max-w-6xl px-4 py-12">
      <h2 id="home-sponsors" className="mb-6 text-center font-heading text-2xl font-semibold text-navy">
        Sponsors and partners
      </h2>
      <LogoStrip sponsors={await listSponsors()} indexingPlaceholders />
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Suspense fallback={null}>
        <HomeHero />
      </Suspense>
      <Pillars />
      <Suspense fallback={null}>
        <HomeCfpBand />
      </Suspense>
      <Suspense fallback={null}>
        <HomeSponsors />
      </Suspense>
      <Suspense fallback={null}>
        <HomeTimeline />
      </Suspense>
      <section aria-labelledby="home-keynotes" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="home-keynotes" className="font-heading text-3xl font-bold text-navy">
          Keynotes
        </h2>
        <p className="mt-3 text-lg text-ink">Keynote speakers announced April 2027.</p>
        <p className="mt-2">
          <Link href="/keynotes" className={link}>
            About the keynotes
          </Link>
        </p>
      </section>
    </>
  );
}
