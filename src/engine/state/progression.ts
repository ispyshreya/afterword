import {
  startReveals,
  mustDoFor,
  QUEUE_CLEAR_CHAPTERS,
  QUEUE_CLEAR_NOTE,
  queueClearBeat,
} from "../../content/chapters";
import { deductions } from "../../content/deductions";
import { evidenceById } from "../../content/evidence";
import { chatDeliveries, chatIndex, chatPinId } from "../../content/pins";
import { meets, MustDo, RuleState } from "../../content/rules";
import { beatById, beats, choiceKey, lineText } from "../../content/chat";
import type { ChatMessage } from "./store";
import { contentById, revealedFlag } from "../../content";
import { markPlace, newsKey } from "../../content/news";

/**
 * Chapter gating (strict progression). A chapter with deductions ends when
 * its last page is solved and its hidden must-do list (content/chapters,
 * `mustDo`) is complete. Nothing here decides story content; it only reads
 * the chapter tables.
 */

export type ProgressState = RuleState & {
  pendingChats: readonly { id: string; due: number }[];
};

const pagesOf = (chapter: number) =>
  deductions.filter((d) => d.chapter === chapter);

/** Must-do items of the current chapter that do not hold yet. */
export function missingMustDo(s: ProgressState): MustDo[] {
  return mustDoFor(s.chapter).filter((m) => !meets(m.done, s));
}

/** Every page of the current chapter is solved (false for chapters without pages). */
export function pagesDone(s: ProgressState) {
  const pages = pagesOf(s.chapter);
  return (
    pages.length > 0 && pages.every((d) => s.deductionsSolved.includes(d.id))
  );
}

/**
 * The chapter's visible work is finished: its last page solved, or for the
 * prologue (no pages) Marcus's queue done. The prologue's own rule moves it
 * on (chapters/ch0.ts); chapters with pages move on from the store.
 */
export const workDone = (s: ProgressState) =>
  pagesDone(s) || (s.chapter === 0 && meets({ tasksDone: 0 }, s));

/** The last page is solved and the chapter may end now. */
export const readyToAdvance = (s: ProgressState) =>
  pagesDone(s) && missingMustDo(s).length === 0;

/** The work is finished but something on the must-do list is missing. */
export const chapterHeld = (s: ProgressState) =>
  workDone(s) && missingMustDo(s).length > 0;

/** A missing must-do item that is a supervisor line already on its way. */
const onItsWay = (s: ProgressState, m: MustDo) =>
  !!m.line && s.pendingChats.some((p) => p.id === m.line);

/**
 * Seconds a chapter rests after its last page when all it still waits for
 * is a supervisor line already on its way (a timer, not the player).
 */
export const SETTLE_SECONDS = 4;

/**
 * The last page is solved and everything still missing is already on its
 * way: the chapter is settling, not held. The player has nothing left to
 * do; the chapter ends by itself the moment the line arrives.
 */
export function chapterSettling(s: ProgressState) {
  const missing = missingMustDo(s);
  return (
    pagesDone(s) && missing.length > 0 && missing.every((m) => onItsWay(s, m))
  );
}

/**
 * While a chapter settles, its pending lines are brought forward so the
 * rest lasts at most SETTLE_SECONDS from `now`, never longer than their
 * own delay. Returns the new pending list, or null when nothing changes.
 */
export function settledPending(
  s: ProgressState,
  now: number,
): { id: string; due: number }[] | null {
  if (!chapterSettling(s)) return null;
  const lines = new Set(missingMustDo(s).map((m) => m.line));
  let changed = false;
  const next = s.pendingChats.map((p) => {
    if (!lines.has(p.id) || p.due <= now + SETTLE_SECONDS) return p;
    changed = true;
    return { ...p, due: now + SETTLE_SECONDS };
  });
  return changed ? next : null;
}

/**
 * The Notebook's handwritten lines while a chapter is held: one per missing
 * item, except supervisor lines already on their way.
 */
export function heldNotes(s: ProgressState): string[] {
  if (!workDone(s)) return [];
  return [
    ...new Set(
      missingMustDo(s)
        .filter((m) => !m.line || !s.pendingChats.some((p) => p.id === m.line))
        .map((m) => m.note),
    ),
  ];
}

/**
 * The Notebook's handwritten line after Marcus says the work queue is clear:
 * shown in that chapter, once his line is in the chat, while a page is
 * still open. Older runs whose nudge was a toast have no such line, so they
 * show nothing.
 */
export function queueClearNote(
  s: Pick<ProgressState, "chapter" | "deductionsSolved"> & {
    chatLog: readonly Pick<ChatMessage, "who" | "text" | "chapter">[];
  },
): string | null {
  if (!QUEUE_CLEAR_CHAPTERS.includes(s.chapter)) return null;
  const beat = beatById[queueClearBeat(s.chapter)];
  const said = new Set(beat?.lines.map(lineText) ?? []);
  const open = pagesOf(s.chapter).some(
    (d) => !s.deductionsSolved.includes(d.id),
  );
  const told = s.chatLog.some(
    (m) => m.who === "Marcus" && m.chapter === s.chapter && said.has(m.text),
  );
  return open && told ? QUEUE_CLEAR_NOTE : null;
}

/**
 * A save made inside or after a chapter, from before that chapter's start
 * brought out a file, gets the file on load. In the save's own chapter it
 * carries the new-item mark it would have had (a chapter's must-do item can
 * need it, so the chapter stays completable).
 */
export function repairStartReveals<
  T extends { chapter: number; flags: string[]; fresh?: string[] },
