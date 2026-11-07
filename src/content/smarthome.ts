import { addDays } from "./dates";
import { ContentItem } from "./types";
import { canon } from "./canon";
/**
 * The front door's lock history: the one source for Hearth Home's Front Door
 * log. Entries with an `evidenceId` are shown through that evidence item.
 */
export type LockEvent = {
  id: string;
  date: string;
  action: "Locked" | "Unlocked";
  method: string;
  detail: string;
  evidenceId?: string;
};
const keypad = "Device: front door keypad · Battery 81%";
const routineDays = Array.from({ length: 13 }, (_, i) =>
  addDays("2026-01-24", i),
);
export const lockEvents: LockEvent[] = [
  ...routineDays.flatMap((day, i): LockEvent[] => [
    {
      id: `hearth_out_${day}`,
      date: `${day}T${["18:15", "12:40", "09:05"][i % 3]}:00`,
      action: "Locked",
      method: "Keypad (Wren)",
      detail: keypad,
    },
    {
      id: `hearth_in_${day}`,
      date: `${day}T${["21:20", "14:02", "10:48"][i % 3]}:00`,
      action: "Unlocked",
      method: "Keypad (Wren)",
      detail: keypad,
    },
  ]),
  {
    id: "hearth_wren_lock",
    date: canon.dates.wrenLock,
    action: "Locked",
    method: "Keypad (Wren)",
    detail: "Device: front door keypad · Battery 80%",
  },
  {
    id: "hearth_unlock_112",
    date: canon.dates.unlock,
    action: "Unlocked",
    method: "Desktop App (WREN-MBP)",
    detail: "",
    evidenceId: "E_HEARTH_UNLOCK_112",
  },
  {
    id: "hearth_manual_141",
    date: canon.dates.manualLock,
    action: "Locked",
    method: "Manual",
    detail: "Thumb-turn from inside.",
  },
  {
    id: "hearth_tess_214",
    date: canon.dates.tessArrival,
    action: "Unlocked",
    method: "Keypad (Tess)",
    detail: "",
    evidenceId: "E_TESS_CODE_214",
  },
  {
    id: "hearth_manual_231",
    date: canon.dates.tessDeparture,
    action: "Locked",
    method: "Manual",
    detail: "Thumb-turn from inside.",
  },
  {
    id: "hearth_landlord",
    date: canon.dates.discovery,
    action: "Unlocked",
    method: "Master Key (Landlord)",
    detail: "Mechanical override. No keypad code entered.",
  },
];
export const doorbellFrames = [
  {
    id: "delivery",
    date: "2026-02-06T15:12:00",
    caption: "Parcel delivery. Rain on the lens.",
    scene: "rain",
  },
  {
    id: "E_DOORBELL_109",
    date: canon.dates.doorbell,
    caption: "Man in a rain jacket. Steel watch, mint dial.",
    scene: "rain",
  },
  {
    id: "landlord",
    date: canon.dates.discovery,
    caption: "Landlord and Tess. Master key used.",
    scene: "group",
  },
];

