/**
 * Calendar arithmetic on wall-clock strings ("2026-02-07" or
 * "2026-02-07T01:30:00"). Everything here treats those strings as plain
 * dates and times with no zone, using UTC internally, so content dates and
 * in-game clocks come out the same on every machine in every time zone.
 * Never build a content date with `new Date(local)` and `toISOString()`.
 */

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

function toUtcMs(wall: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(
    wall,
  );
  if (!m) throw new Error("Not a wall-clock date: " + wall);
  return Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4] ?? 0),
    Number(m[5] ?? 0),
    Number(m[6] ?? 0),
  );
}

function fromUtcMs(ms: number) {
  const d = new Date(ms);
  return {
    date: `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
  };
}

/** "YYYY-MM-DD" plus `days` (may be negative). */
export function addDays(date: string, days: number): string {
  return fromUtcMs(toUtcMs(date) + days * 86400000).date;
}

/** Wall-clock "YYYY-MM-DDTHH:MM:SS" plus `seconds`. */
export function addSeconds(wall: string, seconds: number): string {
  const r = fromUtcMs(toUtcMs(wall) + Math.round(seconds) * 1000);
  return `${r.date}T${r.time}`;
}

/** Seconds on the wall-clock time line, for comparing two moments. */
export const wallSeconds = (wall: string) => toUtcMs(wall) / 1000;

/** Day of week, 0 = Sunday. */
export function weekday(date: string): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

/** Number of days in a "YYYY-MM" month. */
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Every date from `start` to `end` inclusive. */
export function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start.slice(0, 10); d <= end.slice(0, 10); d = addDays(d, 1))
    out.push(d);
  return out;
}

/** "9:05 AM" for a wall-clock time. */
export function clockLabel(wall: string): string {
  const h = Number(wall.slice(11, 13)),
    m = wall.slice(14, 16);
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

/** "MON" for a wall-clock date. */
export function weekdayLabel(wall: string): string {
  return ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][weekday(wall)];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Feb 7, 2026 · 1:47 AM", or "Mar 15, 2026" for a date without a time. */
export function dateTimeLabel(wall: string): string {
  const day = `${MONTHS[Number(wall.slice(5, 7)) - 1]} ${Number(wall.slice(8, 10))}, ${wall.slice(0, 4)}`;
  return wall.length > 10 ? `${day} · ${clockLabel(wall)}` : day;
}
