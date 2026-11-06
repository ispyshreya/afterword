import type { ChatMessage, GameData } from "./store";
import { canon } from "../../content/canon";
import { deductions } from "../../content/deductions";
import {
  corruptionLevels,
  marcusGreetings,
  marcusOnSolve,
  notebookOnSolve,
  pinReactions,
  threadTaggedLine,
  nudgeLine,
  NUDGE_AFTER_SECONDS,
} from "../../content/chapters";
import { chatDeliveries } from "../../content/pins";
import { evidenceById } from "../../content/evidence";
import { content } from "../../content";
import { toolsForChapter } from "../systems/tools";

/**
 * The state a player has on reaching the start of `chapter` after a normal
 * playthrough: every earlier deduction solved with its cards pinned and
 * opened, the supervisor conversation that came with it, the progress flags
 * and tools earned on the way, and the chapter's corruption level.
 *
 * Chapter Select and the debug menu both start chapters through this, built
 * from the same tables the store uses during play.
 */

/** Nominal play time spent in each earlier chapter. */
export const SECONDS_PER_CHAPTER = 1800;

/** Progress flags a normal run earns during each chapter. */
export const flagsEarnedIn: Record<number, string[]> = {
  0: ["consoleOpened", "desktopCataloged"],
  1: ["vaultUnlocked", "recovered"],
  2: ["threadTagged"],
  4: ["showHidden"],
  5: ["sessionDecrypted"],
};

/** Prologue tasks: one account closed and five family photos kept. */
const prologueAccounts = ["Streamly"];
const prologuePhotos = () =>
  content
    .filter((i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId)
    .slice(0, 5)
    .map((i) => i.id);

export function chapterStartState(chapter: number, base: GameData): GameData {
  const target = Math.max(0, Math.min(7, Math.floor(chapter)));
  const chatLog: ChatMessage[] = [];
  const evidence: string[] = [];
  const openedFiles: Record<string, number> = {};
  const solved: string[] = [];
  const notebookNotes: string[] = [];
  let flags: string[] = [];
  let lockdownAt: number | null = null;
  let t = 0;
  const say = (
    c: number,
    text: string,
    who: ChatMessage["who"] = "Marcus",
    evidenceId?: string,
  ) => {
    chatLog.push({
      who,
      text,
      chapter: c,
      at: t,
      ...(evidenceId ? { evidenceId } : {}),
    });
    t += 15;
  };
  const deliver = (c: number, id: string) => {
    if (chatLog.some((m) => m.evidenceId === id)) return;
    const rule = chatDeliveries.find((d) => d.evidenceId === id);
    if (rule?.reply) say(c, rule.reply, "You");
    say(c, evidenceById[id].body, "Marcus", id);
  };
  const pin = (c: number, id: string) => {
    if (evidence.includes(id)) return;
    if (chatDeliveries.some((d) => d.evidenceId === id)) deliver(c, id);
    else openedFiles[id] = t;
    evidence.push(id);
    t += 30;
    const reaction = pinReactions[id];
    if (reaction?.lockdown) {
      if (lockdownAt === null) {
        lockdownAt = t;
        say(c, reaction.line);
      }
    } else if (reaction) say(c, reaction.line);
  };

  for (let c = 0; c <= target; c++) {
    t = c * SECONDS_PER_CHAPTER;
    say(c, marcusGreetings[c]);
    if (c === target) break;
    const chapterStart = t;
    flags = [...flags, ...(flagsEarnedIn[c] ?? [])];
    if ((flagsEarnedIn[c] ?? []).includes("threadTagged"))
      say(c, threadTaggedLine);
    // Questions get asked in the prologue; other lines arrive as soon as
    // their trigger files are available.
    for (const d of chatDeliveries)
      if (d.reply ? c === 0 : d.fromChapter === c) deliver(c, d.evidenceId);
    if (c < 5) {
      t = Math.max(t, chapterStart + NUDGE_AFTER_SECONDS);
      say(c, nudgeLine);
    }
    for (const d of deductions.filter((x) => x.chapter === c)) {
      for (const slot of d.slots) if (slot.type === "card") pin(c, slot.answer);
      solved.push(d.id);
      if (marcusOnSolve[d.id]) say(c, marcusOnSolve[d.id]);
      if (notebookOnSolve[d.id]) notebookNotes.push(notebookOnSolve[d.id]);
    }
  }

  const playtimeSeconds = target * SECONDS_PER_CHAPTER;
  const tags: Record<string, string> = {};
  const photosTagged = target > 0 ? prologuePhotos() : [];
  for (const id of photosTagged) tags[id] = "Keep for Family";
  return {
    ...base,
    chapter: target,
    chapterSeconds: 0,
    flags,
    toolsUnlocked: toolsForChapter(target, solved),
    openedFiles,
    evidence,
    deductionsSolved: solved,
    attempts: {},
    chatLog,
    corruption: corruptionLevels[target],
    playtimeSeconds,
    inGameClock: new Date(
      new Date(canon.dates.present).getTime() + playtimeSeconds * 1000,
    ).toISOString(),
    priyaNotes: [],
    killedOwnAfterglow: false,
    mounted: false,
    mountSeconds: 0,
    wipeSeconds: null,
    ending: null,
    completedWith: null,
    started: true,
    photosTagged,
    closedAccounts: target > 0 ? prologueAccounts : [],
    tags,
    hintsUsed: 0,
    lockdownAt,
    notebookNotes,
    pinCards: {},
    pendingChats: [],
    cooldowns: {},
    run: "select",
  };
}
