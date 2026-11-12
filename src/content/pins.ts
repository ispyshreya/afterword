import { canon } from "./canon";
import { addDays, addSeconds, clockLabel } from "./dates";
import { contentById } from "./index";
import { deletedBatch } from "./recycle";
import { ContentItem } from "./types";

/**
 * Pinning model. The player can pin anything they can open: files, messages,
 * photos, log lines, chat bubbles. Deductions only ever accept the specific
 * cards they name, so nothing about the pin action itself tells the player
 * whether an item matters.
 */
export type PinCard = {
  id: string;
  title: string;
  app: string;
  folder: string;
  body: string;
  date: string;
};

/**
 * Items whose technical record (a message's received headers) is a separate
 * card. The record shows inside the item's reader and Properties when the
 * Metadata Inspector is available, and pins as its own card, never as the
 * item itself.
 */
export const detailCards: Readonly<Record<string, string>> = {
  E_LANTERN_EMAIL: "E_PORT_ELLERY_IP",
};

/** Notebook capacity. Large enough for a careful player, small enough to stay readable. */
export const MAX_PINS = 60;

export function toPinCard(item: ContentItem): PinCard {
  return {
    id: item.id,
    title: item.title,
    app: item.app,
    folder: item.folder,
    body: item.body,
    date: item.date,
  };
}

/** Resolve a pinned id to its card: authored content first, then stored snapshots. */
export function pinnedCard(
  id: string,
  snapshots: Record<string, PinCard>,
): PinCard | null {
  const item = contentById[id];
  if (item) return toPinCard(item);
  return snapshots[id] || null;
}

/**
 * Supervisor chat lines that are also evidence. Each can be pinned only from a
 * bubble that was actually delivered into the chat log.
 *
 * Delivery:
 * - `inBeat`: Marcus says it in passing, inside a scripted exchange that a
 *   required player action starts (the beat's lines hold the evidence line).
 * - `reply`: sent as the answer to a one-time chat question.
 * - `onOpen`: opening any listed file schedules the line `delay` seconds later.
 * - `playback`: playing `file` past `at` seconds sends it immediately.
 * Either trigger is enough, so reading a transcript works as well as listening.
 * A line that a later chapter needs is also on its chapter's must-do list
 * (chapters/chN.ts `mustDo`), so the chapter cannot end without it.
 */
export type ChatDelivery = {
  evidenceId: string;
  fromChapter: number;
  /** The chat beat (content/chat) whose lines include this line. */
  inBeat?: string;
  /** The player's one-time question that this line answers. */
  reply?: string;
  onOpen?: string[];
  delay?: number;
  playback?: { file: string; at: number };
};

/**
 * Every way to read or hear episode `n`: the released recording and its
 * script, plus the production copies from the restored Season 2 folder (the
 * final mix, the script drafts and the cold open). Any of them counts.
 */
export function episodeMaterial(n: number): string[] {
  const tag = "ep" + String(n).padStart(2, "0");
  const copies = [
    `${tag}_mix_master.wav`,
    `${tag}_script_v1.docx`,
    `${tag}_script_v2.docx`,
    `${tag}_cold_open.txt`,
  ];
  return [
    "episode" + n,
    "script" + n,
    ...deletedBatch
      .filter((f) => copies.includes(f.name) && contentById[f.contentRef])
      .map((f) => f.contentRef),
  ];
}

export const chatDeliveries: ChatDelivery[] = [
  {
    evidenceId: "E_MARCUS_WESTCOAST",
    fromChapter: 0,
    // An aside after the prologue's photographs are kept for the family.
    inBeat: "ch0.photosDone",
  },
  {
    evidenceId: "E_MARCUS_SLIP",
    fromChapter: 2,
    onOpen: episodeMaterial(2),
    delay: 35,
    playback: { file: "episode2", at: 75 },
  },
];

/** One-time chat questions never expire: they stay available in every chapter. */
export const replyQuestionOpen = (_chapter: number) => true;

export const chatLineEvidence = new Set(
  chatDeliveries.map((d) => d.evidenceId),
);

/** Chat bubble ids are positional; the chat log is append-only. */
export const chatPinId = (index: number) => "chat:" + index;
export function chatIndex(id: string): number | null {
  const match = /^chat:(\d+)$/.exec(id);
  return match ? Number(match[1]) : null;
}

/** Chat log timestamps are shown on the in-game clock. */
export function chatClock(at: number) {
  return clockLabel(addSeconds(canon.dates.present, at));
}

/**
 * Card orders. "newest" (the default) puts the latest pin first; "pinned"
 * is pin order, oldest first.
 */
export type PinSort = "newest" | "pinned" | "date" | "source";
export function sortCards(cards: PinCard[], sort: PinSort): PinCard[] {
  if (sort === "pinned") return cards;
  if (sort === "newest") return cards.slice().reverse();
  const list = cards.slice();
  if (sort === "date") list.sort((a, b) => a.date.localeCompare(b.date));
  else
    list.sort(
      (a, b) => a.app.localeCompare(b.app) || a.title.localeCompare(b.title),
    );
  return list;
}
export function filterCards(cards: PinCard[], query: string, app: string) {
  const q = query.trim().toLowerCase();
  return cards.filter(
    (c) =>
      (app === "All" || c.app === app) &&
      (!q || `${c.title} ${c.body} ${c.folder}`.toLowerCase().includes(q)),
  );
}

/** The note in days.xlsx for day `n` (day 0 is the first day). */
export function dayNote(n: number) {
  return n === canon.soberDays
    ? "rough week. didn't drink. proud of me."
    : n === 0
      ? "showed up."
      : n % 50 === 0
        ? "little number. big feeling."
        : n % 7 === 0
          ? "meeting. coffee. home."
          : "still here.";
}
/** One row of days.xlsx as a card: every row pins the same way. */
export function tallyRowItem(n: number): ContentItem {
  const date = addDays(canon.dates.sobriety, n);
  return {
    id: "tally:day:" + n,
    title: `days.xlsx · Day ${n}`,
    app: "Tally",
    folder: "recovery",
    chapter: 0,
    date,
    body: `Day ${n} · ${date}\n${dayNote(n)}`,
  };
}
