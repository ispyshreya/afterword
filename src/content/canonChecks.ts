// Story-specific tables for the canon-consistency scan (tests/canon-scan.ts,
// roadmap 4.2). They live with the content because they describe it; the
// scanner itself stays generic. Nothing here is shown in the game.
import type { CanonEvent } from "./canon";

/**
 * Authored supporting detail on the canonical night that is not itself a
 * canon event (a sampled measurement series and a trip's pickup and
 * drop-off). Listed so the scanner can tell them apart from a typo in a
 * canon time.
 */
export const supportingNightTimes: readonly string[] = [
  "01:18",
  "01:20",
  "01:24",
  "01:27",
  "01:29",
  "01:31",
  "01:58",
  "02:12",
];

/**
 * Words that tie a phrase to one canonical event on that night. A phrase
 * that names exactly one of these events and states exactly one time must
 * state the canonical time.
 */
export const nightEventWords: Partial<Record<CanonEvent, RegExp>> = {
  doorbell: /doorbell|saved frame/i,
  unlock: /desktop app/i,
  lights: /\blights?\b|brightness|switch/i,
  heartZero: /flat ?line/i,
  deletion: /delet|cancell?ed/i,
  tessArrival: /keypad|code opened/i,
  voicemail: /voicemail/i,
};

/**
 * Canon events that are recalled by date in prose, with the words that tie
 * a phrase to each. A phrase that names one of these and states one date
 * must state the canonical date (and year, when it gives one).
 */
export const datedEventWords: Partial<Record<CanonEvent, RegExp>> = {
  vossDeath: /\b(?:died|death|found dead|hanged|in custody)\b/i,
  ruling: /\bruling\b|\bruled\b/i,
  sobriety: /\bsober|sobriety|\bclean since\b|day one\b|day 1\b/i,
  discovery: /\bfound her\b|\bwellness check\b|\bdiscovered (?:her|the body)\b/i,
  spywareDiscovered: /\bspyware\b|\bfound (?:their|the) program\b/i,
};

/** Short forms of a first name that the writing uses for the same person. */
export const nameAliases: Record<string, string[]> = { Daniel: ["Danny"] };

/** Ordinary words within two letters of a name, which are not misspellings. */
export const notMisspellings: readonly string[] = ["Brand"];
