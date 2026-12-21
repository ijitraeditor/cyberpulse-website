"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function PulseLine() {
  // Server snapshot assumes motion is allowed; CSS also disables it under reduced motion (no-JS safe).
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-x-0 bottom-8 z-[1] h-[120px] w-full opacity-90"
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="pulse-grad" x1="0" x2="1">
          <stop offset="0" stopColor="#75ADCF" stopOpacity="0" />
          <stop offset=".3" stopColor="#75ADCF" />
          <stop offset=".7" stopColor="#1C8AC2" />
          <stop offset="1" stopColor="#1C8AC2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        className={reduced ? undefined : "pulse-draw"}
        d="M0 70 L300 70 L330 70 L345 40 L360 100 L380 10 L400 110 L415 60 L430 70 L700 70 L720 55 L735 85 L750 70 L1200 70"
        fill="none"
        stroke="url(#pulse-grad)"
        strokeWidth="2.2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
