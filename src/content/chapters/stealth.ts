import { Condition, Rule } from "../rules";

/**
 * The watched desktop from Chapter 4 on (engine/systems/watch.ts). Chapter
 * 3 taught it with the supervisor's comments (./ch3.ts); from here the
 * camera light simply comes on now and then, a moment after the player
 * opens something, stays on a little while and goes dark again. Wren's
 * Chapter 4 note teaches what to make of it.
 */
export const STEALTH_FROM_CHAPTER = 4;
/** Seconds into a chapter before the light can first come on. */
export const AMBIENT_SETTLE = 30;
/** Seconds of dark after a watch before the light can come on again. */
export const AMBIENT_REST = 40;
/** Seconds the light stays on each time. */
export const AMBIENT_WATCH_SECONDS = 15;

/** Opening anything can bring the light on, once it has rested. */
export const ambientWatchRule: Rule = {
  id: "stealth.watch",
  when: { event: "fileOpened", chapter: { min: STEALTH_FROM_CHAPTER } },
  if: {
    all: [
      { chapterTime: AMBIENT_SETTLE },
      { watched: false },
      { watchRested: AMBIENT_REST },
      { chatFree: true },
      // Never while the supervisor is away (S6).
      { away: false },
    ],
  },
  do: [{ watch: AMBIENT_WATCH_SECONDS }],
};

/**
 * Being seen (S5). From Chapter 5, opening one of the items the supervisor
 * keeps an eye on while the light is already on draws a pointed question,
 * and the item locks itself for a minute. It is never a game over and
 * nothing is lost: the item opens again by itself. An opening only counts
 * once the light has been on for `CAUGHT_GRACE` seconds, so the opening
 * that brings the light on never does.
 */
export const CAUGHT_FROM_CHAPTER = 5;
export const CAUGHT_GRACE = 2;
export const RELOCK_SECONDS = 60;

/** The items watched for, by the chapter from which they count. */
const watchedFor: Record<number, readonly string[]> = {
  5: [
    "E_KESSLER_SEAFOOD",
    "E_ABOUT_AFTERWORD",
    "E_NETWORK_ENDPOINT",
    "web_team",
    "web_afterword",
    "E_AFTERGLOW_PROC",
    "E_AFTERGLOW_NET",
  ],
  6: ["E_PRIYA_NOTES", "E_KEYNOTE_WATCH", "E_BANGOR_2010", "E_DOORBELL_109"],
  7: ["listener", "testimony", "hi", "dossier"],
};
/** Items that draw a reaction when opened under the light in `chapter`. */
export const watchedItems = (chapter: number): string[] =>
  Object.entries(watchedFor)
    .filter(([from]) => Number(from) <= chapter)
    .flatMap(([, ids]) => ids);

/** The supervisor's pointed questions, by chapter (content/chat/chN.ts). */
export const caughtBeats: Record<number, readonly string[]> = {
  5: ["ch5.caught1", "ch5.caught2", "ch5.caught3"],
  6: ["ch6.caught1", "ch6.caught2", "ch6.caught3"],
  7: ["ch7.caught1", "ch7.caught2", "ch7.caught3"],
};

/** The player's own line, the first time they are seen. */
export const CAUGHT_NOTE =
  "I opened it while that little green light was on, and he noticed straight away. Wren waited for the dark. I should too.";

const seen: Condition = {
  all: [{ watchedFor: CAUGHT_GRACE }, { chatFree: true }],
};
const caughtRule = (
  chapter: number,
  extra: Condition[],
): Rule => ({
  id: `stealth.caught.ch${chapter}`,
  when: { event: "fileOpened", id: watchedItems(chapter), chapter },
  if: { all: [seen, ...extra] },
  do: [{ caught: { relock: RELOCK_SECONDS, beats: caughtBeats[chapter] } }],
});

export const caughtRules: Rule[] = [
  caughtRule(5, []),
  caughtRule(6, [{ lockdown: false }]),
  caughtRule(7, [{ wiping: false }]),
  {
    id: "stealth.caughtNote",
    when: {
      event: "flagSet",
      id: [5, 6, 7].map((c) => `caught.${c}.1`),
      chapter: { min: CAUGHT_FROM_CHAPTER },
    },
    do: [{ notebookNote: CAUGHT_NOTE }],
  },
];

/**
 * The stealth rules, in the order the engine must try them: being seen
 * before the light comes on, so an opening never brings the light on and
 * counts as seen at once.
 */
export const stealthRules: Rule[] = [...caughtRules, ambientWatchRule];
