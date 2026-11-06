import { contentById } from "./index";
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
 * - `reply`: sent as the answer to a one-time chat question.
 * - `onOpen`: opening any listed file schedules the line `delay` seconds later.
 * - `playback`: playing `file` past `at` seconds sends it immediately.
 * Either trigger is enough, so reading a transcript works as well as listening.
 */
export type ChatDelivery = {
  evidenceId: string;
  fromChapter: number;
  /** The player's one-time question that this line answers. */
  reply?: string;
  onOpen?: string[];
  delay?: number;
  playback?: { file: string; at: number };
};

export const chatDeliveries: ChatDelivery[] = [
  {
    evidenceId: "E_MARCUS_WESTCOAST",
    fromChapter: 0,
    reply: "How long have you been at Afterword?",
  },
  {
    evidenceId: "E_MARCUS_SLIP",
    fromChapter: 2,
    onOpen: ["episode2", "script2"],
    delay: 35,
    playback: { file: "episode2", at: 75 },
  },
];

/** One-time chat questions stay available until the final chapter. */
export const replyQuestionOpen = (chapter: number) => chapter < 7;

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
  return new Date(
    new Date("2026-03-23T09:00:00").getTime() + at * 1000,
  ).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export type PinSort = "pinned" | "date" | "source";
export function sortCards(cards: PinCard[], sort: PinSort): PinCard[] {
  if (sort === "pinned") return cards;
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
