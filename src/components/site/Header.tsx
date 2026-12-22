"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { CTA, NAV_ITEMS, isGroup } from "@/lib/nav";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";

const linkClass =
  "inline-flex min-h-11 items-center rounded px-1 text-sm font-semibold text-[#CADFED] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky";

export function Header({ transparentOnTop: transparentProp = false }: { transparentOnTop?: boolean }) {
  const pathname = usePathname();
  const transparentOnTop = transparentProp || pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  useEffect(() => {
    if (!transparentOnTop) return;
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [transparentOnTop]);

  const solid = !transparentOnTop || scrolled;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-gold focus:px-4 focus:py-2 focus:font-semibold focus:text-navy-deep"
      >
        Skip to content
      </a>
      <header
        className={`${transparentOnTop ? "fixed inset-x-0" : "sticky"} top-0 z-40 transition-colors duration-200 ${
          solid ? "bg-navy shadow-md" : "bg-transparent"
        }`}
      >
        {/* Below sm the organizer line wraps onto its own row under the logo and buttons. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 py-2 sm:flex-nowrap sm:gap-x-3 sm:px-6">
          <Logo />
          <span className="order-last w-full text-[11px] font-medium leading-tight text-[#CADFED] sm:order-none sm:w-auto sm:border-l sm:border-navy-700 sm:pl-3">
            Organized by Futuregen Research Foundation
          </span>
          <nav aria-label="Primary" className="ml-auto hidden items-center gap-5 lg:flex">
            {NAV_ITEMS.map((item) =>
              isGroup(item) ? (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => setOpenGroup(item.label)}
                  onMouseLeave={() => setOpenGroup(null)}
                  onKeyDown={(e) => e.key === "Escape" && setOpenGroup(null)}
                >
                  <button
                    type="button"
                    aria-expanded={openGroup === item.label}
                    onClick={() => setOpenGroup(openGroup === item.label ? null : item.label)}
                    className={`${linkClass} gap-1`}
                  >
                    {item.label}
                    <ChevronDownIcon aria-hidden="true" className="size-4" />
                  </button>
                  <ul
                    hidden={openGroup !== item.label}
                    className="absolute left-0 top-full min-w-40 rounded-md border border-navy-700 bg-navy-deep p-1 shadow-lg"
                  >
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link
                          href={c.href}
                          onClick={() => setOpenGroup(null)}
                          className="flex min-h-11 items-center rounded px-3 text-sm font-semibold text-[#CADFED] hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-sky"
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Link key={item.href} href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1 min-[360px]:gap-2">
            <Link
              href={CTA.href}
              className="inline-flex min-h-11 items-center rounded-full bg-gold px-3 text-sm min-[360px]:px-4 font-bold text-navy-deep hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {CTA.label}
            </Link>
            <MobileNav />
          </div>
        </div>
      </header>
    </>
  );
}
