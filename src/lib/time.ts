const TZ = "America/New_York";

function parts(d: Date) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "long", day: "numeric",
  }).formatToParts(d);
  const get = (t: string) => f.find((p) => p.type === t)!.value;
  return { month: get("month"), day: get("day"), year: get("year") };
}

export function formatEventDate(d: Date): string {
  const p = parts(d);
  return `${p.month} ${p.day}, ${p.year}`;
}

export function formatDateRange(start: Date | null, end: Date | null): string {
  if (!start) return "July 2027 · Dates TBA";
  if (!end) return formatEventDate(start);
  const a = parts(start);
  const b = parts(end);
  if (a.year === b.year && a.month === b.month) {
    return a.day === b.day
      ? formatEventDate(start)
      : `${a.month} ${a.day}–${b.day}, ${a.year}`;
  }
  if (a.year === b.year) return `${a.month} ${a.day} – ${b.month} ${b.day}, ${a.year}`;
  return `${formatEventDate(start)} – ${formatEventDate(end)}`;
}

const WALL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function nyOffsetMs(utcMs: number): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const g = (t: string) => Number(f.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Interprets "YYYY-MM-DDTHH:mm" (datetime-local) as America/New_York wall time; returns the UTC Date. */
export function nyWallToUtc(wall: string): Date | null {
  const m = WALL_RE.exec(wall.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  const check = new Date(naive);
  if (check.getUTCMonth() !== mo - 1 || check.getUTCHours() !== h) return null;
  // Two-pass so times near a DST transition resolve consistently.
  let utc = naive - nyOffsetMs(naive);
  utc = naive - nyOffsetMs(utc);
  return new Date(utc);
}

/** Formats a UTC Date as New York wall time for a datetime-local input ("" when null). */
export function utcToNyWall(d: Date | null | undefined): string {
  if (!d) return "";
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

/** The calendar day in New York as "YYYY-MM-DD", comparable with DATE columns. */
export function todayInNewYork(now: Date = new Date()): string {
  return utcToNyWall(now).slice(0, 10);
}

/** "2027-03-15" -> "Mar 15, 2027". A calendar date: formatted in UTC so it never shifts a day. */
export function formatCalendarDate(day: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
  }).format(new Date(`${day}T00:00:00Z`));
}

const TALK_ZONES = { eastern: { tz: TZ, label: "ET" }, india: { tz: "Asia/Kolkata", label: "IST" } } as const;

function talkParts(d: Date, tz: string) {
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, weekday: "short", month: "short", day: "numeric",
  }).format(d); // "Wed, Jul 14"
  const year = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true,
  }).format(d).replace(/\u202f/g, " "); // "10:00 AM"
  return { day, year, time };
}

function formatIn(start: Date, end: Date | null, tz: string, label: string): string {
  const a = talkParts(start, tz);
  const head = `${a.day}, ${a.year} · ${a.time}`;
  if (!end) return `${head} ${label}`;
  const b = talkParts(end, tz);
  const tail = b.day === a.day ? b.time : `${b.day} · ${b.time}`;
  return `${head} – ${tail} ${label}`;
}

/** A talk's time in US Eastern (the venue) and India Standard Time, for remote attendees. */
export function formatTalkTime(start: Date, end: Date | null): { eastern: string; india: string } {
  return {
    eastern: formatIn(start, end, TALK_ZONES.eastern.tz, TALK_ZONES.eastern.label),
    india: formatIn(start, end, TALK_ZONES.india.tz, TALK_ZONES.india.label),
  };
}
