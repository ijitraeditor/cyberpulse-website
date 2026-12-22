import Link from "next/link";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Conference",
    links: [
      { label: "About", href: "/about" },
      { label: "Committees", href: "/committees" },
      { label: "Keynotes", href: "/keynotes" },
      { label: "Program", href: "/program" },
    ],
  },
  {
    title: "Authors",
    links: [
      { label: "Call for Papers", href: "/call-for-papers" },
      { label: "Submission", href: "/submission" },
      { label: "Important dates", href: "/call-for-papers#key-dates" },
    ],
  },
  {
    title: "Attend",
    links: [
      { label: "Register", href: "/registration" },
      { label: "Venue & travel", href: "/venue" },
      { label: "Sponsorship", href: "/contact#sponsorship" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

const linkClass =
  "inline-flex min-h-11 items-center rounded text-[#CADFED] underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-sky md:min-h-8";

export function Footer({
  contactEmail,
  locationLine = "Messiah University · Mechanicsburg, PA",
}: {
  contactEmail?: string;
  locationLine?: string;
}) {
  return (
    <footer className="bg-[#00132B] text-sm text-[#CADFED]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-heading text-lg font-bold text-white">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-sky shadow-[0_0_10px_var(--color-sky)]" />
            CyberPulse 2027
          </p>
          <p className="mt-3">Organized by Futuregen Research Foundation (India)</p>
          <p className="mt-1">Venue: {locationLine}</p>
          {contactEmail ? (
            <a href={`mailto:${contactEmail}`} className={`${linkClass} mt-2`}>
              {contactEmail}
            </a>
          ) : null}
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-labelledby={`footer-${col.title}`}>
            <h2 id={`footer-${col.title}`} className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              {col.title}
            </h2>
            <ul className="mt-3">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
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
