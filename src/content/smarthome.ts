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
