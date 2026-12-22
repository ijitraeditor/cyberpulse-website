"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fades its content up the first time it scrolls into view. Content is visible on the
 * server and before hydration; only sections still below the fold are hidden, and only
 * when motion is allowed and IntersectionObserver exists.
 */
export function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"shown" | "waiting" | "revealed">("shown");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    setState("waiting");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("revealed");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const motion =
    state === "waiting"
      ? "translate-y-6 opacity-0"
      : state === "revealed"
        ? "translate-y-0 opacity-100 transition duration-700 ease-out"
        : "";
  return (
    <div ref={ref} className={`${motion} ${className}`.trim()}>
      {children}
    </div>
  );
}
