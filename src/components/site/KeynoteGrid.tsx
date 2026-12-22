import type { Keynote } from "@/db/schema";
import { initials } from "@/lib/committee";
import { formatTalkTime } from "@/lib/time";

function TalkTime({ k }: { k: Keynote }) {
  if (!k.startsAt) return <p className="mt-3 text-sm text-gray">Time to be announced</p>;
  const t = formatTalkTime(k.startsAt, k.endsAt);
  return (
    <div role="group" aria-label="Talk time" className="mt-4">
      <dl className="grid gap-2 sm:grid-cols-2">
        {[
          { label: "US Eastern (venue)", value: t.eastern },
          { label: "India (IST)", value: t.india },
        ].map((z) => (
          <div key={z.label} className="rounded-lg bg-paper px-3 py-2">
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-gray">{z.label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{z.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Speaker cards for the public Keynotes page. */
export function KeynoteGrid({ keynotes }: { keynotes: Keynote[] }) {
  return (
    <ul className="mx-auto grid max-w-4xl gap-6">
      {keynotes.map((k) => (
        <li
          key={k.id}
          className="flex flex-col gap-5 rounded-2xl border bg-white p-5 shadow-[0_18px_36px_-28px_rgba(0,26,58,0.45)] sm:flex-row"
        >
          <div className="w-36 shrink-0 sm:w-44">
            {k.photoPath ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploads are served by our own route
              <img
                src={k.photoPath}
                alt={k.photoAlt ?? ""}
                width={320}
                height={400}
                loading="lazy"
                className="aspect-[4/5] w-full rounded-lg bg-paper object-cover object-[50%_20%]"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex aspect-[4/5] w-full items-center justify-center rounded-lg bg-navy font-heading text-3xl font-semibold text-white"
              >
                {initials(k.name)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 break-words">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-blue">Keynote</p>
            <h2 className="mt-1 font-heading text-xl font-semibold text-navy">{k.name}</h2>
            <p className="text-sm text-gray">{k.affiliation}</p>
            <p className="mt-3 font-heading text-lg leading-snug text-ink">{k.talkTitle}</p>
            <TalkTime k={k} />
            {(k.bio || k.abstract) && (
              <details className="group mt-4">
                <summary className="cursor-pointer rounded text-sm font-semibold text-blue underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue">
                  About the speaker and talk
                </summary>
                <div className="mt-3 space-y-3 text-sm text-ink">
                  {k.bio && (
                    <div>
                      <h3 className="font-semibold text-navy">Speaker bio</h3>
                      <p className="mt-1 whitespace-pre-line">{k.bio}</p>
                    </div>
                  )}
                  {k.abstract && (
                    <div>
                      <h3 className="font-semibold text-navy">Talk abstract</h3>
                      <p className="mt-1 whitespace-pre-line">{k.abstract}</p>
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
