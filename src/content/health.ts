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
