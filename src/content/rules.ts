// The declarative story rule format (BUILD_SPEC section 7, "Trigger system").
//
// Story beats live in src/content/chapters/chN.ts as `when / if / do` rules.
// The engine (src/engine/systems/rules.ts) matches every event on the bus
// against these tables and runs the actions. Components and store actions
// only report what the player did; they never decide what the story does.

import type { EndingId } from "./endings";
import { wallSeconds } from "./dates";
import { WIPE_TOTAL_SECONDS } from "../engine/systems/clock";
import { isAway } from "../engine/systems/watch";

/** Events on the trigger bus. The first nine are the spec's list. */
export type EventType =
  | "fileOpened"
  | "appOpened"
  | "searchRun"
  | "evidencePinned"
  | "deductionSolved"
  | "chatChoice"
  | "toolUsed"
  | "timeInChapter"
  | "settingChanged"
  // Engine events the rule tables also react to.
  | "chapterStarted"
  /** The chapter is about to change (id: the chapter that ends). */
  | "chapterEnded"
  | "flagSet"
  | "fileTagged"
  | "playback"
  | "reportSubmitted"
  | "finishAttempt"
  | "wipeStarted"
  | "toolLocked"
  // A file in My Files was given a new name (value: the new name's kind).
  | "fileRenamed"
  // The desktop clock was set by hand (value: "back", "ahead" or "auto").
  | "clockSet"
  // A recording's direction and speed were set in Waveline (id: the
  // recording, value: content/media.ts playbackMode).
  | "playbackSet";

export type GameEvent = {
  type: EventType;
  /** File, app, tool, deduction, flag or choice id. */
  id?: string;
  /** Search query, setting value, tag, tool detail. */
  value?: string;
  /** App a search or tag happened in. */
  app?: string;
  /** Seconds: chapter time for timeInChapter, position for playback. */
  seconds?: number;
  /** timeInChapter only: seconds since the player last made progress. */
  idle?: number;
};

/** Chapter scope: an exact chapter, or a range. */
export type ChapterScope = number | { min?: number; max?: number };

export type When = {
  event: EventType;
  /** Matches event.id (any of a list). */
  id?: string | string[];
  /** Never matches these ids. */
  notId?: string[];
  value?: string;
  app?: string;
  /** searchRun: case-insensitive substring of the query. */
  query?: string;
  /** timeInChapter: exact chapter second. */
  seconds?: number;
  /** timeInChapter: exact idle second. */
  idle?: number;
  /** playback: position reached at least this far. */
  atLeast?: number;
  /** Defaults to the chapter whose table declares the rule. */
  chapter?: ChapterScope;
};

/** Conditions over the game state. */
export type Condition =
  | { chapter: number }
  | { before: number }
  | { flag: string }
  | { notFlag: string }
  | { solved: string }
  | { pinned: string }
  | { opened: string }
  | { said: string }
  | { chose: string }
  | { closed: string }
  | { tagged: string; min: number }
  | { mounted: boolean }
  | { mountedFor: number }
  | { lockdown: boolean }
  /** The lockdown began at least this many seconds ago. */
  | { lockdownFor: number }
  | { tasksDone: number }
  | { count: Counter; min: number }
  | { wiping: boolean }
  /** The remote wipe is running and at least this many seconds in. */
  | { wipeElapsed: number }
  // The watched state (engine/systems/watch.ts).
  | { watched: boolean }
  /** Watched, and the light has been on at least this many seconds. */
  | { watchedFor: number }
  /** At least this many seconds since the last watch ended (or none yet). */
  | { watchRested: number }
  /** At least this many seconds into the current chapter. */
  | { chapterTime: number }
  /** The supervisor is away from his desk (engine/systems/watch.ts isAway). */
  | { away: boolean }
  /** The supervisor is not in the middle of a long scripted silence. */
  | { chatFree: true }
  /** The desktop clock shows a moment before this ISO date. */
  | { clockBefore: string }
  | { any: Condition[] }
  | { all: Condition[] }
  | { not: Condition };

export type Action =
  | { setFlag: string }
  | { clearFlag: string }
  | { unlockTool: string }
  | { revealFile: string }
  | { chat: string; vars?: Record<string, string> }
  | { sayEvidence: string; delay?: number }
  | { toast: string }
  | { setCorruption: number }
  | { ledBlink: number; hold?: number }
  | { playSetPiece: string }
  | { addObjective: ObjectiveDef }
  | { completeObjective: string }
  | { advanceChapter: true }
  | { startWipe: true }
  | { endGame: EndingId }
  // Story-state actions the chapter scripts need beyond the spec list.
  | { notebookNote: string }
  | { lockdown: true }
  | { readPriya: string }
  | { sfx: string }
  | { checkpoint: true }
  /** Start (or extend) the watched state for this many seconds. */
  | { watch: number }
  /**
   * The ghost cursor set piece (engine/systems/ghost.ts): it picks what it
   * goes for and starts, once per run.
   */
  | { ghostCursor: true }
  /**
   * The player opened something while watched (content/chapters/stealth.ts):
   * the item the event names gets these consequences, once per opening.
   */
  | { caught: Caught };

