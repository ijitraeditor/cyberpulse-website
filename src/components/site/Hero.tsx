import Link from "next/link";
import type { Settings } from "@/db/schema";
import { formatDateRange } from "@/lib/time";
import { Countdown } from "./Countdown";
import { PulseLine } from "./PulseLine";

export function Hero({ settings }: { settings: Settings }) {
  const range = formatDateRange(settings.conferenceStartsAt, settings.conferenceEndsAt);
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-[radial-gradient(1200px_500px_at_80%_-10%,rgba(28,138,194,0.35),transparent_60%),linear-gradient(180deg,#001A3A,#002856)] px-4 pb-44 pt-28 text-slate-200 sm:px-6 sm:pt-36 lg:pb-48"
    >
      <div className="relative z-[2] mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-sky">
            {`// ${range} · Messiah University · Mechanicsburg, PA · Hybrid`}
          </p>
          <h1
            id="hero-title"
            className="my-4 font-heading text-4xl font-bold leading-[1.02] tracking-tight text-white sm:text-6xl"
          >
            Intelligent{" "}
            <em className="bg-gradient-to-r from-sky to-white bg-clip-text not-italic text-transparent">
              defense
            </em>{" "}
            for connected systems.
          </h1>
          <p className="text-lg text-slate-200">
            International Conference on Cybersecurity, AI, and Cyber-Physical Systems
          </p>
          <p className="mt-2 font-mono text-sm text-[#B4C6DA]">
            Where Intelligent Defense Meets Connected Systems
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/submission"
              className="inline-flex min-h-11 items-center rounded-[10px] bg-gold px-6 font-semibold text-navy-deep shadow-[0_0_24px_rgba(229,174,58,0.3)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Submit Paper
            </Link>
            <Link
              href="/registration"
              className="inline-flex min-h-11 items-center rounded-[10px] border border-white/60 px-6 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Register Now <span aria-hidden="true">&nbsp;→</span>
            </Link>
          </div>
          {settings.conferenceStartsAt && (
            <Countdown
              startsAt={settings.conferenceStartsAt}
              endsAt={settings.conferenceEndsAt}
            />
          )}
        </div>
      </div>
      <PulseLine />
    </section>
  );
}
