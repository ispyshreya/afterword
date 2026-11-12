import { Knowledge, RevealCondition, isRevealed } from "./reveal";
import { canon, CanonEvent } from "./canon";
import { clockLabel } from "./dates";
import { ContentItem } from "./types";

// Wren's research board. Cards appear as the case reaches them, so the board
// starts as a season-planning board and fills in as the player's
// investigation catches up with hers. Positions are fixed so the board never
// reshuffles when a card appears.
export type CorkCard = {
  id: string;
  title: string;
  body: string;
  col: number;
  row: number;
  when: RevealCondition;
  /** Evidence opened in the reader when the card is clicked. */
  opens?: string;
};

export const corkCards: CorkCard[] = [
  {
    id: "lantern",
    title: "Lantern Night",
    body: "Oct 17, 2009. Wharf Row. A girl. A bike. A man in the water.",
    col: 0,
    row: 0,
    when: { chapter: 0 },
  },
  {
    id: "season",
    title: "Season 2",
    body: "The Lantern Girl. Eight episodes. Ask more than we answer.",
    col: 3,
    row: 0,
    when: { chapter: 0 },
  },
  {
    id: "society",
    title: "Historical society",
    body: "Archive open Tue + Thu mornings. Bring quarters for the copier. Thank Ruth.",
    col: 3,
    row: 1,
    when: { chapter: 0 },
  },
  {
    id: "interviews",
    title: "Interview list",
    body: "Festival volunteers. The bait shop. Anyone who was sixteen in 2009.",
    col: 3,
    row: 2,
    when: { chapter: 0 },
  },
  {
    id: "voss",
    title: "Eli Voss",
    body: "The town’s answer. Where is the original witness statement?",
    col: 1,
    row: 0,
    when: { chapter: 2 },
  },
  {
    id: "reyes",
    title: "Tomás Reyes",
    body: "Union organizer. Not “the other body.” A person.",
    col: 2,
    row: 0,
    when: { chapter: 2 },
  },
  {
    id: "bike",
    title: "bike found",
    body: "Wharf Row jetty. 10/18/09. Nobody saw her leave.",
    col: 0,
    row: 1,
    when: { chapter: 4 },
  },
  {
    id: "jaillog",
    title: "Voss_jail_log.pdf",
    body: "Officer name redacted. Why?",
    col: 1,
    row: 1,
    when: { chapter: 4 },
    opens: "E_JAIL_REDACTED",
  },
  {
    id: "care",
    title: "Mrs. Brandt",
    body: "who pays for Mrs. Brandt’s care home??",
    col: 2,
    row: 1,
    when: { chapter: 4 },
  },
  {
    id: "key",
    title: "session notes key",
    body: "where the bike was + the year",
    col: 0,
    row: 2,
    when: { chapter: 5 },
  },
  {
    id: "talk",
    title: "Talk to Tess",
    body: "Ask again. Ask gently. Don’t make her a witness before she’s ready.",
    col: 1,
    row: 2,
    when: { chapter: 5 },
  },
  {
    id: "missing",
    title: "still missing",
    body: "Callie Brandt is still listed in the 2009 missing-persons records. Open case. Nobody ever closed it.",
    col: 2,
    row: 3,
    when: { chapter: 5 },
  },
];

/** The jetty photograph pinned to the board. */
export const corkPhoto = { when: { chapter: 4 } as RevealCondition };

/** Red string between cards; drawn only when both ends are on the board. */
export const corkStrings: [string, string][] = [
  ["lantern", "voss"],
  ["voss", "reyes"],
  ["lantern", "bike"],
  ["voss", "jaillog"],
  ["jaillog", "care"],
  ["reyes", "care"],
  ["bike", "key"],
  ["key", "talk"],
  ["season", "society"],
  ["society", "interviews"],
];

export const CORK_COL = 275;
export const CORK_ROW = 200;
export const CORK_MARGIN = 35;

export function visibleCorkCards(k: Knowledge): CorkCard[] {
  return corkCards.filter((c) => isRevealed(c.when, k));
}

// --- The night strip (Chapter 4) --------------------------------------------
//
// Along the bottom of the board, the player's own index cards: one card per
// thing that happened on the night of Feb 6-7, written while reading, with
// no times on them. Red string tied from card to card rebuilds the night;
// the times are where each card says it was seen. The order is canon's, never
// stored here (content/canon.ts dates).

/** One of the player's index cards. `event` is the canon time it stands for. */
export type NightCard = {
  id: string;
  text: string;
  /** Where the player read it, written in the card's corner. */
  seenIn: string;
  event: CanonEvent;
  /** Place on the strip (columns of NIGHT_COL, rows of NIGHT_ROW). */
  col: number;
  row: number;
};

