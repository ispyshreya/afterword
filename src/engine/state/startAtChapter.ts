import type { ChatMessage, GameData } from "./store";
import { canon } from "../../content/canon";
import { deductions } from "../../content/deductions";
import {
  corruptionLevels,
  desktopPuzzles,
  flagsEarnedIn,
  mustDoFor,
  prologueAccounts,
  PROLOGUE_PHOTOS,
} from "../../content/chapters";
import { Action, Condition, GameEvent } from "../../content/rules";
import { beatById, fillLine, Line } from "../../content/chat";
import { chatDeliveries } from "../../content/pins";
import { evidenceById } from "../../content/evidence";
import { content, revealedFlag } from "../../content";
import { toolsForChapter } from "../systems/tools";
import { runRules, RuleHost } from "../systems/rules";
import { gameClock } from "../systems/clock";
import { clockLabel } from "../../content/dates";
import { appNewsFrom } from "../../content/news";

export { flagsEarnedIn } from "../../content/chapters";

/**
 * The state a player has on reaching the start of `chapter` after a normal
 * playthrough: every earlier deduction solved with its cards pinned and
 * opened, the supervisor conversation that came with it, the progress flags
 * and tools earned on the way, and the chapter's corruption level.
 *
 * It replays the run through the same rule tables the live game uses, with a
 * quiet host: chat, flags, notes and tools are recorded; sounds, toasts,
 * set pieces and saves are skipped. Chapter Select and the debug menu both
 * start chapters through this.
 */

/** Nominal play time spent in each earlier chapter. */
export const SECONDS_PER_CHAPTER = 1800;

