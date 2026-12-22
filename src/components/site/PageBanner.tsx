import Image from "next/image";
import Link from "next/link";
import type { ResolvedPhoto } from "@/db/queries/photos";

export function PageBanner({
  title,
  intro,
  crumb,
  photo,
  chips,
}: {
  title: string;
  intro: string;
  crumb: string;
  photo?: ResolvedPhoto;
  chips?: string[];
}) {
  return (
    <div className="relative isolate overflow-hidden bg-navy-deep text-white">
      {photo && (
        <div className="absolute inset-y-0 right-0 -z-10 w-full sm:w-3/5 [mask-image:linear-gradient(90deg,transparent,#000_45%)]">
          <Image src={photo.src} alt={photo.alt} fill sizes="60vw" className="object-cover opacity-50" />
        </div>
      )}
      <div aria-hidden="true" className="bg-dot-grid absolute inset-0 -z-20" />
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-white/70">
          <Link href="/" className="rounded hover:text-white focus-visible:outline-2 focus-visible:outline-sky">
            home
          </Link>{" "}
          / <span className="text-sky">{crumb}</span>
        </nav>
        <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-xl text-lg text-white/85">{intro}</p>
        {chips && chips.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c} className="rounded-full border border-sky/40 px-3 py-1 font-mono text-xs text-[#DCEAF4]">
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>
      {photo?.isPlaceholder && (
        <span className="absolute bottom-4 right-4 rounded bg-navy-deep/80 px-2 py-0.5 text-[11px]">Placeholder photo</span>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 bg-[linear-gradient(90deg,var(--color-purple),var(--color-blue),var(--color-sky),var(--color-teal))]"
      />
    </div>
  );
}
