import type { Rule } from "./rules";

/**
 * Chapter ending beats (round 15, O2). Each chapter before the last closes on
 * one small sting, fired by the `chapterEnded` event just before the next
 * chapter starts: the webcam light flicks, or the supervisor says one off
 * line. They reuse the existing LED blink and chat actions, add no save
 * state and fire once per chapter change (a load fires none; a Chapter Select
 * start replays them for the chapters it skips, as play would have). The last chapter ends in the wipe and its ending
 * sequence, not here.
 */
export type Sting =
  | { kind: "led"; blinks: number }
  | { kind: "line"; beat: string };

export const chapterStings: Record<number, Sting> = {
  0: { kind: "led", blinks: 1 },
  1: { kind: "line", beat: "ch1.sting" },
  2: { kind: "led", blinks: 1 },
  3: { kind: "line", beat: "ch3.sting" },
  4: { kind: "led", blinks: 2 },
  5: { kind: "line", beat: "ch5.sting" },
  6: { kind: "led", blinks: 1 },
};

export const stingRules: Rule[] = Object.entries(chapterStings).map(
  ([chapter, sting]) => ({
    id: `ch${chapter}.sting`,
    when: { event: "chapterEnded", chapter: Number(chapter) },
    do: [
      sting.kind === "led"
        ? { ledBlink: sting.blinks }
        : { chat: sting.beat },
    ],
  }),
);
