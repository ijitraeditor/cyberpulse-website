import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { CfpBand } from "@/components/site/CfpBand";
import { ExploreGrid } from "@/components/site/ExploreGrid";
import { Hero } from "@/components/site/Hero";
import { LogoStrip } from "@/components/site/LogoStrip";
import { Pillars } from "@/components/site/Pillars";
import { Reveal } from "@/components/site/Reveal";
import { SectionTitle } from "@/components/site/SectionTitle";
import { Timeline } from "@/components/site/Timeline";
import { listDates } from "@/db/queries/dates";
import { listKeynotes } from "@/db/queries/keynotes";
import { getSitePhotos } from "@/db/queries/photos";
import { getSettings } from "@/db/queries/settings";
import { listSponsors } from "@/db/queries/sponsors";
import type { ImportantDate } from "@/db/schema";
import { findPaperDeadline } from "@/lib/dates";
import { formatDateRange, todayInNewYork } from "@/lib/time";
import { getTimelineState } from "@/lib/timeline";

export const metadata: Metadata = {
  title: "Home · CyberPulse 2027",
  description:
    "CyberPulse 2027: a hybrid international conference on cybersecurity, AI, cloud and cyber-physical systems, July 2027.",
};

async function HomeHero() {
  const [settings, photos, dates] = await Promise.all([getSettings(), getSitePhotos(), listDates()]);
  return <Hero settings={settings} photo={photos.home_hero} deadline={findPaperDeadline(dates)} />;
}

async function HomeExplore() {
  const [settings, photos, dates, speakers] = await Promise.all([
    getSettings(),
    getSitePhotos(),
    listDates(),
    listKeynotes(),
  ]);
  return (
    <ExploreGrid
      photos={photos}
      deadline={findPaperDeadline(dates)}
      locationLine={settings.locationLine}
      keynoteCount={speakers.length}
    />
  );
}

/** Reads the clock per request; io() keeps it out of the prerendered shell. */
async function DatedTimeline({ dates, conference }: { dates: ImportantDate[]; conference: string }) {
  await io();
  return <Timeline items={getTimelineState(dates, todayInNewYork())} conference={conference} />;
}

async function HomeDates() {
  const [dates, settings] = await Promise.all([listDates(), getSettings()]);
  const conference = settings.conferenceStartsAt
    ? formatDateRange(settings.conferenceStartsAt, settings.conferenceEndsAt)
    : "July 2027";
  return (
    <Suspense fallback={<Timeline items={dates} conference={conference} />}>
      <DatedTimeline dates={dates} conference={conference} />
    </Suspense>
  );
}

async function HomeCfpBand() {
  return <CfpBand dates={await listDates()} />;
}

async function HomeSponsors() {
  return <LogoStrip sponsors={await listSponsors()} indexingPlaceholders />;
}

export default function Home() {
  return (
    <>
      <Suspense fallback={null}>
        <HomeHero />
      </Suspense>
      <Reveal>
        <Pillars />
      </Reveal>
      <section aria-labelledby="explore-title" className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
        <Reveal>
          <SectionTitle index={2} id="explore-title" title="Explore CyberPulse" intro="Every topic has its own page." />
          <Suspense fallback={null}>
            <HomeExplore />
          </Suspense>
        </Reveal>
      </section>
      <Suspense fallback={null}>
        <HomeDates />
      </Suspense>
      <Suspense fallback={null}>
        <HomeCfpBand />
      </Suspense>
      <section aria-labelledby="home-sponsors" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <SectionTitle index={4} id="home-sponsors" title="Sponsors and partners" />
        <Suspense fallback={null}>
          <HomeSponsors />
        </Suspense>
        <p className="mt-6">
          <Link
            href="/contact#sponsorship"
            className="inline-flex min-h-11 items-center rounded-[10px] bg-navy px-5 text-sm font-semibold text-white hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            Become a sponsor
          </Link>
        </p>
      </section>
    </>
  );
}