/** What being seen opening something costs (content/chapters/stealth.ts). */
export type Caught = {
  /** Lock the opened item for this many seconds. */
  relock?: number;
  /** Bring the lockdown's next steps this many seconds closer. */
  hurryLockdown?: number;
  /** Take `by` seconds off the remote wipe, never leaving less than `floor`. */
  shortenWipe?: { by: number; floor: number };
  /**
   * The supervisor's line, one per time in the chapter; the last one
   * repeats after that.
   */
  beats: readonly string[];
};

export type Rule = {
  /** Unique, stable id; shown in the debug trigger log. */
  id: string;
  when: When;
  if?: Condition;
  do: Action[];
  /** Fire at most once per run. */
  once?: boolean;
};

/** The parts of the game state a condition can read. */
export type RuleState = {
  chapter: number;
  flags: readonly string[];
  deductionsSolved: readonly string[];
  evidence: readonly string[];
  openedFiles: Readonly<Record<string, number>>;
  chatLog: readonly {
    who?: string;
    evidenceId?: string;
    at?: number;
    holdAfter?: number;
  }[];
  chatChoices: readonly string[];
  closedAccounts: readonly string[];
  tags: Readonly<Record<string, string>>;
  mounted: boolean;
  mountSeconds: number;
  lockdownAt: number | null;
  objectivesDone: readonly string[];
  extraObjectives: readonly ObjectiveDef[];
  photosTagged: readonly string[];
  wipeSeconds?: number | null;
  playtimeSeconds?: number;
  chapterSeconds?: number;
  /** Play second the watched state ends (0: never watched). */
  watchedUntil?: number;
  /** Play second the current (or last) watched state began. */
  watchedFrom?: number;
  /** Seconds the desktop clock is set away from the true time. */
  osClockOffset?: number;
  /** ISO time the desktop clock would show with no offset. */
  inGameClock?: string;
};

/** Seconds of margin kept around a long scripted chat silence. */
const CHAT_HOLD_MARGIN = 30;

/**
 * Something countable in the game state, for task counters such as
 * "Catalog 10 photographs 4/10".
 */
export type Counter =
  /** How many of these items have been opened. */
  | { opened: readonly string[] }
  /**
   * How many of these groups have had any one item opened. A group is one
   * thing to review in any form, e.g. an episode: its recording or any of
   * its transcripts.
   */
  | { openedAny: readonly (readonly string[])[] }
  /** How many of these accounts are closed. */
  | { closed: readonly string[] }
  /** How many of these flags are set. */
  | { flags: readonly string[] }
  /** How many of these items carry a tag (a specific tag, or any). */
  | { tagged: readonly string[]; tag?: string }
  /** How many of these items were opened or tagged. */
  | { seen: readonly string[] }
  /** Photographs kept for the family. */
  | { keptPhotos: true };

export function countOf(c: Counter, s: RuleState): number {
  if ("keptPhotos" in c) return s.photosTagged.length;
  if ("openedAny" in c)
    return c.openedAny.filter((group) =>
      group.some((id) => id in s.openedFiles),
    ).length;
  if ("opened" in c) return c.opened.filter((id) => id in s.openedFiles).length;
  if ("closed" in c)
    return c.closed.filter((a) => s.closedAccounts.includes(a)).length;
  if ("flags" in c) return c.flags.filter((f) => s.flags.includes(f)).length;
  if ("seen" in c)
    return c.seen.filter((id) => id in s.openedFiles || id in s.tags).length;
  return c.tagged.filter((id) =>
    c.tag === undefined ? id in s.tags : s.tags[id] === c.tag,
  ).length;
}

/**
 * One of Marcus's surface tasks. Every task has a completion counter; a task
 * is done when the counter reaches its target (or `doneWhen` holds, or a rule
 * completed it).
 */
export type ObjectiveDef = {
  id: string;
  text: string;
  counter: { of: Counter; target: number };
  doneWhen?: Condition;
};