/** The family photos a normal prologue keeps. */
const prologuePhotos = () =>
  content
    .filter((i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId)
    .slice(0, PROLOGUE_PHOTOS)
    .map((i) => i.id);

export function chapterStartState(chapter: number, base: GameData): GameData {
  const target = Math.max(0, Math.min(7, Math.floor(chapter)));
  const s: GameData = {
    ...base,
    chapter: 0,
    flags: [],
    toolsUnlocked: toolsForChapter(0, []),
    openedFiles: {},
    evidence: [],
    deductionsSolved: [],
    chatLog: [],
    notebookNotes: [],
    lockdownAt: null,
    chatChoices: [],
    openBeats: [],
    firedRules: [],
    objectivesDone: [],
    extraObjectives: [],
    photosTagged: [],
    closedAccounts: [],
    tags: {},
    priyaNotes: [],
    watchedUntil: 0,
    watchedFrom: 0,
    relocked: {},
    renamed: {},
    osClockOffset: 0,
    corkString: [],
    versionRestored: {},
    trashed: [],
    ghost: null,
  };
  let t = 0;
  const push = (m: Omit<ChatMessage, "chapter" | "at">) => {
    s.chatLog.push({ ...m, chapter: s.chapter, at: t });
    t += 15;
  };
  const sayEvidence = (id: string) => {
    if (s.chatLog.some((m) => m.evidenceId === id)) return;
    push({ who: "Marcus", text: evidenceById[id].body, evidenceId: id });
  };
  const sayLines = (lines: Line[], vars: Record<string, string> = {}) => {
    const all = {
      clock: clockLabel(gameClock(t)),
      ...vars,
    };
    for (const line of lines) {
      if (typeof line === "string")
        push({ who: "Marcus", text: fillLine(line, all) });
      else if ("evidence" in line) sayEvidence(line.evidence);
      else if ("ghost" in line)
        push({
          who: "Marcus",
          text: "",
          ghost: true,
          pace: [{ typing: line.ghost }],
        });
      else push({ who: "Marcus", text: fillLine(line.text, all) });
    }
  };
  const setFlag = (f: string) => {
    if (s.flags.includes(f)) return;
    s.flags = [...s.flags, f];
    fire({ type: "flagSet", id: f });
  };
  const run = (a: Action) => {
    if ("setFlag" in a) setFlag(a.setFlag);
    else if ("clearFlag" in a)
      s.flags = s.flags.filter((f) => f !== a.clearFlag);
    else if ("revealFile" in a) setFlag(revealedFlag(a.revealFile));
    else if ("chat" in a) {
      const beat = beatById[a.chat];
      if (!beat) return;
      sayLines(beat.lines, a.vars);
      if (beat.choices?.length && !beat.offer && !s.openBeats.includes(beat.id))
        s.openBeats = [...s.openBeats, beat.id];
    } else if ("sayEvidence" in a) sayEvidence(a.sayEvidence);
    else if ("unlockTool" in a) {
      if (!s.toolsUnlocked.includes(a.unlockTool))
        s.toolsUnlocked = [...s.toolsUnlocked, a.unlockTool];
    } else if ("notebookNote" in a) {
      if (!s.notebookNotes.includes(a.notebookNote))
        s.notebookNotes = [...s.notebookNotes, a.notebookNote];
    } else if ("lockdown" in a) s.lockdownAt ??= t;
    else if ("addObjective" in a) {
      if (!s.extraObjectives.some((o) => o.id === a.addObjective.id))
        s.extraObjectives = [...s.extraObjectives, a.addObjective];
    } else if ("completeObjective" in a) {
      if (!s.objectivesDone.includes(a.completeObjective))
        s.objectivesDone = [...s.objectivesDone, a.completeObjective];
    }
    // Sounds, toasts, the LED, set pieces, saves and chapter or ending
    // changes have no lasting effect on a replayed run.
  };
  /** Make a must-do condition hold (see MustDo for the shapes used). */
  const satisfy = (c: Condition) => {
    if ("said" in c) sayEvidence(c.said);
    else if ("opened" in c) {
      if (!(c.opened in s.openedFiles))
        s.openedFiles = { ...s.openedFiles, [c.opened]: t };
    } else if ("flag" in c) setFlag(c.flag);
    else if ("any" in c && c.any.length) satisfy(c.any[0]);
  };
  const host: RuleHost = {
    state: () => s,
    markFired: (id) => {
      s.firedRules = [...s.firedRules, id];
    },
    run,
  };
  function fire(event: GameEvent) {
    runRules(event, host);
  }

  for (let c = 0; c <= target; c++) {
    s.chapter = c;
    s.extraObjectives = [];
    s.toolsUnlocked = toolsForChapter(c, s.deductionsSolved);
    t = c * SECONDS_PER_CHAPTER;
    if (c === 0) push({ who: "Marcus", text: openingLineText() });
    fire({ type: "chapterStarted", id: String(c) });
    if (c === target) break;
    for (const f of flagsEarnedIn[c] ?? [])
      if (f === "threadTagged")
        // Tagging a message thread is how this flag is earned in play.
        fire({
          type: "fileTagged",
          id: content.find((i) => i.app === "Relay")!.folder,
          value: "Personal",
          app: "Relay",
        });
      else setFlag(f);
    if (c === 0) {
      // The prologue: an account, then five photos (Marcus's aside about
      // his trip comes with the photos, as in play).
      for (const name of prologueAccounts) {
        s.closedAccounts = [...s.closedAccounts, name];
        fire({ type: "toolUsed", id: "Close Account", value: name });
      }
      for (const id of prologuePhotos()) {
        s.photosTagged = [...s.photosTagged, id];
        s.tags = { ...s.tags, [id]: "Keep for Family" };
        fire({
          type: "fileTagged",
          id,
          value: "Keep for Family",
          app: "Snapshots",
        });
      }
    }
    // Lines that arrive while the player works through a chapter's files.
    for (const d of chatDeliveries)
      if (!d.reply && d.fromChapter === c) sayEvidence(d.evidenceId);
    // The chapter's must-do list, done the way a player does it.
    for (const item of mustDoFor(c)) {
      for (const a of item.replay ?? []) run(a);
      satisfy(item.done);
    }
    for (const d of deductions.filter((x) => x.chapter === c)) {
      for (const slot of d.slots) {
        if (slot.type !== "card" || s.evidence.includes(slot.answer)) continue;
        if (chatDeliveries.some((x) => x.evidenceId === slot.answer))
          sayEvidence(slot.answer);
        else s.openedFiles = { ...s.openedFiles, [slot.answer]: t };
        s.evidence = [...s.evidence, slot.answer];
        t += 30;
        fire({ type: "evidencePinned", id: slot.answer });
      }
      s.deductionsSolved = [...s.deductionsSolved, d.id];
      fire({ type: "deductionSolved", id: d.id });
    }
    // The chapter's ending beat, then the next chapter, as in play (O2).
    fire({ type: "chapterEnded", id: String(c) });
  }

  const playtimeSeconds = target * SECONDS_PER_CHAPTER;
  return {
    ...s,
    chapter: target,
    chapterSeconds: 0,
    toolsUnlocked: toolsForChapter(target, s.deductionsSolved),
    attempts: {},
    corruption: corruptionLevels[target],
    playtimeSeconds,
    inGameClock: gameClock(playtimeSeconds),
    priyaNotes: [],
    killedOwnAfterglow: false,
    mounted: false,
    mountSeconds: 0,
    wipeSeconds: null,
    ending: null,
    completedWith: null,
    started: true,
    hintsUsed: 0,
    pinCards: {},
    pendingChats: [],
    cooldowns: {},
    lastProgressAt: playtimeSeconds,
    run: "select",
    // A chapter starts with everything read; only what its desktop puzzles
    // arrive with (their new-item dots) is marked new, as in play.
    fresh: puzzleDots(target),
    appNews: appNewsFrom(puzzleDots(target)),
    chatSeen: s.chatLog.length,
  };
}

/** The new-item marks a chapter's desktop puzzles arrive with. */
export const puzzleDots = (chapter: number) =>
  desktopPuzzles
    .filter((p) => p.chapter === chapter)
    .flatMap((p) => p.hooks.flatMap((h) => ("dot" in h ? [h.dot] : [])));

function openingLineText() {
  const line = beatById["ch0.greeting"].lines[0];
  return typeof line === "string" ? line : "text" in line ? line.text : "";
}
