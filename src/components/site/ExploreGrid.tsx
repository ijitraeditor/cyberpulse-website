import Image from "next/image";
import Link from "next/link";
import type { ResolvedPhoto } from "@/db/queries/photos";
import type { ImportantDate } from "@/db/schema";
import type { PhotoSlot } from "@/lib/photos";
import { formatCalendarDate } from "@/lib/time";

type Tile = {
  title: string;
  href: string;
  label: string;
  status: string;
  span: string;
  photo?: ResolvedPhoto;
  gradient?: string;
};

export function ExploreGrid({
  photos,
  deadline,
  locationLine,
  keynoteCount = 0,
}: {
  photos: Record<PhotoSlot, ResolvedPhoto>;
  deadline: ImportantDate | undefined;
  locationLine: string;
  keynoteCount?: number;
}) {
  // ORGANIZER: review the status lines.
  const tiles: Tile[] = [
    {
      title: "Call for Papers",
      href: "/call-for-papers",
      label: "// authors",
      status: deadline ? `Deadline ${formatCalendarDate(deadline.date)}` : "Deadline to be announced",
      span: "sm:col-span-2 lg:col-span-3 lg:row-span-2",
      photo: photos.cfp,
    },
    {
      title: "Committees",
      href: "/committees",
      label: "// people",
      status: "Chairs and program committee",
      span: "lg:col-span-3",
      photo: photos.committees,
    },
    {
      title: "Keynotes",
      href: "/keynotes",
      label: "// stage",
      status:
        keynoteCount > 0
          ? `${keynoteCount} keynote speaker${keynoteCount === 1 ? "" : "s"} announced`
          : "Speakers announced April 2027",
      span: "lg:col-span-3",
      gradient: "bg-[linear-gradient(135deg,var(--color-purple),var(--color-navy-700))]",
    },
    {
      title: "Venue",
      href: "/venue",
      label: "// travel",
      status: locationLine,
      span: "lg:col-span-2",
      photo: photos.venue,
    },
    {
      title: "Program",
      href: "/program",
      label: "// schedule",
      status: "Full schedule coming in 2027",
      span: "lg:col-span-2",
      gradient: "bg-[linear-gradient(135deg,var(--color-teal),var(--color-navy))]",
    },
    {
      title: "Registration",
      href: "/registration",
      label: "// attend",
      status: "Opens April 2027, in person or remote",
      span: "lg:col-span-2",
      gradient: "bg-[linear-gradient(135deg,var(--color-blue),var(--color-navy))]",
    },
  ];

  return (
    <ul className="grid auto-rows-[200px] gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:auto-rows-[210px]">
      {tiles.map((t) => (
        <li key={t.href} className={t.span}>
          <Link
            href={t.href}
            className={`group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-2xl p-6 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue ${t.gradient ?? "bg-navy"}`}
          >
            {t.photo && (
              <>
                <Image
                  src={t.photo.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,26,58,0.2),rgba(0,26,58,0.9))]"
                />
              </>
            )}
            <span aria-hidden="true" className="font-mono text-xs text-sky">
              {t.label}
            </span>
            <span className="mt-1 flex items-center justify-between gap-3 font-heading text-2xl font-semibold">
              {t.title}
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-xl transition group-hover:bg-white/25"
              >
                →
              </span>
            </span>
            <span className="mt-1 text-sm text-white/85">{t.status}</span>
            {/* After the title in the DOM so the link's name starts with the title. */}
            {t.photo?.isPlaceholder && (
              <span className="absolute left-3 top-3 rounded bg-navy-deep/80 px-2 py-0.5 text-[11px]">
                Placeholder photo
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
