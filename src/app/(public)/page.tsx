import { Suspense } from "react";
import { Hero } from "@/components/site/Hero";
import { HomeTimeline } from "@/components/site/HomeTimeline";
import { LogoStrip } from "@/components/site/LogoStrip";
import { getSettings } from "@/db/queries/settings";
import { listSponsors } from "@/db/queries/sponsors";

async function HomeHero() {
  return <Hero settings={await getSettings()} />;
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
      <Suspense fallback={null}>
        <HomeTimeline />
      </Suspense>
      <Suspense fallback={null}>
        <HomeSponsors />
      </Suspense>
    </>
  );
}
