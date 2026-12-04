// Dates shown to the user, on their own clock.

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const shortDate = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "5 minutes ago", "in 2 days", "yesterday". Older than a year: the date. */
export function timeAgo(value: string | Date, now = Date.now()): string {
  const date = new Date(value);
  const seconds = Math.round((date.getTime() - now) / 1000);
  if (Math.abs(seconds) >= 365 * 24 * 3600) return shortDate.format(date);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