>(data: T): T {
  let flags = data.flags,
    fresh = data.fresh;
  for (let chapter = 1; chapter <= data.chapter; chapter++)
    for (const id of startReveals(chapter)) {
      const flag = revealedFlag(id);
      if (flags.includes(flag)) continue;
      flags = [...flags, flag];
      const app = contentById[id] ? markPlace(contentById[id]) : undefined;
      if (chapter === data.chapter && app && Array.isArray(fresh))
        fresh = [...fresh, newsKey(app, id)];
    }
  return flags === data.flags ? data : { ...data, flags, fresh };
}

/** Fields of a save that the repair below reads and writes. */
type Repairable = {
  chapter: number;
  chatLog: ChatMessage[];
  evidence: string[];
  pinCards: Record<string, unknown>;
  openedFiles: Record<string, number>;
  pendingChats: { id: string; due: number }[];
  chatChoices: string[];
  flags: string[];
};

/** The one-time chat question whose answer is this line, if any. */
function questionFor(line: string) {
  for (const beat of beats)
    for (const choice of beat.choices ?? [])
      if (
        (choice.reply ?? []).some(
          (l) =>
            typeof l === "object" && "evidence" in l && l.evidence === line,
        )
      )
        return { key: choiceKey(beat, choice), choice };
  return null;
}

/**
 * Saves made before chapter gating can be past a chapter whose required
 * supervisor line was never delivered. On load, each such line is put into
 * the chat history where it would have arrived: the delay after the player
 * last opened its trigger file in that chapter; right after the rest of its
 * exchange (a line said in passing inside a beat); or else at the end of
 * that chapter's messages. A line that answers a one-time question comes
 * with the question, asked, as if the player had asked it then. Chat bubble
 * pins are positional, so pinned bubbles after the insertion move with their
 * messages.
 */
export function repairMissingLines<T extends Repairable>(data: T): T {
  let out = data;
  for (let chapter = 0; chapter < data.chapter; chapter++)
    for (const item of mustDoFor(chapter)) {
      const line = item.line;
      if (!line || !evidenceById[line]) continue;
      if (out.chatLog.some((m) => m.evidenceId === line)) continue;
      out = insertLine(out, line, chapter);
    }
  return out;
}

/**
 * For a line said inside a beat: the log index of that beat's last plain
 * line in `chapter` (the line just before it in the script), or -1.
 */
function exchangeEnd(
  log: readonly ChatMessage[],
  chapter: number,
  delivery: { inBeat?: string; evidenceId: string } | undefined,
) {
  const beat = delivery?.inBeat ? beatById[delivery.inBeat] : undefined;
  if (!beat) return -1;
  const at = beat.lines.findIndex(
    (l) =>
      typeof l === "object" &&
      "evidence" in l &&
      l.evidence === delivery!.evidenceId,
  );
  const before = beat.lines
    .slice(0, at < 0 ? beat.lines.length : at)
    .map(lineText)
    .filter(Boolean);
  const last = before[before.length - 1];
  if (!last) return -1;
  for (let i = log.length - 1; i >= 0; i--)
    if (
      log[i].chapter === chapter &&
      log[i].who === "Marcus" &&
      log[i].text === last
    )
      return i;
  return -1;
}

function insertLine<T extends Repairable>(
  data: T,
  line: string,
  chapter: number,
): T {
  const log = data.chatLog;
  const inChapter = log.filter((m) => m.chapter === chapter);
  const next = log.find((m) => m.chapter > chapter);
  const start = inChapter[0]?.at ?? 0,
    end = next?.at ?? Infinity;
  const delivery = chatDeliveries.find((d) => d.evidenceId === line);
  const opened = (delivery?.onOpen ?? [])
    .map((id) => data.openedFiles[id])
    .filter((t): t is number => typeof t === "number")
    .map((t) => t + (delivery?.delay ?? 0))
    .filter((t) => t >= start && t <= end);
  // Timed from its trigger: before anything said at or after that moment.
  // Said inside an exchange: right after that exchange's last line.
  // Otherwise: after the chapter's last message.
  const timed = opened.length ? Math.min(...opened) : null;
  const beatEnd = timed === null ? exchangeEnd(log, chapter, delivery) : -1;
  const at =
    timed ??
    (beatEnd >= 0 ? log[beatEnd].at : null) ??
    inChapter[inChapter.length - 1]?.at ??
    next?.at ??
    0;
  let index =
    beatEnd >= 0
      ? beatEnd + 1
      : log.findIndex((m) =>
          timed === null
            ? m.chapter > chapter
            : m.chapter > chapter || (m.chapter === chapter && m.at >= timed),
        );
  if (index < 0) index = log.length;
  const asked = questionFor(line);
  const added: ChatMessage[] = [
    ...(asked
      ? [
          {
            who: "You" as const,
            text: asked.choice.say ?? asked.choice.label,
            chapter,
            at,
          },
        ]
      : []),
    {
      who: "Marcus",
      text: evidenceById[line].body,
      chapter,
      at,
      evidenceId: line,
    },
  ];
  const shift = (id: string) => {
    const n = chatIndex(id);
    return n !== null && n >= index ? chatPinId(n + added.length) : id;
  };
  return {
    ...data,
    chatLog: [...log.slice(0, index), ...added, ...log.slice(index)],
    chatChoices:
      asked && !data.chatChoices.includes(asked.key)
        ? [...data.chatChoices, asked.key]
        : data.chatChoices,
    flags: asked
      ? [
          ...data.flags,
          ...asked.choice.flags.filter((f) => !data.flags.includes(f)),
        ]
      : data.flags,
    evidence: data.evidence.map(shift),
    pinCards: Object.fromEntries(
      Object.entries(data.pinCards).map(([k, v]) => {
        const id = shift(k);
        return [id, v && typeof v === "object" && "id" in v ? { ...v, id } : v];
      }),
    ),
    pendingChats: data.pendingChats.filter((p) => p.id !== line),
  };
}
