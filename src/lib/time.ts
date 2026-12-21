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
