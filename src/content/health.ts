import { addDays, weekday } from "./dates";
import { seededRandom } from "../engine/procedural/random";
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
  sleepStart?: number;
  sleepEnd?: number;
  activity?: "Rest day" | "Walking" | "Exercise";
};
/** Five-minute sleep epochs, with early deep sleep and longer late REM bouts. */
export function ordinaryHealthDay(date: string): HealthDay {
  const random = seededRandom("health:" + date),
    between = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const weekend = [0, 6].includes(weekday(date));
  const activity =
    random() < 0.32 ? "Exercise" : random() < 0.7 ? "Walking" : "Rest day";
  const interrupted = random() < 0.24;
  const sleepStart = 22 * 60 + 25 + (weekend ? 55 : 0) + between(0, 55);
  const epochCount =
    between(80, 99) + (weekend ? 5 : 0) - (interrupted ? 6 : 0);
  const cycles = Array.from({ length: 7 }, (_, i) => ({
    length: between(17, 21),
    deepStart: between(3, 5),
    deepLength: i < 3 ? between(5, 8) - i * 2 : 0,
    remLength: i < 2 ? between(3, 5) : between(6, 9),
  }));
  const wakingAt = between(27, Math.max(28, epochCount - 12));
  const sleepStages: HealthDay["sleepStages"] = Array.from(
    { length: epochCount },
    (_, i) => {
      let cycleIndex = 0,
        phase = i;
      while (phase >= cycles[cycleIndex].length)
        phase -= cycles[cycleIndex++].length;
      const cycle = cycles[cycleIndex];
      if (
        i < 2 ||
        (interrupted && i >= wakingAt && i < wakingAt + 3) ||
        (i > 12 && random() < 0.012)
      )
        return "Awake";
      if (
        phase >= cycle.deepStart &&
        phase < cycle.deepStart + cycle.deepLength
      )
        return "Deep";
      if (phase >= cycle.length - cycle.remLength) return "REM";
      return "Light";
    },
  );
  let bestStart = 0,
    bestLength = 0,
    runStart = 0,
    runLength = 0;
  sleepStages.forEach((stage, i) => {
    if (stage === "Deep") {
      if (!runLength) runStart = i;
      runLength++;
    } else runLength = 0;
    if (runLength > bestLength) {
      bestStart = runStart;
      bestLength = runLength;
    }
  });
  const sleepEnd = sleepStart + epochCount * 5;
  const resting = between(56, 64) + (interrupted ? 2 : 0);
  const exerciseHour = weekend ? between(11, 13) : between(16, 18);
  const wakeHour = (sleepEnd % 1440) / 60;
  const heartRate = Array.from({ length: 24 }, (_, hour) => {
    const asleep = hour < wakeHour || hour >= sleepStart / 60;
    let bpm = asleep
      ? resting - 6 + between(-2, 3)
      : resting + 10 + between(-3, 9);
    if (!asleep && (hour === 9 || hour === 18)) bpm += between(5, 13);
    if (activity === "Exercise" && hour === exerciseHour)
      bpm = between(101, 118);
    if (activity === "Walking" && hour === exerciseHour) bpm += between(10, 19);
    return { time: String(hour).padStart(2, "0") + ":00", bpm };
  });
  return {
    date,
    resting,
    steps:
      activity === "Exercise"
        ? between(9100, 14300)
        : activity === "Walking"
          ? between(5300, 8900)
          : between(2100, 4600),
    sleepMinutes: sleepStages.filter((s) => s !== "Awake").length * 5,
    deepSleep: `${clock(sleepStart + bestStart * 5)}–${clock(sleepStart + (bestStart + bestLength) * 5)}`,
    heartRate,
    sleepStages,
    sleepStart,
    sleepEnd,
    activity,
  };
}
export const health: HealthDay[] = Array.from({ length: 69 }, (_, i) => {
  const date = addDays("2025-12-01", i),
    last = date === canon.dates.heartZero.slice(0, 10);
  // These authored records retain every original field and sample exactly.
  if (!last && date !== "2025-12-14") return ordinaryHealthDay(date);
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
      day.sleepStart ??
      (date === "2025-12-14"
        ? 23 * 60 + 46
        : 22 * 60 + 40 + ((index * 17) % 70)),
    wake =
      day.sleepEnd ??
      (date === "2025-12-14" ? 7 * 60 + 13 : bed + day.sleepMinutes);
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
