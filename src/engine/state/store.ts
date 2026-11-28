import { clockLabel } from "../../content/dates";
import { useRef, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { canon } from "../../content/canon";
import { conditionalShotIds } from "../../content/cutscenes";
import {
  deductions,
  checkDeduction,
  WRONG_SOLVES_BEFORE_PAUSE,
  SOLVE_PAUSE_SECONDS,
} from "../../content/deductions";
import {
  CHECKPOINT_CHAPTER,
  corruptionLevels,
  gates,
} from "../../content/chapters";
import {
  Action,
  Caught,
  CHAPTER_HELD_TOAST,
  GameEvent,
  meets,
  ObjectiveDef,
  objectivesFor,
  objectiveDone,
  objectiveProgress,
} from "../../content/rules";
import {
  availableChoices,
  beatById,
  fillLine,
  Line,
  Pace,
} from "../../content/chat";
import {
  isToolAvailable,
  toolsForChapter,
  toolsLockingAt,
  toolsLockingWithin,
  LOCKDOWN_DONE_SECONDS,
} from "../systems/tools";
import { evidenceById } from "../../content/evidence";
import { deletedBatch, deletedById } from "../../content/recycle";
import { contentById, revealedFlag, tagTargetApp } from "../../content";
import {
  NIGHT_IN_ORDER,
  NIGHT_TOOL,
  NIGHT_VALUE,
  savedString,
  stringState,
  tieTo,
} from "../../content/corkboard";
import {
  MAX_PINS,
  PinCard,
  chatIndex,
  chatLineEvidence,
  chatClock,
  toPinCard,
} from "../../content/pins";
import { ContentItem } from "../../content/types";
import { EndingId, chooseEnding, sendRefusal } from "../../content/endings";
import { audio } from "../audio/AudioEngine";
import { triggers } from "../systems/triggers";
import { gameClock, WIPE_TOTAL_SECONDS } from "../systems/clock";
import { runRules, RuleHost } from "../systems/rules";
import { isAway } from "../systems/watch";
import { readSaves, writeSave, decodeSave } from "./saves";
import { chapterStartState } from "./startAtChapter";
import {
  chapterHeld,
  chapterSettling,
  readyToAdvance,
  repairMissingLines,
  repairStartReveals,
  settledPending,
} from "./progression";
import { withoutRetiredIds } from "./retiredIds";
import {
  currentSave,
  restoredVersion,
  saveOf,
  VERSIONS_TOOL,
  versionKey,
  versionsOf,
} from "../../content/versions";
import {
  GHOST_NAME,
  GHOST_WATCH_SECONDS,
  GhostRecord,
  GhostStep,
  ghostTarget,
  savedGhost,
} from "../systems/ghost";
import { fileNameOf } from "../../content/filesystem";
import { GHOST_GONE } from "../../content/chapters/ch6";
import {
  appNewsFrom,
  clearApp,
  clearOpened,
  nextAppNews,
} from "../../content/news";

/** Files vanish from the wipe in a batch every this many seconds. */
const WIPE_BATCH_SECONDS = 20;
/** Each batch of the wipe: a dry tick that drops in pitch, and a crumple. */
function wipeBatchSound(remaining: number) {
  const elapsed = WIPE_TOTAL_SECONDS - remaining;
  if (elapsed <= 0 || elapsed % WIPE_BATCH_SECONDS !== 0) return;
  audio.sfx("wipe", { progress: elapsed / WIPE_TOTAL_SECONDS });
  audio.sfx("deleted");
}
export type Settings = {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
  voice: number;
  textSize: number;
  transcriptSpeed: string;
  reduceMotion: boolean;
  reduceFlashing: boolean;
  crt: boolean;
  fullscreen: boolean;
  /** The boot sequence has played once; from now on it can be skipped. */
  bootSeen: boolean;
  /**
   * Opt-in offline playtest log (engine/systems/playtest.ts). Off by
   * default; settings files from before it existed load with it off.
   */
  playtestLog: boolean;
  /**
   * Waveline's episode pictures panel is open (its Hide/Show button).
   * Settings files from before it existed load with it open.
   */
  episodeVisuals: boolean;
};
export const defaultSettings: Settings = {
  master: 60,
  music: 32,
  sfx: 55,
  ambience: 30,
  voice: 45,
  textSize: 100,
  transcriptSpeed: "normal",
  reduceMotion: false,
  reduceFlashing: false,
  crt: false,
  fullscreen: false,
  bootSeen: false,
  playtestLog: false,
  episodeVisuals: true,
};
export type ChatMessage = {
  who: "Marcus" | "You";
  text: string;
  chapter: number;
  at: number;
  /** Set when this bubble is itself a piece of evidence. */
  evidenceId?: string;
  /** How the line is delivered (typing indicator, silences). */
  pace?: Pace[];
  /** Milliseconds of enforced silence after the line. */
  holdAfter?: number;
  /** A typing indicator with nothing sent: never shown as a bubble. */
  ghost?: boolean;
};
export type GameData = {
  chapter: number;
  chapterSeconds: number;
  flags: string[];
  toolsUnlocked: string[];
  openedFiles: Record<string, number>;
  evidence: string[];
  deductionsSolved: string[];
  attempts: Record<string, number>;
  chatLog: ChatMessage[];
  corruption: number;
  endingsSeen: EndingId[];
  /** Endings reached without asking Professor; kept across runs like endingsSeen. */
  noHintEndings: EndingId[];
  /**
   * Run-dependent cutscene shots the player got when each ending was first
   * reached (shot ids); the gallery replay plays exactly those. Absent for
   * endings seen before this was recorded: they replay the shared shots.
   */
  endingShots: Partial<Record<EndingId, string[]>>;
  playtimeSeconds: number;
  inGameClock: string;
  priyaNotes: string[];
  killedOwnAfterglow: boolean;
  mounted: boolean;
  mountSeconds: number;
  wipeSeconds: number | null;
  ending: EndingId | null;
  started: boolean;
  photosTagged: string[];
  closedAccounts: string[];
  tags: Record<string, string>;
  settings: Settings;
  hintsUsed: number;
  /** Deduction id -> the highest hint tier shown so far. */
  hintTiers: Record<string, number>;
  lockdownAt: number | null;
  notebookNotes: string[];
  /** Snapshots of pinned items that are not authored content (chat bubbles, log rows). */
  pinCards: Record<string, PinCard>;
  /** Evidence chat lines scheduled for delivery, due in play seconds. */
  pendingChats: { id: string; due: number }[];
  /** Deduction id -> play second when the solve pause ends. */
  cooldowns: Record<string, number>;
  /** "main" is the player's assignment; "select" is a Chapter Select run with its own save slots. */
  run: RunKind;
  /** Set when this run reached an ending; a finished run never resumes. */
  completedWith: EndingId | null;
  /** Chat replies already given, as `<beat>.<choice>`. */
  chatChoices: string[];
  /** Scripted chat beats that have offered replies, oldest first. */
  openBeats: string[];
  /** Rules marked `once` that have fired. */
  firedRules: string[];
  /** Objectives completed by rules. */
  objectivesDone: string[];
  /** Objectives added by rules during the current chapter. */
  extraObjectives: ObjectiveDef[];
  /** Play second of the player's last progress (pin, solve, new chapter). */
  lastProgressAt: number;
  /** Recycle Bin entries restored to their folders, one by one or all at once. */
  restoredFiles: string[];
  /**
   * "New" marks not yet opened (content/news.ts): things that appeared
   * while the player was here. Saves from before marks existed have none.
   */
  fresh: string[];
  /**
   * Apps whose icon carries a "new" dot (content/news.ts nextAppNews):
   * something arrived since the app was last opened. Saves from before
   * this field dot every place that holds a mark.
   */
  appNews: string[];
  /** Chat log entries the player has seen; Marcus's lines after this are unread. */
  chatSeen: number;
  /**
   * Play second until which the laptop is being watched (systems/watch.ts).
   * Saves from before this field are simply not watched.
   */
  watchedUntil: number;
  /**
   * Play second the current (or last) watched state began. Saves from
   * before this field count a running watch as long under way.
   */
  watchedFrom: number;
  /**
   * Item id -> play second it opens again, for items locked because they
   * were opened while watched (content/chapters/stealth.ts). Saves from
   * before this field have nothing locked.
   */
  relocked: Record<string, number>;
  /** File node id -> the name the player gave it in My Files. */
  renamed: Record<string, string>;
  /**
   * Seconds the desktop's own clock is set away from the story clock (the
   * tray's Date & time panel). Only the tray shows it: story time, evidence
   * dates, chat times and save times never move.
   */
  osClockOffset: number;
  /**
   * Red string on the Corkboard's night strip: the player's card ids in the
   * order they were tied (content/corkboard.ts). Saves from before it start
   * with no string.
   */
  corkString: string[];
  /**
   * File id -> the earlier save restored in its place (Properties >
   * Previous versions, content/versions.ts). Saves from before it have
   * every file at its latest save.
   */
  versionRestored: Record<string, string>;
  /**
   * Files thrown in the Recycle Bin this run (the Chapter 6 ghost cursor):
   * the bin always restores them. Saves from before it have none.
   */
  trashed: string[];
  /**
   * The ghost cursor's record once it has started (engine/systems/ghost.ts);
   * null before. Saves from before it never had one.
   */
  ghost: GhostRecord | null;
};
export type RunKind = "main" | "select";
/** Version stamped on every save and expected when restoring the autosave. */
export const SAVE_VERSION = 1;
/** Save slot names for a run: Chapter Select never writes the player's autosave or checkpoint. */
export function slotKey(slot: string, run: RunKind) {
  if (run !== "select") return slot;
  if (slot === "autosave") return "select";
  if (slot === "chapter5") return "select5";
  return slot;
}
/** The first thing Marcus says in a new assignment. */
export const openingLine = () => {
  const line = beatById["ch0.greeting"].lines[0];
  return typeof line === "string" ? line : "text" in line ? line.text : "";
};
export const initialData = (): GameData => ({
  chapter: 0,
  chapterSeconds: 0,
  flags: [],
  toolsUnlocked: ["Catalog", "Tag", "Close Account"],
  openedFiles: {},
  evidence: [],
  deductionsSolved: [],
  attempts: {},
  chatLog: [{ who: "Marcus", text: openingLine(), chapter: 0, at: 0 }],
  corruption: 0,
  endingsSeen: [],
  noHintEndings: [],
  endingShots: {},
  playtimeSeconds: 0,
  inGameClock: canon.dates.present,
  priyaNotes: [],
  killedOwnAfterglow: false,
  mounted: false,
  mountSeconds: 0,
  wipeSeconds: null,
  ending: null,
  started: false,
  photosTagged: [],
  closedAccounts: [],
  tags: {},
  settings: { ...defaultSettings },
  hintsUsed: 0,
  hintTiers: {},
  lockdownAt: null,
  notebookNotes: [],
  pinCards: {},
  pendingChats: [],
  cooldowns: {},
  run: "main",
  completedWith: null,
  chatChoices: [],
  openBeats: [],
  firedRules: [],
  objectivesDone: [],
  extraObjectives: [],
  lastProgressAt: 0,
  restoredFiles: [],
  fresh: [],
  appNews: [],
  chatSeen: 0,
  watchedUntil: 0,
  watchedFrom: 0,
  relocked: {},
  renamed: {},
  osClockOffset: 0,
  corkString: [],
  versionRestored: {},
  trashed: [],
  ghost: null,
});
/** When a watch starting now began: now, unless one is already running. */
const watchBegins = (s: GameData) =>
  s.playtimeSeconds < s.watchedUntil ? s.watchedFrom : s.playtimeSeconds;
/** A stored save over the defaults, so fields added later are present. */
const withDefaults = (saved: unknown): GameData => ({
  ...initialData(),
  ...((saved ?? {}) as Partial<GameData>),
});
/**
 * A save restored with its chat history repaired (progression.ts). A save
 * from before unread counts existed has read everything; lines the repair
 * puts back into history count as read too.
 */
export function restoredData(saved: unknown): GameData {
  // Content removed in the Round 14 cut: its ids are dropped or mapped.
  const before = withoutRetiredIds(withDefaults(saved));
  // A save from before new-item marks existed gets none (content/news.ts):
  // a file its chapter brings out arrives unmarked there.
  const hadMarks = Array.isArray((saved as Partial<GameData> | null)?.fresh);
  const lined = repairMissingLines(before);
  const after = repairStartReveals<
    Omit<GameData, "fresh"> & { fresh?: string[] }
  >(hadMarks ? lined : { ...lined, fresh: undefined });
  const recorded = (saved as Partial<GameData> | null)?.chatSeen;
  const inserted = after.chatLog.length - before.chatLog.length;
  return {
    ...after,
    chatSeen:
      typeof recorded === "number"
        ? Math.min(after.chatLog.length, recorded + inserted)
        : after.chatLog.length,
    fresh: Array.isArray(after.fresh) ? after.fresh : [],
    appNews: Array.isArray((saved as Partial<GameData> | null)?.appNews)
      ? after.appNews
      : appNewsFrom(Array.isArray(after.fresh) ? after.fresh : []),
    // Round 15 fields: anything unreadable falls back to its default.
    watchedUntil: finiteOr(after.watchedUntil, 0),
    watchedFrom: finiteOr(after.watchedFrom, 0),
    relocked: relocksOf(after.relocked),
    osClockOffset: Math.round(finiteOr(after.osClockOffset, 0)),
    corkString: savedString(after.corkString),
    renamed: namesOf(after.renamed),
    versionRestored: savesOf(after.versionRestored),
    trashed: trashedOf(after.trashed),
    ghost: savedGhost(after.ghost),
    endingShots: shotRecordsOf(after.endingShots),
  };
}
/** A saved shot record, keeping only known endings with lists of ids. */
export function shotRecordsOf(
  v: unknown,
): Partial<Record<EndingId, string[]>> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Partial<Record<EndingId, string[]>> = {};
  for (const id of ["E0", "A", "B", "C", "D"] as EndingId[]) {
    const list = (v as Record<string, unknown>)[id];
    if (Array.isArray(list) && list.every((x) => typeof x === "string"))
      out[id] = [...list];
  }
  return out;
}
const finiteOr = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
/** A saved lock table, keeping only known items with a finite second. */
export const relocksOf = (v: unknown): Record<string, number> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(
        Object.entries(v).filter(
          ([id, at]) =>
            !!contentById[id] && typeof at === "number" && Number.isFinite(at),
        ),
      )
    : {};