/**
 * One item of a chapter's hidden must-do list. A chapter with deductions ends
 * only when its last page is solved AND every must-do item holds, so nothing
 * a later chapter needs can be skipped. While the last page is solved and an
 * item is still missing, the Notebook shows its `note`: a line in the
 * player's own voice that points at an app, never at a file.
 */
export type MustDo = {
  id: string;
  /**
   * Done when this holds. Only `said`, `opened`, `flag`, `solved` and `any`
   * of those are used, so Chapter Select can replay them (startAtChapter.ts).
   */
  done: Condition;
  note: string;
  /**
   * A required supervisor line (evidence id). It must be in the chat log; a
   * line already scheduled is on its way, so its note stays hidden.
   */
  line?: string;
  /**
   * What Chapter Select replays before `done` is made to hold, when a
   * player meets the item through the supervisor (his lines, in order).
   */
  replay?: Action[];
};

/** Shown when a chapter's work is done but its must-do list is not. */
export const CHAPTER_HELD_TOAST =
  "Something still doesn’t add up. Check your Notebook.";

/** Surface tasks per chapter; set by the chapter tables (see chapters/index.ts). */
let taskTable: (chapter: number) => ObjectiveDef[] = () => [];
export function registerTasks(fn: (chapter: number) => ObjectiveDef[]) {
  taskTable = fn;
}

/** Marcus's queue for a chapter, including objectives added by rules. */
export function objectivesFor(s: RuleState, chapter = s.chapter) {
  return [
    ...taskTable(chapter),
    ...(chapter === s.chapter ? s.extraObjectives : []),
  ];
}

export function objectiveDone(o: ObjectiveDef, s: RuleState) {
  return (
    s.objectivesDone.includes(o.id) ||
    (!!o.doneWhen && meets(o.doneWhen, s)) ||
    countOf(o.counter.of, s) >= o.counter.target
  );
}

/** The live counter for a task, e.g. { have: 12, target: 40 }. */
export function objectiveProgress(o: ObjectiveDef, s: RuleState) {
  const target = o.counter.target;
  const have = objectiveDone(o, s)
    ? target
    : Math.min(target, countOf(o.counter.of, s));
  return { have, target, label: `${have}/${target}` };
}

export function meets(c: Condition | undefined, s: RuleState): boolean {
  if (!c) return true;
  if ("all" in c) return c.all.every((x) => meets(x, s));
  if ("any" in c) return c.any.some((x) => meets(x, s));
  if ("not" in c) return !meets(c.not, s);
  if ("chapter" in c) return s.chapter >= c.chapter;
  if ("before" in c) return s.chapter < c.before;
  if ("flag" in c) return s.flags.includes(c.flag);
  if ("notFlag" in c) return !s.flags.includes(c.notFlag);
  if ("solved" in c) return s.deductionsSolved.includes(c.solved);
  if ("pinned" in c) return s.evidence.includes(c.pinned);
  if ("opened" in c) return c.opened in s.openedFiles;
  if ("said" in c) return s.chatLog.some((m) => m.evidenceId === c.said);
  if ("chose" in c) return s.chatChoices.includes(c.chose);
  if ("closed" in c) return s.closedAccounts.includes(c.closed);
  if ("tagged" in c)
    return c.tagged === "Keep for Family"
      ? s.photosTagged.length >= c.min
      : Object.values(s.tags).filter((t) => t === c.tagged).length >= c.min;
  if ("mountedFor" in c) return s.mounted && s.mountSeconds >= c.mountedFor;
  if ("mounted" in c) return s.mounted === c.mounted;
  if ("lockdown" in c) return (s.lockdownAt !== null) === c.lockdown;
  if ("lockdownFor" in c)
    return (
      s.lockdownAt !== null &&
      (s.playtimeSeconds ?? 0) - s.lockdownAt >= c.lockdownFor
    );
  if ("count" in c) return countOf(c.count, s) >= c.min;
  if ("wiping" in c) return (s.wipeSeconds != null) === c.wiping;
  if ("wipeElapsed" in c)
    return (
      s.wipeSeconds != null && WIPE_TOTAL_SECONDS - s.wipeSeconds >= c.wipeElapsed
    );
  const now = s.playtimeSeconds ?? 0;
  if ("watched" in c) return (now < (s.watchedUntil ?? 0)) === c.watched;
  if ("watchedFor" in c)
    return (
      now < (s.watchedUntil ?? 0) && now - (s.watchedFrom ?? 0) >= c.watchedFor
    );
  if ("watchRested" in c)
    return !s.watchedUntil || now >= s.watchedUntil + c.watchRested;
  if ("chapterTime" in c) return (s.chapterSeconds ?? 0) >= c.chapterTime;
  if ("away" in c)
    return isAway({ ...s, playtimeSeconds: now }) === c.away;
  if ("chatFree" in c)
    return !s.chatLog.some(
      (m) =>
        !!m.holdAfter &&
        (m.at ?? 0) + m.holdAfter / 1000 + CHAT_HOLD_MARGIN > now,
    );
  if ("clockBefore" in c)
    return (
      !!s.inGameClock &&
      wallSeconds(s.inGameClock) + (s.osClockOffset ?? 0) <
        wallSeconds(c.clockBefore)
    );
  if ("tasksDone" in c) {
    const tasks = objectivesFor(s, c.tasksDone);
    return tasks.length > 0 && tasks.every((o) => objectiveDone(o, s));
  }
  return false;
}

