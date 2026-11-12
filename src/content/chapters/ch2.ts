import {
  chapterRules,
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleTasks,
  Rule,
} from "../rules";
import { chatDeliveries } from "../pins";
import { episodeMaterials, relayThreads } from "./taskLists";
import { revealedFlag } from "../index";
import { laptopNote, MISNAMED_FILE, MISNAMED_RECORDING } from "../recovered";

// Chapter 2 — "Dead Air".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch2.episodes",
    text: "Review Episodes 1–4 rough cuts",
    // Each episode counts once its recording or its transcript is opened.
    counter: { of: { openedAny: episodeMaterials(1, 4) }, target: 4 },
  },
  {
    id: "ch2.threads",
    text: "Tag each Relay thread",
    counter: { of: { tagged: relayThreads }, target: relayThreads.length },
  },
];

/**
 * The chapter cannot end until these hold (see MustDo). The supervisor line
 * a later chapter needs as a card is earned here, by reading or listening to
 * the episode it comments on.
 */
export const mustDo: MustDo[] = chatDeliveries
  .filter((d) => d.fromChapter === 2 && !d.reply)
  .map((d) => ({
    id: `ch2.line.${d.evidenceId}`,
    done: { said: d.evidenceId },
    line: d.evidenceId,
    note: "I feel like I’m missing something from that podcast… maybe I should go back to Waveline.",
  }));

/**
 * A voice memo saved under a text file's name (content/recovered.ts). It
 * reads as noise in a viewer; renamed with an audio ending in My Files it
 * opens as the recording, which then shows in Waveline.
 */
export const MISNAMED_SOLVED = revealedFlag(MISNAMED_RECORDING);
export const MISNAMED_SEEN_NOTE =
  "That memo in My Files is far too big to be a few lines of text… it reads like a recording that got the wrong name.";
/** Professor's hints once the memo has been opened as text (Notebook). */
export const MISNAMED_HINT = "ch2.misnamed";
export const misnamedHints: readonly [string, string, string] = [
  "Professor is curled up in My Files, in Music, Voice Memos, next to the memo that won’t read.",
  "Compare that memo’s Properties with the other voice memos there: its size, and how its name ends. Wren’s list of the laptop’s habits in Notes explains it.",
  "In My Files, right-click the memo and choose Rename (or press F2). Give it the same ending as the other voice memos, then open it.",
];
export const misnamedHintOpen: Condition = {
  all: [
    { chapter: 2 },
    { opened: MISNAMED_FILE },
    { notFlag: MISNAMED_SOLVED },
  ],
};

/** The memo as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const misnamedPuzzle: DesktopPuzzle = {
  id: MISNAMED_HINT,
  chapter: 2,
  hooks: [
    {
      task: {
        id: "ch2.voiceMemos",
        text: "Check Voice Memos in My Files for damaged files",
        counter: { of: { opened: [MISNAMED_FILE] }, target: 1 },
        doneWhen: { flag: MISNAMED_SOLVED },
      },
    },
    { note: laptopNote.id },
  ],
  question: "Why won’t that voice memo open properly?",
  met: { opened: MISNAMED_FILE },
  solved: { flag: MISNAMED_SOLVED },
  answer:
    "It was a recording saved under the wrong name. Wren talks about Devan in it… she wasn’t sure he sent those messages either. I should check when they were really sent.",
  payoff: { item: MISNAMED_RECORDING, feeds: "D2.1" },
  mustDo: {
    id: "ch2.misnamed",
    done: { flag: MISNAMED_SOLVED },
    note: "There was a memo in My Files that wouldn’t read like text. I should go back and look at it properly.",
  },
  hints: misnamedHints,
  hintOpen: misnamedHintOpen,
};
export const puzzles: DesktopPuzzle[] = [misnamedPuzzle];
tasks.push(...puzzleTasks(puzzles));
mustDo.push(...puzzles.map((p) => p.mustDo));

/** Timed supervisor lines (see pins.ts): opening a file schedules, playback sends. */
const deliveryRules: Rule[] = chatDeliveries.flatMap((d) => [
  ...(d.onOpen
    ? [
        {
          id: `delivery.${d.evidenceId}.open`,
          when: {
            event: "fileOpened" as const,
            id: d.onOpen,
            chapter: { min: d.fromChapter },
          },
          if: { not: { said: d.evidenceId } },
          do: [{ sayEvidence: d.evidenceId, delay: d.delay ?? 0 }],
        },
      ]
    : []),
  ...(d.playback
    ? [
        {
          id: `delivery.${d.evidenceId}.playback`,
          when: {
            event: "playback" as const,
            id: d.playback.file,
            atLeast: d.playback.at,
            chapter: { min: d.fromChapter },
          },
          if: { not: { said: d.evidenceId } },
          do: [{ sayEvidence: d.evidenceId }],
        },
      ]
    : []),
]);

export const rules = chapterRules(2, [
  {
    id: "ch2.greeting",
    when: { event: "chapterStarted" },
    do: [
      { toast: "Season 2 audio indexing complete." },
      { chat: "ch2.greeting" },
    ],
  },
  {
    // A one-frame flicker at every chapter change from here on.
    id: "ch2.flicker",
    when: { event: "chapterStarted", chapter: { min: 2 } },
    do: [{ playSetPiece: "flicker" }],
  },
  {
    // Tagging any message thread earns the Metadata Inspector.
    id: "ch2.threadTagged",
    when: { event: "fileTagged", app: "Relay", chapter: { min: 2 } },
    if: { notFlag: "threadTagged" },
    do: [
      { setFlag: "threadTagged" },
      { sfx: "unlock" },
      { chat: "ch2.metadata" },
    ],
  },
  {
    id: "ch2.devanFlagged",
    when: {
      event: "fileTagged",
      id: "Devan",
      value: "Sensitive",
      chapter: { min: 0 },
    },
    if: { notFlag: "flaggedDevan" },
    do: [{ setFlag: "flaggedDevan" }],
  },
  {
    id: "ch2.devanPush",
    when: {
      event: "fileOpened",
      id: ["E_DEVAN_THREAT", "E_WREN_0304"],
      chapter: { min: 2, max: 4 },
    },
    once: true,
    do: [{ chat: "ch2.devan" }],
  },
  ...deliveryRules,
  {
    id: "ch2.misnamedSeen",
    when: { event: "fileOpened", id: MISNAMED_FILE, chapter: { min: 2 } },
    once: true,
    if: { notFlag: MISNAMED_SOLVED },
    do: [{ chat: "ch2.misnamed" }, { notebookNote: MISNAMED_SEEN_NOTE }],
  },
  {
    id: "ch2.misnamedRenamed",
    when: {
      event: "fileRenamed",
      id: MISNAMED_FILE,
      value: "audio",
      chapter: { min: 2 },
    },
    if: { notFlag: MISNAMED_SOLVED },
    do: [{ revealFile: MISNAMED_RECORDING }, { sfx: "recovered" }],
  },
  {
    id: "ch2.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch2.nudge" }],
  },
]);
