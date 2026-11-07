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
// format and one list, sorted newest first.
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

/** The night the Hearth Home timeline scrubs through (midnight to 3 AM). */
export const SCRUB_DAY = canon.dates.unlock.slice(0, 10);
export const SCRUB_MINUTES = 180;
/** Minutes after midnight on the scrub night, or null for other times. */
export function scrubMinute(iso: string): number | null {
  if (iso.slice(0, 10) !== SCRUB_DAY) return null;
  const m = Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
  return m <= SCRUB_MINUTES ? m : null;
}