function inScope(scope: ChapterScope, chapter: number) {
  if (typeof scope === "number") return chapter === scope;
  return chapter >= (scope.min ?? 0) && chapter <= (scope.max ?? Infinity);
}

/** Does `rule` react to `event` in `chapter`? (Conditions are checked separately.) */
export function matches(rule: Rule, event: GameEvent, chapter: number) {
  const w = rule.when;
  if (w.event !== event.type) return false;
  if (w.chapter !== undefined && !inScope(w.chapter, chapter)) return false;
  if (w.id !== undefined) {
    const ids = Array.isArray(w.id) ? w.id : [w.id];
    if (!ids.includes(event.id ?? "")) return false;
  }
  if (w.notId?.includes(event.id ?? "")) return false;
  if (w.value !== undefined && w.value !== event.value) return false;
  // A recording played backwards has not reached any point of what it says:
  // only a rule that asks for that playback mode hears it.
  if (
    w.value === undefined &&
    event.type === "playback" &&
    event.value?.startsWith("reverse")
  )
    return false;
  if (w.app !== undefined && w.app !== event.app) return false;
  if (
    w.query !== undefined &&
    !(event.value ?? "").toLowerCase().includes(w.query.toLowerCase())
  )
    return false;
  if (w.seconds !== undefined && w.seconds !== event.seconds) return false;
  if (w.idle !== undefined && w.idle !== event.idle) return false;
  if (w.atLeast !== undefined && (event.seconds ?? -1) < w.atLeast)
    return false;
  return true;
}

/** Declare a chapter's table: rules default to that chapter only. */
export function chapterRules(chapter: number, rules: Rule[]): Rule[] {
  return rules.map((r) => ({
    ...r,
    when: { chapter, ...r.when },
  }));
}

/**
 * Something that sends the player to a desktop puzzle (audit/ROUND15_PLAN.md,
 * "Puzzle hook rule").
 */
export type PuzzleHook =
  /** One of Marcus's surface tasks; it joins the chapter's queue. */
  | { task: ObjectiveDef }
  /** A new-item dot, by its mark key (content/news.ts). */
  | { dot: string }
  /** A note of Wren's that points at it (content item id). */
  | { note: string };

/**
 * A desktop puzzle that is not a deduction page. Every one declares the
 * three parts of the puzzle hook rule:
 *   1. `hooks`: what sends the player there;
 *   2. `question`: an open Notebook question from the moment the player
 *      meets the puzzle (`met`) until it is solved (`solved`), then the
 *      `answer` in the player's voice;
 *   3. `payoff`: the item solving it brings out, and the deduction page of
 *      the same chapter that item helps with.
 * Its must-do item and three-tier Professor hint ride along, so the Notebook,
 * the chapter gate and the surface tasks all read from this one record.
 */
export type DesktopPuzzle = {
  id: string;
  chapter: number;
  hooks: readonly PuzzleHook[];
  question: string;
  met: Condition;
  solved: Condition;
  answer: string;
  payoff: { item: string; feeds: string };
  mustDo: MustDo;
  hints: readonly [string, string, string];
  /** When the Professor's hint shows (besides a chapter held on `mustDo`). */
  hintOpen: Condition;
};

/** The surface tasks a chapter's puzzles add to Marcus's queue. */
export const puzzleTasks = (puzzles: readonly DesktopPuzzle[]) =>
  puzzles.flatMap((p) =>
    p.hooks.flatMap((h) => ("task" in h ? [h.task] : [])),
  );

/** Where a puzzle's Notebook question stands for this state, if it shows. */
export function puzzleQuestionState(
  p: DesktopPuzzle,
  s: RuleState,
): "open" | "answered" | null {
  if (s.chapter < p.chapter) return null;
  if (meets(p.solved, s)) return s.chapter === p.chapter ? "answered" : null;
  return meets(p.met, s) ? "open" : null;
}