/** A saved rename table, keeping only id -> name entries. */
const namesOf = (v: unknown): Record<string, string> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(
        Object.entries(v).filter(
          ([, name]) => typeof name === "string" && name.trim() !== "",
        ),
      )
    : {};
/** A saved restore table, keeping only files and saves that exist. */
const savesOf = (v: unknown): Record<string, string> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(
        Object.entries(v).filter(
          ([id, save]) => typeof save === "string" && !!saveOf(id, save),
        ),
      )
    : {};
/** A saved bin list, keeping only known files, once each. */
const trashedOf = (v: unknown): string[] =>
  Array.isArray(v)
    ? [
        ...new Set(
          v.filter((id): id is string => typeof id === "string" && !!contentById[id]),
        ),
      ]
    : [];
type Actions = {
  newGame: () => void;
  /** Start a separate Chapter Select run at the start of `chapter`. */
  startAtChapter: (chapter: number) => Promise<void>;
  /** Report something that happened; the chapter rule tables decide what it means. */
  fire: (event: GameEvent) => void;
  /** Run rule actions directly (debug menu and tests). */
  perform: (actions: Action[]) => void;
  flag: (id: string) => void;
  openEvidence: (id: string) => void;
  /** Rename a file in My Files. `kind` is what the new name's ending says it is. */
  rename: (id: string, name: string, kind: string) => void;
  /**
   * Restore one of a file's previous versions (its row id in content/
   * versions.ts versionsOf): its save goes in place and the file takes its
   * name. The version it replaces stays in the list.
   */
  restoreVersion: (fileId: string, rowId: string) => void;
  /** Put files thrown in the Recycle Bin this run back where they were. */
  restoreTrashed: (ids: string[]) => void;
  /**
   * The ghost cursor: start (picks its target, once per run), report a
   * step done, or end it (cancelled when the player took the file back).
   */
  ghostStart: () => void;
  ghostStep: (step: GhostStep) => void;
  ghostEnd: (cancelled: boolean) => void;
  /** Set the desktop clock `offset` seconds from the story clock (0 = automatic). */
  setOsClock: (offset: number) => void;
  /** The player used a console tool or an app's own control. */
  useTool: (tool: string, value?: string) => void;
  /**
   * Restore Recycle Bin entries to their original folders. `all` is Restore
   * All; restoring the last file of the deleted batch counts as all too.
   */
  restore: (ids: string[], all?: boolean) => void;
  /** A search was run in an app. */
  searched: (app: string, query: string) => void;
  /** Pin any item. Returns false when nothing was pinned. */
  pin: (id: string, item?: ContentItem) => boolean;
  unpin: (id: string) => void;
  /** Deliver an evidence chat line from Marcus (once). */
  sayEvidence: (id: string) => void;
  /** Send a scripted chat beat. */
  say: (beatId: string, vars?: Record<string, string>) => void;
  /** Answer a chat beat. Each reply can be given once. */
  choose: (beatId: string, choiceId: string) => boolean;
  /** The player set how a recording plays (direction and speed). */
  setPlayback: (fileId: string, mode: string) => void;
  /** Tie the Corkboard string's loose end to a card of the night strip. */
  tieString: (cardId: string) => void;
  /** Take the last string off (the loose end goes back one card). */
  untieString: () => void;
  /** Take the whole string down. */
  clearString: () => void;
  /**
   * Report audio or video playback position. `mode` says how it is being
   * played (content/media.ts playbackMode); left out, it is forward at 1x.
   */
  playback: (fileId: string, seconds: number, mode?: string) => void;
  solve: (id: string, answers: string[]) => boolean;
  advance: (chapter: number) => void;
  chat: (text: string, who?: "Marcus" | "You") => void;
  tag: (id: string, tag: string, app?: string) => void;
  closeAccount: (name: string) => void;
  tick: () => void;
  mount: () => void;
  startWipe: () => void;
  finish: (
    action: "timer" | "handover" | "press" | "owen",
    attached?: boolean,
  ) => boolean;
  setEnding: (id: EndingId) => void;
  readPriya: (id: string) => void;
  submitReport: (personId: string) => void;
  setting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  save: (slot: string) => Promise<void>;
  load: (value: unknown) => boolean;
  toolAvailable: (tool: string) => boolean;
  /** Does a named story gate (content/chapters) hold right now? */
  gate: (name: keyof typeof gates) => boolean;
  toast: (text: string) => void;
  toastText: string;
  /** Replace the "new" marks (the news system keeps them in step with the view). */
  setFresh: (fresh: string[], inFront?: string) => void;
  /** The player opened something that carries a mark. */
  seen: (key: string) => void;
  /**
   * The player opened an app: its icon dot clears, with marks that only
   * point at the app; marks on items inside stay until each is opened.
   */
  seenApp: (app: string) => void;
  /** The player has seen the chat log up to this many entries. */
  markChatSeen: (count: number) => void;
  quitRequested: boolean;
  requestQuit: (value: boolean) => void;
  debug: boolean;
  setDebug: (value: boolean) => void;
  bootReady: boolean;
  setBootReady: () => void;
};
export type Game = GameData & Actions;
/** Marcus's chat lines as stored messages. */
function messagesFor(
  lines: Line[],
  s: GameData,
  vars: Record<string, string> = {},
): (ChatMessage | { evidence: string })[] {
  const all = { clock: clockLabel(s.inGameClock), ...vars };
  return lines.map((line) => {
    const base = {
      who: "Marcus" as const,
      chapter: s.chapter,
      at: s.playtimeSeconds,
    };
    if (typeof line === "string") return { ...base, text: fillLine(line, all) };
    if ("evidence" in line) return { evidence: line.evidence };
    if ("ghost" in line)
      return {
        ...base,
        text: "",
        ghost: true,
        pace: [
          ...(line.after ? [{ pause: line.after }] : []),
          { typing: line.ghost },
        ],
      };
    return {
      ...base,
      text: fillLine(line.text, all),
      ...(line.pace ? { pace: line.pace } : {}),
      ...(line.holdAfter ? { holdAfter: line.holdAfter } : {}),
    };
  });
}
const gameStore = create<Game>()(
  persist(
    (set, get) => {
      /** The live rule host: actions run through the store. */
      const host: RuleHost = {
        state: () => get(),
        markFired: (id) => set((s) => ({ firedRules: [...s.firedRules, id] })),
        run: (action, _rule, event) => runAction(action, event),
      };
      /** Autosaves requested so far; lets a tool unlock see a later save. */
      let autosaves = 0;
      /**
       * Checkpoint after a tool unlock (F11). The save waits for the current
       * action to finish: if that action saves on its own (a solved
       * deduction, a new chapter), its save already holds the tool and no
       * second write is made.
       */
      function checkpointUnlock() {
        const seen = autosaves;
        queueMicrotask(() => {
          if (autosaves === seen) void get().save("autosave");
        });
      }
      /**
       * The player was seen opening `id` (content/chapters/stealth.ts). One
       * opening is reported more than once (a list click, then its reader),
       * so a second report of the same item in the same second, or of an
       * item already locked, changes nothing.
       */
      let lastCaught = { id: "", at: -1, times: -1 };
      function caught(c: Caught, id: string | undefined) {
        const s = get(),
          now = s.playtimeSeconds;
        if (!id || !contentById[id]) return;
        const prefix = `caught.${s.chapter}.`;
        const before = s.flags.filter((f) => f.startsWith(prefix)).length;
        // The same report again (a run loaded or restarted since has a
        // different count, so it is never mistaken for one).
        if (
          lastCaught.id === id &&
          lastCaught.at === now &&
          lastCaught.times === before
        )
          return;
        if (c.relock && (s.relocked[id] ?? 0) > now) return;
        const times = before + 1;
        lastCaught = { id, at: now, times };
        if (c.relock) {
          const kept = Object.fromEntries(
            Object.entries(s.relocked).filter(([, until]) => until > now),
          );
          set({ relocked: { ...kept, [id]: now + c.relock } });
          audio.sfx("lockdown");
        }
        if (c.hurryLockdown && s.lockdownAt !== null) {
          const was = now - s.lockdownAt;
          if (was < LOCKDOWN_DONE_SECONDS) {
            set({ lockdownAt: s.lockdownAt - c.hurryLockdown });
            for (const tool of toolsLockingWithin(was, was + c.hurryLockdown))
              get().fire({ type: "toolLocked", id: tool });
          }
        }
        if (c.shortenWipe && s.wipeSeconds !== null) {
          const { by, floor } = c.shortenWipe;
          if (s.wipeSeconds > floor)
            set({ wipeSeconds: Math.max(floor, s.wipeSeconds - by) });
        }
        const beat = c.beats[Math.min(times, c.beats.length) - 1];
        if (beat) get().say(beat);
        get().flag(prefix + times);
      }
      function runAction(a: Action, event?: GameEvent) {
        const g = get();
        if ("setFlag" in a) g.flag(a.setFlag);
        else if ("clearFlag" in a)
          set((s) => ({ flags: s.flags.filter((f) => f !== a.clearFlag) }));
        else if ("unlockTool" in a) {
          if (!g.toolsUnlocked.includes(a.unlockTool)) {
            set((s) => ({ toolsUnlocked: [...s.toolsUnlocked, a.unlockTool] }));
            checkpointUnlock();
          }
        } else if ("revealFile" in a) g.flag(revealedFlag(a.revealFile));
        else if ("chat" in a) g.say(a.chat, a.vars);
        else if ("sayEvidence" in a) {
          if (!a.delay) g.sayEvidence(a.sayEvidence);
          else if (
            !g.chatLog.some((m) => m.evidenceId === a.sayEvidence) &&
            !g.pendingChats.some((p) => p.id === a.sayEvidence)
          )
            set((s) => ({
              pendingChats: [
                ...s.pendingChats,
                { id: a.sayEvidence, due: s.playtimeSeconds + a.delay! },
              ],
            }));
        } else if ("toast" in a) g.toast(a.toast);
        else if ("setCorruption" in a) set({ corruption: a.setCorruption });
        else if ("ledBlink" in a) {
          // The light stays off while the supervisor is away (S6).
          if (!isAway(g))
            triggers.emit("led", String(a.ledBlink), String(a.hold ?? 350));
        }
        else if ("playSetPiece" in a) triggers.emit("setPiece", a.playSetPiece);
        else if ("addObjective" in a) {
          if (!g.extraObjectives.some((o) => o.id === a.addObjective.id))
            set((s) => ({
              extraObjectives: [...s.extraObjectives, a.addObjective],
            }));
        } else if ("completeObjective" in a) {
          if (!g.objectivesDone.includes(a.completeObjective)) {
            set((s) => ({
              objectivesDone: [...s.objectivesDone, a.completeObjective],
              lastProgressAt: s.playtimeSeconds,
            }));
            triggers.emit("objectiveDone", a.completeObjective);
          }
        } else if ("advanceChapter" in a) g.advance(g.chapter + 1);
        else if ("startWipe" in a) g.startWipe();
        else if ("endGame" in a) g.setEnding(a.endGame);
        else if ("notebookNote" in a) {
          if (!g.notebookNotes.includes(a.notebookNote))
            set((s) => ({
              notebookNotes: [...s.notebookNotes, a.notebookNote],
            }));
        } else if ("lockdown" in a) {
          if (g.lockdownAt === null) set({ lockdownAt: g.playtimeSeconds });
        } else if ("readPriya" in a) g.readPriya(a.readPriya);
        else if ("sfx" in a) audio.sfx(a.sfx);
        else if ("checkpoint" in a) void g.save("chapter5");
        else if ("ghostCursor" in a) g.ghostStart();
        else if ("caught" in a) caught(a.caught, event?.id);
        else if ("watch" in a) {
          set((s) => ({
            watchedUntil: Math.max(s.watchedUntil, s.playtimeSeconds + a.watch),
            watchedFrom: watchBegins(s),
          }));
          audio.sfx("led");
          triggers.emit("watch", String(a.watch));
        }
      }
      return {
        ...initialData(),
        toastText: "",
        quitRequested: false,
        debug: false,
        bootReady: false,
        setBootReady: () => set({ bootReady: true }),
        setDebug: (value) => set({ debug: value }),
        requestQuit: (value) => set({ quitRequested: value }),
        toast: (text) => {
          set({ toastText: text });
          setTimeout(() => {
            if (get().toastText === text) set({ toastText: "" });
          }, 5000);
        },
        fire: (event) => {
          triggers.emit(event.type, event.id, event.value);
          runRules(event, host);
        },
        perform: (actions) => actions.forEach((a) => runAction(a)),
        setFresh: (fresh, inFront) =>
          set((s) => ({
            fresh,
            appNews: nextAppNews(s.appNews, s.fresh, fresh).filter(
              (p) => p !== inFront,
            ),
          })),
        seen: (key) => {
          if (get().fresh.includes(key))
            set((s) => ({ fresh: s.fresh.filter((k) => k !== key) }));
        },
        seenApp: (app) => {
          const s = get(),
            fresh = clearApp(s.fresh, app);
          if (fresh.length !== s.fresh.length || s.appNews.includes(app))
            set({ fresh, appNews: s.appNews.filter((p) => p !== app) });
        },
        markChatSeen: (count) => {
          if (count > get().chatSeen) set({ chatSeen: count });
        },
        newGame: () => {
          const { settings, endingsSeen, noHintEndings, endingShots } = get();
          set({
            ...initialData(),
            settings,
            endingsSeen,
            noHintEndings,
            endingShots,
            started: true,
          });
          triggers.emit("chatReset");
          get().fire({ type: "chapterStarted", id: "0" });
        },
        startAtChapter: async (chapter) => {
          const { settings, endingsSeen, noHintEndings, endingShots } = get();
          const base = {
            ...initialData(),
            settings,
            endingsSeen,
            noHintEndings,
            endingShots,
          };
          set(chapterStartState(chapter, base));
          triggers.emit("chatSettle");
          if (chapter >= CHECKPOINT_CHAPTER) {
            const checkpoint = chapterStartState(CHECKPOINT_CHAPTER, base);
            await writeSave(slotKey("chapter5", "select"), {
              state: pickData(checkpoint),
              version: SAVE_VERSION,
              savedAt: new Date().toISOString(),
            });
          }
          await get().save("autosave");
        },
        flag: (id) => {
          if (get().flags.includes(id)) return;
          set((s) => ({ flags: [...s.flags, id] }));
          get().fire({ type: "flagSet", id });
        },
        chat: (text, who = "Marcus") => {
          set((s) => ({
            chatLog: [
              ...s.chatLog,
              { who, text, chapter: s.chapter, at: s.playtimeSeconds },
            ],
          }));
          triggers.emit("chat", who, text);
        },
        say: (beatId, vars) => {
          const beat = beatById[beatId];
          if (!beat) return;
          for (const m of messagesFor(beat.lines, get(), vars))
            if ("evidence" in m) get().sayEvidence(m.evidence);
            else {
              set((s) => ({ chatLog: [...s.chatLog, m] }));
              if (!m.ghost) triggers.emit("chat", "Marcus", m.text);
            }
          if (
            beat.choices?.length &&
            !beat.offer &&
            !get().openBeats.includes(beatId)
          )
            set((s) => ({ openBeats: [...s.openBeats, beatId] }));
        },
        choose: (beatId, choiceId) => {
          const option = availableChoices(get()).find(
            (o) => o.beat.id === beatId && o.choice.id === choiceId,
          );
          if (!option) return false;
          const { choice } = option,
            key = `${beatId}.${choiceId}`;
          set((s) => ({ chatChoices: [...s.chatChoices, key] }));
          get().chat(choice.say ?? choice.label, "You");
          for (const f of choice.flags) get().flag(f);
          for (const m of messagesFor(choice.reply ?? [], get()))
            if ("evidence" in m) get().sayEvidence(m.evidence);
            else {
              set((s) => ({ chatLog: [...s.chatLog, m] }));
              if (!m.ghost) triggers.emit("chat", "Marcus", m.text);
            }
          get().fire({ type: "chatChoice", id: key });
          return true;
        },
        openEvidence: (id) => {
          const s = get();
          const fresh = clearOpened(s.fresh, id);
          set({
            openedFiles: { ...s.openedFiles, [id]: s.playtimeSeconds },
            ...(fresh.length !== s.fresh.length ? { fresh } : {}),
          });
          get().fire({ type: "fileOpened", id, app: contentById[id]?.app });
        },
        rename: (id, name, kind) => {
          set((s) => ({ renamed: { ...s.renamed, [id]: name } }));
          get().fire({ type: "fileRenamed", id, value: kind });
        },
        restoreVersion: (fileId, rowId) => {
          const s = get();
          const row = versionsOf(fileId, s).find((r) => r.id === rowId);
          if (!row) return;
          set(restoredVersion(fileId, row, s));
          audio.sfx("recovered");
          get().useTool(VERSIONS_TOOL, versionKey(fileId, row.id));
          void get().save("autosave");
        },
        restoreTrashed: (ids) => {
          const s = get();
          const back = ids.filter((id) => s.trashed.includes(id));
          if (!back.length) return;
          set({ trashed: s.trashed.filter((id) => !back.includes(id)) });
          audio.sfx("recovered");
          for (const id of back) get().useTool("Recycle Bin", id);
          void get().save("autosave");
        },
        ghostStart: () => {
          const s = get();
          if (s.ghost) return;
          const target = ghostTarget(s);
          if (!target) return;
          set({
            ghost: {
              target: target.id,
              steps: target.steps,
              at: s.playtimeSeconds,
              clock: s.inGameClock,
              state: "running",
            },
            watchedUntil: Math.max(
              s.watchedUntil,
              s.playtimeSeconds + GHOST_WATCH_SECONDS,
            ),
            watchedFrom: watchBegins(s),
          });
          audio.sfx("led");
          triggers.emit("watch", String(GHOST_WATCH_SECONDS));
          triggers.emit("setPiece", "ghostCursor");
        },
        ghostStep: (step) => {
          const s = get(),
            r = s.ghost;
          if (!r || r.state !== "running" || !r.steps.includes(step)) return;
          if (step === "rename" && !r.renamedTo) {
            const item = contentById[r.target];
            const from = s.renamed[r.target] ?? (item ? fileNameOf(item) : "");
            set({
              renamed: { ...s.renamed, [r.target]: GHOST_NAME },
              ghost: { ...r, renamedFrom: from, renamedTo: GHOST_NAME },
            });
          } else if (step === "trash" && !r.trashed) {
            set({
              trashed: s.trashed.includes(r.target)
                ? s.trashed
                : [...s.trashed, r.target],
              ghost: { ...r, trashed: true },
            });
            audio.sfx("deleted");
          }
        },
        ghostEnd: (cancelled) => {
          const r = get().ghost;
          if (!r || r.state !== "running") return;
          set({ ghost: { ...r, state: cancelled ? "cancelled" : "done" } });
          get().flag(GHOST_GONE);
          void get().save("autosave");
        },
        setOsClock: (offset) => {
          const osClockOffset = Math.round(offset) || 0;
          set({ osClockOffset });
          get().fire({
            type: "clockSet",
            value:
              osClockOffset < 0 ? "back" : osClockOffset > 0 ? "ahead" : "auto",
          });
        },
        useTool: (tool, value) =>
          get().fire({ type: "toolUsed", id: tool, value }),
        restore: (ids, all = false) => {
          const s = get();
          const fresh = ids.filter((id) => !s.restoredFiles.includes(id));
          const restoredFiles = [...s.restoredFiles, ...fresh];
          set({ restoredFiles });
          audio.sfx("recovered");
          for (const id of fresh)
            if (!all || !deletedById[id]) get().useTool("Recovery", id);
          if (
            all ||
            (fresh.some((id) => deletedById[id]) &&
              deletedBatch.every((f) => restoredFiles.includes(f.id)))
          )
            get().useTool("Recovery", "all");
          // Files leave the bin for their folders; keep that on disk at once.
          if (fresh.length) void get().save("autosave");
        },
        searched: (app, query) =>
          get().fire({ type: "searchRun", id: app, app, value: query }),
        pin: (id, item) => {
          const s = get();
          let target = id,
            snapshot: PinCard | null = null;
          const index = chatIndex(id);
          if (index !== null) {
            const message = s.chatLog[index];
            if (!message || message.ghost) return false;
            if (message.evidenceId) target = message.evidenceId;
            else
              snapshot = {
                id,
                title: `${message.who} · ${chatClock(message.at)}`,
                app: "Chat",
                folder: message.who,
                body: message.text,
                date: canon.dates.present.slice(0, 10),
              };
          } else if (
            chatLineEvidence.has(id) &&
            !s.chatLog.some((m) => m.evidenceId === id)
          )
            return false;
          else if (!contentById[id]) {
            if (!item) return false;
            snapshot = toPinCard(item);
          }
          if (s.evidence.includes(target)) {
            get().toast("Already in your Notebook.");
            return false;
          }
          if (s.evidence.length >= MAX_PINS) {
            get().toast("Your Notebook is full. Unpin something first.");
            return false;
          }
          set({
            evidence: [...s.evidence, target],
            lastProgressAt: s.playtimeSeconds,
            ...(snapshot
              ? { pinCards: { ...s.pinCards, [target]: snapshot } }
              : {}),
          });
          audio.sfx("pin");
          get().toast("Pinned to your Notebook");
          get().fire({ type: "evidencePinned", id: target });
          return true;
        },
        unpin: (id) => {
          const s = get();
          if (!s.evidence.includes(id)) return;
          const pinCards = { ...s.pinCards };
          delete pinCards[id];
          set({ evidence: s.evidence.filter((e) => e !== id), pinCards });
          triggers.emit("evidenceUnpinned", id);
        },
        sayEvidence: (id) => {
          const s = get(),
            item = evidenceById[id];
          if (!item || s.chatLog.some((m) => m.evidenceId === id)) return;
          set({
            chatLog: [
              ...s.chatLog,
              {
                who: "Marcus",
                text: item.body,
                chapter: s.chapter,
                at: s.playtimeSeconds,
                evidenceId: id,
              },
            ],
            pendingChats: s.pendingChats.filter((p) => p.id !== id),
          });
          triggers.emit("chat", "Marcus", item.body);
        },
        tieString: (cardId) => {
          const s = get();
          if (s.flags.includes(revealedFlag(NIGHT_IN_ORDER))) return;
          const corkString = tieTo(s.corkString, cardId);
          if (corkString.length === s.corkString.length) return;
          set({ corkString });
          if (stringState(corkString).kind === "right")
            get().useTool(NIGHT_TOOL, NIGHT_VALUE);
        },
        untieString: () => {
          const s = get();
          if (s.flags.includes(revealedFlag(NIGHT_IN_ORDER))) return;
          if (s.corkString.length)
            set({ corkString: s.corkString.slice(0, -1) });
        },
        clearString: () => {
          const s = get();
          if (s.flags.includes(revealedFlag(NIGHT_IN_ORDER))) return;
          if (s.corkString.length) set({ corkString: [] });
        },
        setPlayback: (fileId, mode) =>
          get().fire({ type: "playbackSet", id: fileId, value: mode }),
        playback: (fileId, seconds, mode) =>
          get().fire({
            type: "playback",
            id: fileId,
            seconds,
            ...(mode ? { value: mode } : {}),
          }),
        solve: (id, answers) => {
          const s = get(),
            d = deductions.find((i) => i.id === id);
          if (!d || d.chapter !== s.chapter || s.deductionsSolved.includes(id))
            return false;
          if ((s.cooldowns[id] ?? 0) > s.playtimeSeconds) return false;
          const pages = deductions.filter((i) => i.chapter === s.chapter);
          const index = pages.findIndex((i) => i.id === id);
          if (index > 0 && !s.deductionsSolved.includes(pages[index - 1].id))
            return false;
          if (
            !checkDeduction(d, answers) ||
            // A card blank takes only a card that is still pinned.
            d.slots.some(
              (slot, i) =>
                slot.type === "card" && !s.evidence.includes(answers[i]),
            )
          ) {
            const attempts = (s.attempts[id] || 0) + 1,
              pause = attempts % WRONG_SOLVES_BEFORE_PAUSE === 0;
            set({
              attempts: { ...s.attempts, [id]: attempts },
              ...(pause
                ? {
                    cooldowns: {
                      ...s.cooldowns,
                      [id]: s.playtimeSeconds + SOLVE_PAUSE_SECONDS,
                    },
                  }
                : {}),
            });
            audio.sfx("wrong");
            triggers.emit("deductionWrong", id);
            get().toast(
              pause
                ? "Professor thinks you should take a breath and look again."
                : "The pieces don’t quite fit. Look again.",
            );
            return false;
          }
          set({
            deductionsSolved: [...s.deductionsSolved, id],
            lastProgressAt: s.playtimeSeconds,
          });
          audio.sfx("solved");
          get().fire({ type: "deductionSolved", id });
          // The chapter's final deduction moves the story on, once the
          // chapter's must-do list is complete too (progression.ts). If
          // something is missing, the Notebook says where to look and the
          // chapter ends by itself as soon as it is done.
          if (readyToAdvance(get())) get().advance(s.chapter + 1);
          else if (chapterSettling(get())) {
            // Nothing left for the player: the chapter rests a moment while
            // the line on its way arrives (the Notebook shows it settling).
            const pendingChats = settledPending(get(), get().playtimeSeconds);
            if (pendingChats) set({ pendingChats });
            triggers.emit("chapterSettling", String(s.chapter));
          } else if (chapterHeld(get())) {
            triggers.emit("chapterHeld", String(s.chapter));
            get().toast(CHAPTER_HELD_TOAST);
          }
          void get().save("autosave");
          return true;
        },
        advance: (chapter) => {
          if (chapter > 7) return;
          // The chapter's ending beat (O2) fires while it is still current.
          get().fire({ type: "chapterEnded", id: String(get().chapter) });
          set({
            chapter,
            chapterSeconds: 0,
            corruption: corruptionLevels[chapter],
            toolsUnlocked: toolsForChapter(chapter, get().deductionsSolved),
            extraObjectives: [],
            lastProgressAt: get().playtimeSeconds,
          });
          // The chapter title card (engine/vfx) announces the new chapter.
          get().fire({ type: "chapterStarted", id: String(chapter) });
          triggers.emit("chapterChanged", String(chapter));
          void get().save("autosave");
        },
        tag: (id, tag, app) => {
          set((s) => ({
            tags: { ...s.tags, [id]: tag },
            photosTagged:
              tag === "Keep for Family" && !s.photosTagged.includes(id)
                ? [...s.photosTagged, id]
                : s.photosTagged,
          }));
          get().fire({
            type: "fileTagged",
            id,
            value: tag,
            app: app ?? tagTargetApp(id),
          });
        },
        closeAccount: (name) => {
          if (!get().closedAccounts.includes(name))
            set((s) => ({ closedAccounts: [...s.closedAccounts, name] }));
          audio.sfx("solved");
          get().useTool("Close Account", name);
        },
        submitReport: (personId) =>
          get().fire({ type: "reportSubmitted", id: personId }),
        readPriya: (id) => {
          if (!get().priyaNotes.includes(id))
            set((s) => ({ priyaNotes: [...s.priyaNotes, id] }));
        },
        tick: () => {
          const s = get();
          if (!s.started || s.ending || s.completedWith) return;
          const seconds = s.playtimeSeconds + 1,
            chapterSeconds = s.chapterSeconds + 1;
          set({
            playtimeSeconds: seconds,
            chapterSeconds,
            inGameClock: gameClock(seconds),
            mountSeconds: s.mounted ? s.mountSeconds + 1 : 0,
          });
          // The supervisor stepping away puts the light out (S6).
          if (get().watchedUntil > seconds && isAway(get()))
            set({ watchedUntil: seconds });
          // A settling chapter (last page solved, only a line on its way)
          // rests a few seconds at most, however long the line's own delay.
          const settled = settledPending(get(), s.playtimeSeconds);
          if (settled) set({ pendingChats: settled });
          for (const p of get().pendingChats)
            if (p.due <= seconds) get().sayEvidence(p.id);
          // A held chapter ends as soon as its last must-do item is done.
          if (readyToAdvance(get())) get().advance(get().chapter + 1);
          if (s.wipeSeconds !== null) {
            if (s.wipeSeconds <= 1) get().finish("timer");
            else {
              set({ wipeSeconds: s.wipeSeconds - 1 });
              wipeBatchSound(s.wipeSeconds - 1);
            }
          }
          if (get().ending) return;
          for (const tool of toolsLockingAt(s.lockdownAt, seconds))
            get().fire({ type: "toolLocked", id: tool });
          get().fire({
            type: "timeInChapter",
            seconds: chapterSeconds,
            idle: seconds - get().lastProgressAt,
          });
          if (seconds % 120 === 0) void get().save("autosave");
        },
        mount: () => {
          if (!get().gate("mountVolume")) {
            get().toast("This volume is locked by the device administrator.");
            return;
          }
          set({ mounted: true, mountSeconds: 0 });
          get().toast("TIDEPOOL mounted as drive T:");
          audio.sfx("resolve");
          get().useTool("TIDEPOOL", "mounted");
          void get().save("autosave");
        },
        startWipe: () => {
          if (get().wipeSeconds !== null) return;
          set({ wipeSeconds: WIPE_TOTAL_SECONDS });
          audio.sfx("lockdown");
          get().fire({ type: "wipeStarted" });
          void get().save("autosave");
        },
        finish: (action, attached = false) => {
          const s = get();
          if (!s.gate("finalActions")) return false;
          get().fire({
            type: "finishAttempt",
            id: action,
            value: attached ? "attached" : "empty",
          });
          const ending = chooseEnding(
            action,
            attached,
            s.priyaNotes.length,
            s.killedOwnAfterglow,
          );
          if (!ending) {
            get().toast(sendRefusal);
            audio.voice("Wren");
            return false;
          }
          get().setEnding(ending);
          return true;
        },
        setEnding: (id) => {
          const clean = get().hintsUsed === 0;
          set((s) => ({
            noHintEndings:
              clean && !s.noHintEndings.includes(id)
                ? [...s.noHintEndings, id]
                : s.noHintEndings,
            // Only the first time an ending is reached is recorded.
            endingShots: s.endingsSeen.includes(id)
              ? s.endingShots
              : {
                  ...s.endingShots,
                  [id]: conditionalShotIds(id, s.flags),
                },
            ending: id,
            completedWith: id,
            endingsSeen: s.endingsSeen.includes(id)
              ? s.endingsSeen
              : [...s.endingsSeen, id],
            wipeSeconds: null,
          }));
          void get().save("autosave");
          triggers.emit("ending", id);
        },
        setting: (key, value) => {
          set((s) => ({ settings: { ...s.settings, [key]: value } }));
          const settings = get().settings;
          audio.setVolumes({
            master: settings.master,
            music: settings.music,
            sfx: settings.sfx,
            ui: settings.sfx,
            ambience: settings.ambience,
            voice: settings.voice,
          });
          if (key === "fullscreen")
            void window.afterword?.setFullscreen(!!value);
          void writeSave("settings", settings);
          get().fire({ type: "settingChanged", id: key, value: String(value) });
        },
        save: async (slot) => {
          if (slot === "autosave") autosaves++;
          const state = pickData(get());
          await writeSave(slotKey(slot, state.run), {
            state,
            version: SAVE_VERSION,
            savedAt: new Date().toISOString(),
          });
        },
        load: (value) => {
          try {
            const decoded = restoredData(decodeSave(value));
            const current = get();
            set({
              ...initialData(),
              ...decoded,
              endingsSeen: [
                ...new Set([
                  ...current.endingsSeen,
                  ...(decoded.endingsSeen as EndingId[]),
                ]),
              ],
              noHintEndings: [
                ...new Set([
                  ...current.noHintEndings,
                  ...noHintEndingsOf(decoded),
                ]),
              ],
              // The first record of an ending wins over a loaded one.
              endingShots: {
                ...shotRecordsOf(decoded.endingShots),
                ...current.endingShots,
              },
              settings: current.settings,
              ending: null,
            } as GameData);
            triggers.emit("chatSettle");
            get().toast("Progress restored.");
            return true;
          } catch (err) {
            get().toast((err as Error).message);
            return false;
          }
        },
        toolAvailable: (tool) => isToolAvailable(tool, get()),
        gate: (name) => meets(gates[name], get()),
      };
    },
    {
      name: "autosave",
      // Saves are written as version 1; restoring must expect the same
      // version or the autosave is silently ignored on launch.
      version: SAVE_VERSION,
      // Restore exactly like a manual load: defaults for fields added
      // later, and never resume mid-ending.
      merge: (persisted, current) => ({
        ...current,
        ...initialData(),
        ...restoredData(persisted),
        noHintEndings: noHintEndingsOf((persisted ?? {}) as GameData),
        ending: null,
      }),
      storage: createJSONStorage(() => ({
        getItem: async () => {
          if (typeof window === "undefined") return null;
          const all = await readSaves();
          if (!all.autosave) return null;
          try {
            decodeSave(all.autosave);
            return JSON.stringify(all.autosave);
          } catch {
            return null;
          }
        },
        setItem: async () => {},
        removeItem: async () => {},
      })),
      partialize: (state) => pickData(state),
    },
  ),
);

