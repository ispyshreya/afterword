import { ContentItem } from "./types";
import { canon } from "./canon";
export type LockEvent = {
  date: string;
  action: "Locked" | "Unlocked";
  method: string;
  evidenceId?: string;
};
export const lockEvents: LockEvent[] = [
  ...Array.from({ length: 14 }, (_, i) => {
    const d = new Date("2026-01-24T18:15:00");
    d.setDate(d.getDate() + i);
    return {
      date: d.toISOString().slice(0, 10) + "T18:15:00",
      action: "Locked" as const,
      method: "Keypad (Wren)",
    };
  }),
  { date: canon.dates.wrenLock, action: "Locked", method: "Keypad (Wren)" },
  {
    date: canon.dates.unlock,
    action: "Unlocked",
    method: "Desktop App (WREN-MBP)",
    evidenceId: "E_HEARTH_UNLOCK_112",
  },
  { date: canon.dates.manualLock, action: "Locked", method: "Manual" },
  {
    date: canon.dates.tessArrival,
    action: "Unlocked",
    method: "Keypad (Tess)",
    evidenceId: "E_TESS_CODE_214",
  },
  { date: canon.dates.tessDeparture, action: "Locked", method: "Manual" },
  {
    date: canon.dates.discovery,
    action: "Unlocked",
    method: "Master Key (Landlord)",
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
const routineDays = Array.from({ length: 13 }, (_, i) => {
  const day = String(24 + i > 31 ? 24 + i - 31 : 24 + i).padStart(2, "0"),
    month = 24 + i > 31 ? "02" : "01";
  return `2026-${month}-${day}`;
});
export const hearthLog: ContentItem[] = [
  ...routineDays.flatMap((day, i) => [
    logItem(
      `hearth_out_${day}`,
      "Front Door",
      `${day}T${i % 3 === 0 ? "18:15" : i % 3 === 1 ? "12:40" : "09:05"}:00`,
      "Locked — Keypad (Wren)",
      "Device: front door keypad · Battery 81%",
    ),
    logItem(
      `hearth_in_${day}`,
      "Front Door",
      `${day}T${i % 3 === 0 ? "21:20" : i % 3 === 1 ? "14:02" : "10:48"}:00`,
      "Unlocked — Keypad (Wren)",
      "Device: front door keypad · Battery 81%",
    ),
  ]),
  logItem(
    "hearth_wren_lock",
    "Front Door",
    canon.dates.wrenLock,
    "Locked — Keypad (Wren)",
    "Device: front door keypad · Battery 80%",
  ),
  logItem(
    "hearth_manual_141",
    "Front Door",
    canon.dates.manualLock,
    "Locked — Manual",
    "Thumb-turn from inside.",
  ),
  logItem(
    "hearth_manual_231",
    "Front Door",
    canon.dates.tessDeparture,
    "Locked — Manual",
    "Thumb-turn from inside.",
  ),
  logItem(
    "hearth_landlord",
    "Front Door",
    canon.dates.discovery,
    "Unlocked — Master Key (Landlord)",
    "Mechanical override. No keypad code entered.",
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
