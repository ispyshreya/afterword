import { addDays } from "./dates";
import { ContentItem } from "./types";
import { canon } from "./canon";
export type HealthDay = {
  date: string;
  resting: number;
  steps: number;
  sleepMinutes: number;
  deepSleep: string;
  heartRate: { time: string; bpm: number }[];
  sleepStages: ("Awake" | "REM" | "Light" | "Deep")[];
};
export const health: HealthDay[] = Array.from({ length: 69 }, (_, i) => {
  const date = addDays("2025-12-01", i),
    last = date === canon.dates.heartZero.slice(0, 10);
  return {
    date,
    resting: last ? 0 : 56 + ((i * 7) % 9),
    steps: last ? 14 : 4100 + ((i * 173) % 5100),
    sleepMinutes: last ? 102 : 370 + ((i * 11) % 123),
    deepSleep: date === "2025-12-14" ? "2:40–3:50 AM" : "1:30–2:45 AM",
    heartRate: last
      ? [
          { time: "01:20", bpm: 72 },
          { time: "01:24", bpm: 64 },
          { time: "01:27", bpm: 43 },
          { time: "01:29", bpm: 21 },
          { time: "01:30", bpm: 0 },
          { time: "01:31", bpm: 0 },
        ]
      : Array.from({ length: 24 }, (_, h) => ({
          time: String(h).padStart(2, "0") + ":00",
          bpm: h < 7 ? 54 + ((i + h) % 7) : 64 + ((i * 3 + h * 7) % 27),
        })),
    sleepStages: Array.from(
      { length: 36 },
      (_, s) =>
        (["Light", "Deep", "Light", "REM", "Awake"] as const)[
          (Math.floor(s / 3) + i) % 5
        ],
    ),
  };
});
export const healthByDate = Object.fromEntries(health.map((h) => [h.date, h]));

function clock(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440,
    h = Math.floor(m / 60),
    suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${suffix}`;
}
/** The day sheet Pulse shows for an ordinary day. */
export function healthDayItem(date: string): ContentItem | null {
  const index = health.findIndex((h) => h.date === date);
  if (index < 0) return null;
  const day = health[index],
    bed =
      date === "2025-12-14" ? 23 * 60 + 46 : 22 * 60 + 40 + ((index * 17) % 70),
    wake = date === "2025-12-14" ? 7 * 60 + 13 : bed + day.sleepMinutes;
  const label = new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  return {
    id: "pulse_" + date,
    title: "Sleep · " + label,
    app: "Pulse",
    chapter: 0,
    folder: "Sleep",
    date,
    body: `Sleep recorded ${clock(bed)}–${clock(wake)}.\nDeep sleep: ${day.deepSleep}.\nSteps: ${day.steps.toLocaleString("en-US")}.\nResting heart rate: ${day.resting}.`,
  };
}

/** "01:20" → minutes after midnight. */
export const minuteOf = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Heart rate at a minute of the day, interpolated between readings. */
export function heartRateAt(day: HealthDay, minute: number): number {
  const pts = day.heartRate.map((p) => ({ m: minuteOf(p.time), bpm: p.bpm }));
  if (minute <= pts[0].m) return pts[0].bpm;
  for (let i = 1; i < pts.length; i++)
    if (minute <= pts[i].m) {
      const a = pts[i - 1],
        b = pts[i],
        t = (minute - a.m) / (b.m - a.m || 1);
      return a.bpm + (b.bpm - a.bpm) * t;
    }
  return pts[pts.length - 1].bpm;
}

/** The span a day's heart-rate chart covers, in minutes of the day. */
export function heartRateSpan(day: HealthDay) {
  const first = minuteOf(day.heartRate[0].time),
    last = minuteOf(day.heartRate[day.heartRate.length - 1].time);
  return { first, last };
}

/** Real-time playback speed of the final-night replay (ten minutes in ten seconds). */
export const REPLAY_SPEED = 60;
