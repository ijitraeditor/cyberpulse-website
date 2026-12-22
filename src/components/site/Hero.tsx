import Image from "next/image";
import Link from "next/link";
import type { ResolvedPhoto } from "@/db/queries/photos";
import type { ImportantDate, Settings } from "@/db/schema";
import { CONFERENCE_NAME, TAGLINE } from "@/lib/brand";
import { formatCalendarDate, formatDateRange } from "@/lib/time";
import { Countdown } from "./Countdown";
import { PulseLine } from "./PulseLine";

const chip =
  "mt-1.5 inline-block rounded border border-gold px-2 py-px font-mono text-[10px] uppercase tracking-[0.14em] text-gold";

export function Hero({
  settings,
  photo,
  deadline,
}: {
  settings: Settings;
  photo: ResolvedPhoto;
  deadline: ImportantDate | undefined;
}) {
  const facts: { label: string; value: string; chip?: string }[] = [
    { label: "Venue", value: settings.locationLine },
    {
      label: "Dates",
      value: formatDateRange(settings.conferenceStartsAt, settings.conferenceEndsAt),
      chip: settings.conferenceStartsAt ? undefined : "Exact dates TBA",
    },
    {
      label: "Paper submission",
      value: deadline ? formatCalendarDate(deadline.date) : "To be announced",
      chip: deadline ? "CFP open" : undefined,
    },
    { label: "Format", value: "In person + remote" },
  ];

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-navy-deep px-4 pb-16 pt-20 text-white sm:px-6 sm:pt-24"
    >
      {/* Decorative: the text carries the meaning, so the photo has empty alt. */}
      <Image src={photo.src} alt="" fill priority sizes="100vw" className="-z-30 object-cover" />
      <div
        data-hero-tint
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,rgba(0,26,58,0.84)_0%,rgba(0,40,86,0.76)_45%,rgba(0,26,58,0.97)_100%)]"
      />
      <div aria-hidden="true" className="bg-dot-grid absolute inset-0 -z-10" />

      <div className="relative z-[2] mx-auto max-w-5xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-sky sm:text-xs">
          International Conference · Inaugural Edition · Hybrid
        </p>
        <h1
          id="hero-title"
          className="mt-5 font-heading text-5xl font-bold leading-none tracking-tight sm:text-7xl lg:text-8xl"
        >
          CyberPulse <span className="text-sky">2027</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-white/85 sm:text-xl">
          {CONFERENCE_NAME}. <strong className="font-semibold text-white">{TAGLINE}.</strong>
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/submission"
            className="inline-flex min-h-11 items-center rounded-[10px] bg-gold px-6 font-semibold text-navy-deep shadow-[0_0_24px_rgba(229,174,58,0.3)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Submit a paper
          </Link>
          <Link
            href="/registration"
            className="inline-flex min-h-11 items-center rounded-[10px] border border-white/50 px-6 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Registration opens April 2027
          </Link>
        </div>
        <PulseLine />
        <dl className="mx-auto mt-6 grid max-w-4xl grid-cols-2 border-t border-white/20 text-left sm:text-center lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="border-b border-white/10 px-3 py-4 lg:border-b-0 lg:border-r lg:last:border-r-0">
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-sky">{f.label}</dt>
              <dd className="mt-1.5 text-[15px] font-medium">
                {f.value}
                {f.chip && (
                  <>
                    <br />
                    <span className={chip}>{f.chip}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
        {settings.conferenceStartsAt && (
          <div className="flex justify-center">
            <Countdown startsAt={settings.conferenceStartsAt} endsAt={settings.conferenceEndsAt} />
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1.5 bg-[linear-gradient(90deg,var(--color-purple),var(--color-blue),var(--color-sky),var(--color-teal))]"
      />
    </section>
  );
}
