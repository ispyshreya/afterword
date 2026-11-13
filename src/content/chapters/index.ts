import * as ch0 from "./ch0";
import * as ch1 from "./ch1";
import * as ch2 from "./ch2";
import * as ch3 from "./ch3";
import * as ch4 from "./ch4";
import * as ch5 from "./ch5";
import * as ch6 from "./ch6";
import * as ch7 from "./ch7";
import {
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleQuestionState,
  registerTasks,
  Rule,
  RuleState,
} from "../rules";
import { deductions } from "../deductions";
import { stealthRules } from "./stealth";
import { stingRules } from "../chapterStings";

/**
 * Chapter data: names, corruption, tools, Marcus's queue, and the story rule
 * tables. Each chapter's beats are in ./chN.ts; the engine runs them.
 */
const chapters = [ch0, ch1, ch2, ch3, ch4, ch5, ch6, ch7];

/** The one list of chapter names. */
export const chapterNames = [
  "Intake",
  "Inventory",
  "Dead Air",
  "Ghost in the Machine",
  "The Lantern Girl",
  "Undertow",
  "Executor",
  "TIDEPOOL",
];
export const chapterTitle = (chapter: number) =>
  `Chapter ${chapter} — ${chapterNames[chapter]}`;

export const corruptionLevels = [0, 0, 1, 2, 3, 3, 4, 5];

/**
 * The Notebook while a solved chapter rests a moment before it ends (it only
 * waits for something already on its way; see engine/state/progression).
 */
export const SETTLING_NOTE = "Just finishing my notes";

/** Chapters where an emptied work queue can leave a Notebook page open. */
export const QUEUE_CLEAR_CHAPTERS = [1, 2, 3, 4, 5, 6];
/** The chat beat Marcus sends when the queue empties (content/chat/chN.ts). */
export const queueClearBeat = (chapter: number) => `ch${chapter}.queueClear`;
/**
 * The Notebook's handwritten answer to that line, in the player's voice. It
 * shows while the chapter still has an open page (engine/state/progression).
 */
export const QUEUE_CLEAR_NOTE = "…but what about the things that don’t fit?";
/**
 * Chapters 1-6: once Marcus's queue is empty and a page is still unsolved,
 * Marcus says so in the chat (once per chapter), which points the player
 * back at the Notebook. The rule ids are those of the earlier toast, so a
 * run that already had its nudge in a chapter is not nudged again.
 */
const queueClearRules: Rule[] = QUEUE_CLEAR_CHAPTERS.map((c) => ({
  id: `ch${c}.queueClear`,
  when: { event: "timeInChapter", chapter: c },
  if: {
    all: [
      { tasksDone: c },
      {
        not: {
          all: deductions
            .filter((d) => d.chapter === c)
            .map((d) => ({ solved: d.id })),
        },
      },
    ],
  },
  once: true,
  do: [{ chat: queueClearBeat(c) }],
}));

/** Every story rule, in chapter order. */
export const storyRules: Rule[] = [
  ...chapters.flatMap((c) => c.rules),
  ...queueClearRules,
  // The watched desktop from Chapter 4 on, after every chapter's own beats.
  ...stealthRules,
  ...stingRules,
];

/**
 * Files a chapter brings out as it starts (its `chapterStarted` rules'
 * `revealFile` actions). A save made inside or after that chapter before
 * such a file existed gets it on load (engine/state/progression.ts).
 */
export const startReveals = (chapter: number): string[] =>
  chapters[chapter]?.rules
    .filter(
      (r) => r.when.event === "chapterStarted" && r.when.chapter === chapter,
    )
    .flatMap((r) =>
      r.do.flatMap((a) => ("revealFile" in a ? [a.revealFile] : [])),
    ) ?? [];

/** Marcus's surface tasks per chapter. */
export const chapterTasks = (chapter: number): ObjectiveDef[] =>
  chapters[chapter]?.tasks ?? [];
registerTasks(chapterTasks);
/** Each chapter's hidden must-do list (see MustDo in ../rules). */
export const mustDoFor = (chapter: number): readonly MustDo[] => {
  const c = chapters[chapter] as { mustDo?: readonly MustDo[] } | undefined;
  return c?.mustDo ?? [];
};
/** Task text only, by chapter. */
export const surfaceTasks = chapters.map((c) => c.tasks.map((t) => t.text));

/**
 * Professor's three-tier hints for the desktop puzzles that are not
 * deduction pages. Each shows in the Notebook while `open` holds, or while
 * its chapter is held on its must-do item.
 */
export type PuzzleHint = {
  id: string;
  hints: readonly [string, string, string];
  open: Condition;
  /** The must-do item the puzzle completes. */
  mustDo: string;
};
/**
 * Every desktop puzzle, in chapter order. A chapter declares its own in
 * `puzzles` (see DesktopPuzzle in ../rules): hook, Notebook question and
 * payoff, plus its must-do item and hints.
 */
export const desktopPuzzles: readonly DesktopPuzzle[] = chapters.flatMap(
  (c) => (c as { puzzles?: readonly DesktopPuzzle[] }).puzzles ?? [],
);
/** The puzzles whose Notebook question shows now, and how it stands. */
export const puzzleQuestions = (s: RuleState) =>
  desktopPuzzles.flatMap((p) => {
    const state = puzzleQuestionState(p, s);
    return state ? [{ puzzle: p, state }] : [];
  });

