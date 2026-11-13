import { Rule } from "../rules";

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

/** The stealth rules, in the order the engine must try them. */
export const stealthRules: Rule[] = [ambientWatchRule];
