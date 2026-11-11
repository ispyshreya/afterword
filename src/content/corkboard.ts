import { Knowledge, RevealCondition, isRevealed } from "./reveal";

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
