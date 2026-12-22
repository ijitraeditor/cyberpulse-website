import type { ImportantDate } from "@/db/schema";
import { formatEventDate, nyWallToUtc } from "@/lib/time";
import { link, p, ul } from "./styles";
import { H2 } from "./Heading";

/** Section headings, in page order, for the On this page menu. */
export const VENUE_TOC = [
  "Messiah University",
  "Nearby hotels",
  "Getting here",
  "Parking",
  "Visa invitation letters",
];

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Messiah+University%2C+Mechanicsburg%2C+PA";

/** "May 15, 2027" from the admin-editable visa date, or null without one. */
export function visaDeadline(dates: ImportantDate[]): string | null {
  const day = dates.find((d) => d.label.toLowerCase().startsWith("visa letter"))?.date;
  // Noon New York time, so the calendar day cannot shift.
  const at = day ? nyWallToUtc(`${day}T12:00`) : null;
  return at && formatEventDate(at);
}

export function VenueContent({ dates = [] }: { dates?: ImportantDate[] }) {
  const deadline = visaDeadline(dates);
  return (
    <>
      <H2>Messiah University</H2>
      {/* ORGANIZER: review the street address. */}
      <div className="mt-4 flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-gray/50 bg-paper p-6 text-center">
        <address className="not-italic">
          Messiah University
          <br />
          One University Avenue
          <br />
          Mechanicsburg, PA 17055
        </address>
        <p className="mt-4">
          <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={link}>
            Open in Google Maps (new tab)
          </a>
        </p>
      </div>

      <H2>Nearby hotels</H2>
      {/* ORGANIZER: review: replace with real hotels. */}
      <ul className={ul}>
        <li>Hotel 1: to be announced</li>
        <li>Hotel 2: to be announced</li>
        <li>Hotel 3: to be announced</li>
      </ul>

      <H2>Getting here</H2>
      {/* ORGANIZER: review */}
      <ul className={ul}>
        <li>Harrisburg International Airport (MDT)</li>
        <li>Philadelphia International Airport (PHL)</li>
        <li>Baltimore/Washington International Airport (BWI)</li>
        <li>Amtrak: rail service to Harrisburg</li>
      </ul>

      <H2>Parking</H2>
      {/* ORGANIZER: review */}
      <p className={p}>Parking details for conference attendees will be announced.</p>

      <H2>Visa invitation letters</H2>
      {/* ORGANIZER: review */}
      <p className={p}>
        Visa invitation letter requests open with registration in April 2027
        {deadline ? ` and are due ${deadline}` : ""}.
      </p>
      <p className={p}>
        Visa processing can take a long time. Authors who are unsure a visa will arrive in time
        should consider presenting remotely.
      </p>
    </>
  );
}
