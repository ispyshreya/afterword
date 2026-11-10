import { Action, chapterRules, ObjectiveDef } from "../rules";
import { episodeMaterials } from "./taskLists";

// Chapter 5 — "Undertow". The false ending lives here.

export const tasks: ObjectiveDef[] = [
  {
    id: "ch5.report",
    text: "Submit an incident report if appropriate",
    counter: { of: { flags: ["reportFiled"] }, target: 1 },
  },
  {
    id: "ch5.recordings",
    text: "Review the remaining recordings",
    // Each episode counts once its recording or its transcript is opened.
    counter: { of: { openedAny: episodeMaterials(5, 8) }, target: 4 },
  },
];

/** People an incident report can never reach. */
const staff = ["marcus", "kessler"];
/** Accusing this person in Chapter 5 closes the case. */
const accused = ["tess", "callie"];
const forwarded: Action[] = [
  { chat: "ch5.forwarded" },
  { notebookNote: "…did that feel right?" },
];

export const rules = chapterRules(5, [
  {
    id: "ch5.greeting",
    when: { event: "chapterStarted" },
    do: [{ checkpoint: true }, { chat: "ch5.greeting" }],
  },
  {
    id: "ch5.reportFiled",
    when: { event: "reportSubmitted", chapter: { min: 5 } },
    if: { notFlag: "reportFiled" },
    do: [{ setFlag: "reportFiled" }],
  },
  {
    id: "ch5.accused",
    when: { event: "reportSubmitted", id: accused },
    do: [{ setFlag: "accusedTess" }, { endGame: "E0" }],
  },
  {
    id: "ch5.bounced",
    when: { event: "reportSubmitted", id: staff, chapter: { min: 5 } },
    do: [
      {
        toast:
          "Report bounced: Afterword staff can't be reported through Afterword systems.",
      },
    ],
  },
  {
    id: "ch5.forwarded",
    when: { event: "reportSubmitted", notId: [...staff, ...accused] },
    do: forwarded,
  },
  {
    id: "ch5.forwardedLater",
    when: { event: "reportSubmitted", notId: staff, chapter: { min: 6 } },
    do: forwarded,
  },
  {
    id: "ch5.decryptor",
    when: { event: "deductionSolved", id: "D5.1" },
    do: [{ unlockTool: "Decryptor" }],
  },
  {
    id: "ch5.sessionOpened",
    when: {
      event: "toolUsed",
      id: "Decryptor",
      value: "unlocked",
      chapter: { min: 0 },
    },
    if: { notFlag: "sessionDecrypted" },
    do: [{ setFlag: "sessionDecrypted" }],
  },
  {
    id: "ch5.watching",
    when: { event: "deductionSolved", id: "D5.3" },
    do: [{ ledBlink: 2 }],
  },
]);
