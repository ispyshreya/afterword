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
  const d = new Date("2025-12-01T12:00:00");
  d.setDate(d.getDate() + i);
  const date = d.toISOString().slice(0, 10),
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