/** Fields the one-second clock tick changes on its own. */
const CLOCK_FIELDS = new Set<string>([
  "playtimeSeconds",
  "chapterSeconds",
  "inGameClock",
  "mountSeconds",
]);
/** Equal in everything except the clock fields. */
export function sameExceptClock(a: object, b: object) {
  if (a === b) return true;
  const x = a as Record<string, unknown>,
    y = b as Record<string, unknown>;
  for (const k in y) if (!CLOCK_FIELDS.has(k) && x[k] !== y[k]) return false;
  for (const k in x) if (!(k in y)) return false;
  return true;
}
/**
 * The whole game state for a component, without a re-render on every clock
 * tick: a tick that only moves the clock keeps the last snapshot, and any
 * other change brings the fresh state (clock included). Components that show
 * a running time read it with a selector (`useGame((s) => s.playtimeSeconds)`).
 * Without this every open window re-rendered once a second, which showed as
 * a dropped frame per second while dragging with many windows open.
 */
function useWholeGame(): Game {
  const last = useRef<Game | null>(null);
  const snapshot = () => {
    const now = gameStore.getState();
    if (!last.current || !sameExceptClock(last.current, now))
      last.current = now;
    return last.current;
  };
  // The same snapshot on the server (static renders in tests).
  return useSyncExternalStore(gameStore.subscribe, snapshot, snapshot);
}
function useGameHook(): Game;
function useGameHook<T>(selector: (s: Game) => T): T;
function useGameHook<T>(selector?: (s: Game) => T) {
  // Each call site always passes a selector or never does, so the hook
  // order is stable.
  return selector ? gameStore(selector) : useWholeGame();
}
/** The game store: a hook, plus zustand's getState/setState/subscribe/persist. */
export const useGame = Object.assign(useGameHook, gameStore);
/**
 * Badge list from a save. Older saves recorded the badge as a run flag,
 * which a new run cleared; those are read here so no badge is lost.
 */
export function noHintEndingsOf(data: {
  flags?: unknown;
  noHintEndings?: unknown;
}): EndingId[] {
  const flags = Array.isArray(data.flags) ? (data.flags as string[]) : [];
  const listed = Array.isArray(data.noHintEndings)
    ? (data.noHintEndings as EndingId[])
    : [];
  const legacy = flags
    .filter((f) => f.startsWith("endingNoHints_"))
    .map((f) => f.slice("endingNoHints_".length) as EndingId);
  return [...new Set([...listed, ...legacy])];
}
export function pickData(state: GameData): GameData {
  const keys = Object.keys(initialData()) as (keyof GameData)[];
  return Object.fromEntries(keys.map((key) => [key, state[key]])) as GameData;
}
/** Marcus's queue for the current chapter, with what is done. */
export function currentObjectives(s: GameData) {
  return objectivesFor(s).map((o) => ({
    ...o,
    done: objectiveDone(o, s),
    progress: objectiveProgress(o, s),
  }));
}
