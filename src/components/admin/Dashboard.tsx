import Link from "next/link";
import { countCommitteeMembers } from "@/db/queries/committee";
import { listDatesUncached } from "@/db/queries/dates";
import { countUnreadMessages } from "@/db/queries/messages";
import { getSettingsStrict } from "@/db/queries/settings";
import { countSponsors } from "@/db/queries/sponsors";
import { requireRole } from "@/lib/auth-guard";
import { formatCalendarDate, todayInNewYork } from "@/lib/time";
import { getTimelineState } from "@/lib/timeline";

/** Editors see content only: unread messages and settings are not even read for them. */
export async function Dashboard() {
  const { role } = await requireRole("admin", "editor");
  const isAdmin = role === "admin";
  const [members, sponsorCount, dates, unread, settings] = await Promise.all([
    countCommitteeMembers(),
    countSponsors(),
    listDatesUncached(),
    isAdmin ? countUnreadMessages() : null,
    isAdmin ? getSettingsStrict() : null,
  ]);
  const next = getTimelineState(dates, todayInNewYork()).find((d) => d.status === "next");
  const incomplete = settings && (!settings.conferenceStartsAt || !settings.submissionUrl);
  const stats = [
    { label: "Committee members", value: members, href: "/admin/committee" },
    { label: "Sponsors", value: sponsorCount, href: "/admin/sponsors" },
    ...(unread === null ? [] : [{ label: "Unread messages", value: unread, href: "/admin/messages" }]),
  ];

  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Dashboard</h1>
      {incomplete && (
        <p className="mt-4 rounded-xl border border-gold bg-gold/10 p-4 text-sm">
          <strong className="font-semibold">Settings incomplete.</strong> Add the conference start date and
          submission link in{" "}
          <Link href="/admin/settings" className="underline underline-offset-4">
            Settings
          </Link>
          .
        </p>
      )}
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <li key={s.label} className="rounded-xl border bg-white p-4">
            <Link href={s.href} className="text-sm underline underline-offset-4">
              {s.label}
            </Link>
            <p className="font-heading text-3xl font-semibold text-navy">{s.value}</p>
          </li>
        ))}
      </ul>
      <section aria-labelledby="next-date" className="mt-4 rounded-xl border bg-white p-4">
        <h2 id="next-date" className="font-heading text-lg font-semibold text-navy">
          Next important date
        </h2>
        {next ? (
          <p className="mt-1 text-sm">
            <span>{next.label}</span>: <span>{formatCalendarDate(next.date)}</span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No upcoming dates.</p>
        )}
      </section>
    </>
  );
}