// Activity log shown in HEARTH Home. Ordinary entries and evidence share one
// format and one list, in chronological order (oldest first, like the device
// export).
const hhmm = (iso: string) => {
  const h = Number(iso.slice(11, 13)),
    m = iso.slice(14, 16);
  return `${String(h % 12 || 12).padStart(2, "0")}:${m} ${h < 12 ? "AM" : "PM"}`;
};
const monthDay = (iso: string) =>
  `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
function logItem(
  id: string,
  device: string,
  date: string,
  line: string,
  detail: string,
): ContentItem {
  return {
    id,
    title: `${device} · ${hhmm(date)}`,
    app: "Hearth Home",
    chapter: 0,
    folder: device === "Living Room Lights" ? "Lights" : device,
    date,
    body: `${monthDay(date)} ${hhmm(date)} ${line}.\n${detail}`,
  };
}
export const hearthLog: ContentItem[] = [
  ...lockEvents
    .filter((e) => !e.evidenceId)
    .map((e) =>
      logItem(
        e.id,
        "Front Door",
        e.date,
        `${e.action} — ${e.method}`,
        e.detail,
      ),
    ),
  ...["2026-02-03", "2026-02-04", "2026-02-05"].flatMap((day, i) => [
    logItem(
      `hearth_lights_on_${day}`,
      "Living Room Lights",
      `${day}T18:55:00`,
      "On — Routine (Evening)",
      "Brightness: 60%",
    ),
    logItem(
      `hearth_lights_off_${day}`,
      "Living Room Lights",
      `${day}T23:${["31", "48", "17"][i]}:00`,
      "Off — Switch",
      "Brightness: 0%",
    ),
  ]),
];

/**
 * The Hearth Home timeline scrubber spans Feb 6 00:00 to Feb 8 23:59.
 * Positions are minutes from the start.
 */
export const SCRUB_START_DAY = "2026-02-06";
const SCRUB_DAYS = ["2026-02-06", "2026-02-07", "2026-02-08"];
export const SCRUB_MINUTES = SCRUB_DAYS.length * 1440 - 1;
/** Minutes from the scrubber's start, or null outside its range. */
export function scrubMinute(iso: string): number | null {
  const day = SCRUB_DAYS.indexOf(iso.slice(0, 10));
  if (day < 0) return null;
  return (
    day * 1440 + Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))
  );
}
/** "Feb 7 · 01:12 AM" for a scrubber position. */
export function scrubLabel(minute: number) {
  const day =
      SCRUB_DAYS[Math.min(SCRUB_DAYS.length - 1, Math.floor(minute / 1440))],
    m = minute % 1440;
  const iso = `${day}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return `${monthDay(iso)} · ${hhmm(iso)}`;
}

/**
 * Log entries the slider passed while moving from `from` to `to`, in the
 * order it passed them. A fast drag that jumps many minutes still crosses
 * every entry between its two ends.
 */
export function crossedEntries<T extends { date: string }>(
  entries: readonly T[],
  from: number,
  to: number,
): T[] {
  if (from === to) return [];
  const lo = Math.min(from, to),
    hi = Math.max(from, to);
  const hit = entries.filter((e) => {
    const m = scrubMinute(e.date);
    if (m === null) return false;
    // Moving forward includes the destination; moving back includes the start.
    return to > from ? m > lo && m <= hi : m >= lo && m < hi;
  });
  return hit.sort((a, b) =>
    to > from ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
  );
}

/** Thermostat routine: 64°F overnight from 10 PM, 67°F from 7 AM. */
const thermostat = (minute: number) => {
  const m = minute % 1440;
  return m >= 22 * 60 || m < 7 * 60 ? "64°F" : "67°F";
};

export type DeviceStates = {
  door: { locked: boolean; label: string };
  lights: { on: boolean; label: string };
  doorbell: string;
  thermostat: string;
};

/**
 * What every device card shows at a scrubber position, from the log itself:
 * the door's last lock event, the lights' last switch, the last saved frame.
 */
export function deviceStatesAt(
  minute: number,
  log: readonly { folder: string; date: string; body: string }[],
): DeviceStates {
  const upTo = (folder: string) =>
    log
      .filter((e) => e.folder === folder)
      .filter((e) => {
        const m = scrubMinute(e.date);
        return (
          e.date.slice(0, 10) < SCRUB_START_DAY || (m !== null && m <= minute)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  const lastLock = lockEvents
    .filter((e) => {
      const m = scrubMinute(e.date);
      return (
        e.date.slice(0, 10) < SCRUB_START_DAY || (m !== null && m <= minute)
      );
    })
    .at(-1);
  const lastLight = upTo("Lights").at(-1),
    lastFrame = upTo("Saved Frames").at(-1);
  const lightsOn =
    !!lastLight && / On /.test(" " + lastLight.body.split("\n")[0]);
  return {
    door: {
      locked: lastLock?.action !== "Unlocked",
      label: lastLock ? `${lastLock.action} · ${lastLock.method}` : "Locked",
    },
    lights: { on: lightsOn, label: lightsOn ? "On" : "Off" },
    doorbell: lastFrame
      ? `Last frame ${monthDay(lastFrame.date)} ${hhmm(lastFrame.date)}`
      : "No frames",
    thermostat: thermostat(minute),
  };
}
