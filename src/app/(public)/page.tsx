import { Suspense } from "react";
import { Hero } from "@/components/site/Hero";
import { HomeTimeline } from "@/components/site/HomeTimeline";
import { getSettings } from "@/db/queries/settings";

async function HomeHero() {
  return <Hero settings={await getSettings()} />;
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
    </>
  );
}
