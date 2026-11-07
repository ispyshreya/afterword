import { chapterRules, ObjectiveDef } from "../rules";
import { dayCountCommentId } from "../media";
import { hearthDeviceKey, hearthDevices } from "./taskLists";

// Chapter 3 — "Ghost in the Machine".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch3.diagnostics",
    text: "Run intake diagnostics",
    counter: { of: { flags: ["diagnosticsRun"] }, target: 1 },
  },
  {
    // Each Hearth Home device card counts once it has been looked at.
    id: "ch3.smarthome",
    text: "Review smart-home accounts for closure",
    counter: {
      of: { opened: hearthDevices.map(hearthDeviceKey) },
      target: hearthDevices.length,
    },
  },
];

export const rules = chapterRules(3, [
  {
    id: "ch3.greeting",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch3.greeting" }],
  },
  {
    id: "ch3.diagnostics",
    when: { event: "appOpened", id: "Processes", chapter: { min: 3 } },
    if: { notFlag: "diagnosticsRun" },
    do: [{ setFlag: "diagnosticsRun" }],
  },
  {
    // The webcam light answers the first look at the intake agent.
    id: "ch3.processLed",
    when: { event: "fileOpened", id: "E_AFTERGLOW_PROC", chapter: { min: 3 } },
    if: { notFlag: "processLedSeen" },
    do: [{ setFlag: "processLedSeen" }, { ledBlink: 1 }],
  },
  {
    id: "ch3.doorSound",
    when: {
      event: "fileOpened",
      id: "E_HEARTH_UNLOCK_112",
      chapter: { min: 3 },
    },
    do: [{ sfx: "door" }],
  },
  {
    id: "ch3.unlockSeen",
    when: {
      event: "fileOpened",
      id: "E_HEARTH_UNLOCK_112",
      chapter: { min: 3 },
    },
    if: { notFlag: "saw_unlock" },
    do: [
      { setFlag: "saw_unlock" },
      { ledBlink: 1 },
      { chat: "ch3.unlockReact" },
    ],
  },
  {
    id: "ch3.firstCrack",
    when: {
      event: "evidencePinned",
      id: "E_AFTERGLOW_PROC",
      chapter: { min: 3 },
    },
    once: true,
    do: [{ chat: "ch3.firstCrack" }],
  },
  {
    // Priya's third note is a comment on the day-count sheet.
    id: "ch3.cellComment",
    when: { event: "fileOpened", id: dayCountCommentId, chapter: { min: 3 } },
    do: [{ readPriya: "cell" }],
  },
  {
    id: "ch3.portEllery",
    when: { event: "deductionSolved", id: "D3.3" },
    do: [{ notebookNote: "Owen Brandt is a deputy in Port Ellery…" }],
  },
  {
    id: "ch3.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch3.nudge" }],
  },
]);