/** Laid out as the player pinned them, not in the night's order. */
export const nightCards: NightCard[] = [
  {
    id: "night_tess",
    text: "front door opened with Tess’s code",
    seenIn: "Hearth Home",
    event: "tessArrival",
    col: 0,
    row: 0,
  },
  {
    id: "night_heart",
    text: "her heart rate reaches zero",
    seenIn: "Pulse",
    event: "heartZero",
    col: 1,
    row: 1,
  },
  {
    id: "night_text",
    text: "Wren texts Tess: “can you come over”",
    seenIn: "Relay",
    event: "textTess",
    col: 2,
    row: 0,
  },
  {
    id: "night_deleted",
    text: "312 of her files deleted",
    seenIn: "Recycle Bin",
    event: "deletion",
    col: 3,
    row: 1,
  },
  {
    id: "night_lock",
    text: "her front door locked with her own code",
    seenIn: "Hearth Home",
    event: "wrenLock",
    col: 4,
    row: 0,
  },
  {
    id: "night_unlock",
    text: "front door unlocked from the laptop",
    seenIn: "Hearth Home",
    event: "unlock",
    col: 2,
    row: 1,
  },
];
export const nightCardById = Object.fromEntries(
  nightCards.map((c) => [c.id, c]),
) as Record<string, NightCard>;

/** The chapter the strip goes up in. */
export const NIGHT_CHAPTER = 4;
export const nightStripShown = (k: Pick<Knowledge, "chapter">) =>
  k.chapter >= NIGHT_CHAPTER;

/** The night's real order: the cards sorted by their canon times. */
export const nightOrder: readonly string[] = [...nightCards]
  .sort((a, b) =>
    canon.dates[a.event] < canon.dates[b.event]
      ? -1
      : canon.dates[a.event] > canon.dates[b.event]
        ? 1
        : 0,
  )
  .map((c) => c.id);

/** When the card's moment happened, as the logs give it. */
export const nightTime = (id: string) =>
  clockLabel(canon.dates[nightCardById[id].event]);

/**
 * Tie the string's loose end to a card. An empty string starts at the card;
 * a card already on the string, or one that is not on the strip, changes
 * nothing.
 */
export function tieTo(chain: readonly string[], id: string): string[] {
  if (!nightCardById[id] || chain.includes(id)) return [...chain];
  return [...chain, id];
}

/** Strings (links between neighbouring cards) that run forward in time. */
export function forwardStrings(chain: readonly string[]) {
  let n = 0;
  for (let i = 1; i < chain.length; i++)
    if (nightOrder.indexOf(chain[i]) > nightOrder.indexOf(chain[i - 1])) n++;
  return n;
}

export type StringState =
  | { kind: "empty" }
  | { kind: "partial"; cards: number }
  | { kind: "wrong"; forward: number; strings: number }
  | { kind: "right" };

/** Where the string stands: still being tied, finished wrong, or in order. */
export function stringState(chain: readonly string[]): StringState {
  if (!chain.length) return { kind: "empty" };
  if (chain.length < nightCards.length)
    return { kind: "partial", cards: chain.length };
  return chain.every((id, i) => id === nightOrder[i])
    ? { kind: "right" }
    : {
        kind: "wrong",
        forward: forwardStrings(chain),
        strings: chain.length - 1,
      };
}

/** A saved string, keeping only cards of the strip, each once. */
export const savedString = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter(
        (id, i): id is string =>
          typeof id === "string" && !!nightCardById[id] && v.indexOf(id) === i,
      )
    : [];

/** Meeting the strip (opening the Corkboard once it is up) is this id. */
export const NIGHT_STRIP = "cork_night_strip";
/** The string tied in order is reported with this tool name and value. */
export const NIGHT_TOOL = "Corkboard";
export const NIGHT_VALUE = "night in order";
/** What the strip says once the string is in order (the payoff). */
export const NIGHT_IN_ORDER = "cork_night";
export const nightInOrder: ContentItem = {
  id: NIGHT_IN_ORDER,
  title: "the night, in order (my cards)",
  app: "Corkboard",
  chapter: NIGHT_CHAPTER,
  folder: "Research board",
  date: canon.dates.wrenLock.slice(0, 10),
  requires: "revealed",
  body: [
    "Feb 6–7, on my index cards, tied in the order it happened:",
    "",
    ...nightOrder.map(
      (id) =>
        `${nightTime(id)} · ${nightCardById[id].text} (${nightCardById[id].seenIn})`,
    ),
    "",
    "Tess’s code is the last card on the string.",
  ].join("\n"),
};
