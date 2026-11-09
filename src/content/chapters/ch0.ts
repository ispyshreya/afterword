import {
  CHAPTER_HELD_TOAST,
  chapterRules,
  MustDo,
  ObjectiveDef,
} from "../rules";
import { chatDeliveries } from "../pins";

// Chapter 0 — Prologue: "Intake". Rules scoped `{ min: 0 }` apply all game.

export const tasks: ObjectiveDef[] = [
  {
    id: "ch0.console",
    text: "Open the Executor Console",
    counter: { of: { flags: ["consoleOpened"] }, target: 1 },
  },
  {
    id: "ch0.desktop",
    text: "Catalog the Desktop folder",
    counter: { of: { flags: ["desktopCataloged"] }, target: 1 },
  },
  {
    id: "ch0.streamly",
    text: "Close the Streamly account",
    counter: { of: { closed: ["Streamly"] }, target: 1 },
  },
  {
    id: "ch0.photos",
    text: "Tag 5 photos Keep for Family",
    counter: { of: { keptPhotos: true }, target: 5 },
  },
];

/**
 * The prologue cannot end until these hold (see MustDo). Marcus's aside
 * about his February trip is a card much later; he says it in passing when
 * the photographs are kept, so every run has it before Chapter 1.
 */
export const mustDo: MustDo[] = chatDeliveries
  .filter((d) => d.fromChapter === 0)
  .map((d) => ({
    id: `ch0.line.${d.evidenceId}`,
    done: { said: d.evidenceId },
    line: d.evidenceId,
    note: "I feel like Marcus was in the middle of telling me something… maybe I should look at the chat again.",
  }));

/** The Notebook's first page before there is anything to deduce. */
export const notebookIntro = {
  title: "First day.",
  lines: [
    "Marcus says to catalog the Desktop, close Streamly, and keep five photographs for Wren’s mother. The Console has the work queue.",
  ],
  note: "Ordinary things matter too.",
};

export const rules = chapterRules(0, [
  {
    id: "ch0.notebookIntro",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch0.notebook" }],
  },
  {
    id: "ch0.caseFileOpened",
    when: { event: "appOpened", id: "Case File", chapter: { min: 0 } },
    if: { notFlag: "consoleOpened" },
    do: [{ setFlag: "consoleOpened" }],
  },
  {
    id: "ch0.consoleUsed",
    when: { event: "toolUsed", chapter: { min: 0 } },
    if: { notFlag: "consoleOpened" },
    do: [{ setFlag: "consoleOpened" }],
  },
  {
    id: "ch0.desktopCataloged",
    when: {
      event: "toolUsed",
      id: "Catalog",
      value: "Desktop",
      chapter: { min: 0 },
    },
    if: { notFlag: "desktopCataloged" },
    do: [{ setFlag: "desktopCataloged" }],
  },
  {
    id: "ch0.photosKept",
    when: { event: "fileTagged", value: "Keep for Family" },
    if: { tagged: "Keep for Family", min: 5 },
    once: true,
    do: [{ chat: "ch0.photosDone" }],
  },
  {
    // A run saved inside the prologue after its photographs were kept, but
    // before the aside was part of that exchange, hears it on its next tick.
    id: "ch0.asideCatchUp",
    when: { event: "timeInChapter" },
    if: {
      all: [
        { tagged: "Keep for Family", min: 5 },
        ...mustDo.map((m) => ({ not: m.done })),
      ],
    },
    do: mustDo.map((m) => ({ sayEvidence: m.line!, delay: 2 })),
  },
  {
    id: "ch0.queueDone",
    when: { event: "timeInChapter" },
    if: { all: [{ tasksDone: 0 }, ...mustDo.map((m) => m.done)] },
    do: [{ advanceChapter: true }],
  },
  {
    // The queue is done but the must-do list is not: the Notebook says why.
    id: "ch0.held",
    when: { event: "timeInChapter" },
    if: {
      all: [{ tasksDone: 0 }, { not: { all: mustDo.map((m) => m.done) } }],
    },
    once: true,
    do: [{ toast: CHAPTER_HELD_TOAST }],
  },
  {
    id: "ch0.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch0.nudge" }],
  },
  {
    // The Owen draft is visible from Chapter 1; opening it is remembered.
    id: "ch0.draftFound",
    when: { event: "fileOpened", id: "E_OWEN_DRAFT", chapter: { min: 0 } },
    if: { notFlag: "foundOwenDraft" },
    do: [{ setFlag: "foundOwenDraft" }],
  },
  {
    id: "ch0.vaultOpened",
    when: {
      event: "toolUsed",
      id: "Lockbox",
      value: "unlocked",
      chapter: { min: 0 },
    },
    if: { notFlag: "vaultUnlocked" },
    do: [{ setFlag: "vaultUnlocked" }, { toast: "Recovery tool unlocked." }],
  },
]);
