"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/toc";

function Links({ items, current, onPick }: { items: TocItem[]; current: string | null; onPick: (id: string) => void }) {
  return (
    <ul className="space-y-1">
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            aria-current={current === i.id ? "location" : undefined}
            onClick={() => onPick(i.id)}
            className="-ml-[2px] block border-l-2 border-transparent py-1.5 pl-4 text-sm text-gray hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue aria-[current=location]:border-blue aria-[current=location]:font-semibold aria-[current=location]:text-navy"
          >
            {i.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Sticky section menu on large screens, a collapsible one above the content on small screens. */
export function OnThisPage({ items }: { items: TocItem[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const headings = items.map((i) => document.getElementById(i.id)).filter((h): h is HTMLElement => h !== null);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    headings.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [items]);

  // Move keyboard and screen-reader focus to the section, not just the scroll position.
  const pick = (id: string) => {
    setCurrent(id);
    document.getElementById(id)?.focus();
  };

  return (
    <>
      <details className="mb-8 rounded-xl border bg-paper p-4 lg:hidden">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-gray">On this page</summary>
        <nav aria-label="On this page" className="mt-3">
          <Links items={items} current={current} onPick={pick} />
        </nav>
      </details>
      <nav aria-label="On this page" className="sticky top-24 hidden self-start border-l-2 border-[#E1E6F0] lg:block">
        <p className="mb-2 pl-4 font-mono text-[11px] uppercase tracking-[0.16em] text-gray">On this page</p>
        <Links items={items} current={current} onPick={pick} />
      </nav>
    </>
  );
}
