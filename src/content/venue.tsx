import { h2, link, p, ul } from "./styles";

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Messiah+University%2C+Mechanicsburg%2C+PA";

export function VenueContent() {
  return (
    <>
      <h2 className={h2}>Messiah University</h2>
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

      <h2 className={h2}>Nearby hotels</h2>
      {/* ORGANIZER: review: replace with real hotels. */}
      <ul className={ul}>
        <li>Hotel 1: to be announced</li>
        <li>Hotel 2: to be announced</li>
        <li>Hotel 3: to be announced</li>
      </ul>

      <h2 className={h2}>Getting here</h2>
      {/* ORGANIZER: review */}
      <ul className={ul}>
        <li>Harrisburg International Airport (MDT)</li>
        <li>Philadelphia International Airport (PHL)</li>
        <li>Baltimore/Washington International Airport (BWI)</li>
        <li>Amtrak: rail service to Harrisburg</li>
      </ul>

      <h2 className={h2}>Parking</h2>
      {/* ORGANIZER: review */}
      <p className={p}>Parking details for conference attendees will be announced.</p>

      <h2 className={h2}>Visa invitation letters</h2>
      {/* ORGANIZER: review */}
      <p className={p}>
        Visa invitation letter requests open with registration in April 2027 and are due May 15,
        2027.
      </p>
      <p className={p}>
        Visa processing can take a long time. Authors who are unsure a visa will arrive in time
        should consider presenting remotely.
      </p>
    </>
  );
}