const fromPuzzle = (p: DesktopPuzzle): PuzzleHint => ({
  id: p.id,
  hints: p.hints,
  open: p.hintOpen,
  mustDo: p.mustDo.id,
});
export const puzzleHints: PuzzleHint[] = [
  ...desktopPuzzles.filter((p) => p.chapter < 3).map(fromPuzzle),
  {
    id: ch3.WATCH_HINT,
    hints: ch3.watchHints,
    open: ch3.watchHintOpen,
    mustDo: "ch3.watchNoticed",
  },
  ...desktopPuzzles.filter((p) => p.chapter >= 3).map(fromPuzzle),
];

/** The Notebook's page for chapters without deductions. */
export { TIDEPOOL_HINT, tidepoolHints } from "./ch7";
export type NotebookIntro = { title: string; lines: string[]; note?: string };
export const notebookIntro = (chapter: number): NotebookIntro | null =>
  chapter === 0 ? ch0.notebookIntro : chapter === 7 ? ch7.notebookIntro : null;

/** Console tools and the chapter each arrives in. */
export const toolUnlocks: Record<string, number> = {
  Catalog: 0,
  Tag: 0,
  "Close Account": 0,
  "Vault Hint Reader": 1,
  Recovery: 1,
  "Metadata Inspector": 2,
  "Process & Log Viewer": 3,
  "Show Hidden": 4,
  Decryptor: 5,
  "Incident Report": 5,
};

/** Extra conditions before an unlocked tool can be used. */
export const toolRequirements: Record<string, Condition> = {
  // Handed over when the first message thread is tagged.
  "Metadata Inspector": { any: [{ flag: "threadTagged" }, { chapter: 3 }] },
  Recovery: { flag: "vaultUnlocked" },
  Decryptor: { solved: "D5.1" },
};

/** Tools that are only granted once their requirement holds. */
export const toolGrantedOnlyWhenReady = ["Decryptor"];

/** Order in which the lockdown takes tools away. */
export const lockdownOrder = [
  "Metadata Inspector",
  "Decryptor",
  "Recovery",
  "Process & Log Viewer",
  "Show Hidden",
  "Catalog",
];

/** The chapter whose start is kept as a checkpoint (the false ending returns here). */
export const CHECKPOINT_CHAPTER = 5;

/** Progress flags a normal run earns during each chapter (Chapter Select seeds these). */
export const flagsEarnedIn: Record<number, string[]> = {
  0: ["consoleOpened", "desktopCataloged", "catalog_Desktop"],
  1: ["vaultUnlocked", "recovered"],
  2: ["threadTagged"],
  4: ["showHidden"],
  5: ["sessionDecrypted"],
};

/** Prologue tasks a normal run completes: one account and five photos. */
export const prologueAccounts = ["Streamly"];
export const PROLOGUE_PHOTOS = 5;

/** Music for the desktop. */
export function musicFor(s: {
  chapter: number;
  ending: string | null;
  wipeSeconds: number | null;
}) {
  if (s.ending === "C" || s.ending === "D") return "The Lantern" as const;
  if (s.wipeSeconds !== null) return "Wipe" as const;
  if (s.chapter === 7) return "TIDEPOOL" as const;
  if (s.chapter === 6) return "Executor" as const;
  if (s.chapter >= 3) return "Undertow" as const;
  return "Low Tide" as const;
}

/**
 * Story gates that UI needs to ask about. Components check these by name
 * instead of comparing chapter numbers or flags themselves.
 */
export const gates = {
  /** Wren's files on the Desktop in the last chapter. */
  listenerOnDesktop: { all: [{ chapter: 7 }, { flag: "listenerAppeared" }] },
  /** The encrypted volume shows up in the start menu. */
  tidepoolInStartMenu: { chapter: 7 },
  /** The secret device panel behind the console mascot. */
  thisDevice: { chapter: 7 },
  /** Mounting the encrypted volume. */
  mountVolume: { chapter: 7 },
  /**
   * Any of the final actions (hand over, tip, send). They belong to the
   * remote wipe: the climax can't be skipped by acting before it starts.
   */
  finalActions: { all: [{ chapter: 7 }, { mounted: true }, { wiping: true }] },
  /** Close Account lists the account with no saved login (content/accounts). */
  accountReset: { chapter: 1 },
  /** Console status line after permissions change. */
  permissionsUpdated: { chapter: 6 },
  /** The locked note shows in Notes until decrypted. */
  lockedSessionNote: {
    all: [{ chapter: 5 }, { notFlag: "sessionDecrypted" }],
  },
  /** The comment on the last day-count row. */
  dayCountComment: { chapter: 3 },
  /** Waveline's spectrogram view. */
  spectrogram: { chapter: 2 },
  /** The Show hidden toggle in My Files. */
  showHiddenToggle: { chapter: 4 },
  /** Hidden files are listed in My Files. */
  hiddenFilesShown: { flag: "showHidden" },
  /** The Recycle Bin has been restored. */
  binRestored: { flag: "recovered" },
  /** Lockbox is open. */
  vaultOpen: { flag: "vaultUnlocked" },
  /** The locked note is decrypted. */
  sessionOpen: { flag: "sessionDecrypted" },
} satisfies Record<string, Condition>;
export type Gate = keyof typeof gates;
