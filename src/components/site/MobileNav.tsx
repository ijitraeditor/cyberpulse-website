"use client";

import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NAV_ITEMS, isGroup } from "@/lib/nav";

const linkClass =
  "flex min-h-11 items-center rounded-md px-3 text-base font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="inline-flex size-11 items-center justify-center rounded-md text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky lg:hidden"
      >
        <MenuIcon aria-hidden="true" className="size-6" />
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-xs border-navy-700 bg-navy-deep text-white">
        <SheetTitle className="px-4 pt-4 font-heading text-lg text-white">Menu</SheetTitle>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) =>
            isGroup(item) ? (
              <div key={item.label} className="flex flex-col gap-1">
                <span className="px-3 pt-3 font-mono text-xs uppercase tracking-widest text-sky">
                  {item.label}
                </span>
                {item.children.map((c) => (
                  <Link key={c.href} href={c.href} onClick={close} className={`${linkClass} pl-6`}>
                    {c.label}
                  </Link>
                ))}
              </div>
            ) : (
              <Link key={item.href} href={item.href} onClick={close} className={linkClass}>
                {item.label}
              </Link>
            ),
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
