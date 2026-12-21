"use client";

import { useEffect, useState } from "react";
import { getCountdown } from "@/lib/countdown";
import { formatEventDate } from "@/lib/time";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Hydration-safe: the server and first client render show "--" placeholders
 * (now === null); the real clock is read only after mount, then ticks every 1s.
 */
export function Countdown({ startsAt, endsAt }: { startsAt: Date; endsAt: Date | null }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const c = now ? getCountdown(startsAt, endsAt, now) : null;

  if (c?.state === "live") {
    return <p className="mt-8 font-heading text-2xl font-bold text-white">Happening now</p>;
  }
  if (c?.state === "ended") {
    return (
      <p className="mt-8 font-heading text-xl font-bold text-white">
        Thank you for joining CyberPulse 2027
      </p>
    );
  }

  const v = c?.state === "upcoming" ? c : null;
  const units: [string, string][] = [
    ["days", v ? String(v.days) : "--"],
    ["hrs", v ? pad(v.hours) : "--"],
    ["min", v ? pad(v.minutes) : "--"],
    ["sec", v ? pad(v.seconds) : "--"],
  ];

  return (
    <div className="mt-8">
      <p className="sr-only">Conference begins {formatEventDate(startsAt)}</p>
      <div aria-live="off" aria-hidden="true" className="flex gap-2.5">
        {units.map(([label, value]) => (
          <div
            key={label}
            className="min-w-[70px] rounded-[10px] border border-navy-700 bg-navy-deep/60 px-3.5 py-2.5 text-center"
          >
            <b className="block font-mono text-2xl text-white" suppressHydrationWarning>
              {value}
            </b>
            <small className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#B4C6DA]">
              {label}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
