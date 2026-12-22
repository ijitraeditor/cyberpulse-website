import Link from "next/link";
import { NAV_ITEMS, flattenNav } from "@/lib/nav";

export function Footer({
  contactEmail,
  locationLine = "Messiah University · Mechanicsburg, PA",
}: {
  contactEmail?: string;
  locationLine?: string;
}) {
  const links = flattenNav(NAV_ITEMS);
  const linkClass =
    "inline-flex min-h-11 items-center rounded text-[#CADFED] underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-sky md:min-h-0";
  return (
    <footer className="bg-navy-deep text-sm text-[#CADFED]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-heading text-lg font-bold text-white">CyberPulse 2027</p>
          <p className="mt-2">Organized by Futuregen Research Foundation (India)</p>
          <p className="mt-1">Venue: {locationLine}</p>
        </div>
        <nav aria-label="Footer">
          <p className="font-mono text-xs uppercase tracking-widest text-sky">Quick links</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/registration" className={linkClass}>
                Register
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-sky">Contact</p>
          {contactEmail ? (
            <a href={`mailto:${contactEmail}`} className={`${linkClass} mt-2`}>
              {contactEmail}
            </a>
          ) : null}
        </div>
      </div>
      <div className="border-t border-navy-700">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 sm:px-6">
          <p>&copy; 2027 Futuregen Research Foundation</p>
          <ul className="flex gap-4">
            <li>
              <Link href="/privacy" className={linkClass}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={linkClass}>
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
