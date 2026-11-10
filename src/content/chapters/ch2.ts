import { chapterRules, MustDo, ObjectiveDef, Rule } from "../rules";
import { chatDeliveries } from "../pins";
import { episodeMaterials, relayThreads } from "./taskLists";

// Chapter 2 — "Dead Air".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch2.episodes",
    text: "Review Episodes 1–4 rough cuts",
    // Each episode counts once its recording or its transcript is opened.
    counter: { of: { openedAny: episodeMaterials(1, 4) }, target: 4 },
  },
  {
    id: "ch2.threads",
    text: "Tag each Relay thread",
    counter: { of: { tagged: relayThreads }, target: relayThreads.length },
  },
];

/**
 * The chapter cannot end until these hold (see MustDo). The supervisor line
 * a later chapter needs as a card is earned here, by reading or listening to
 * the episode it comments on.
 */
export const mustDo: MustDo[] = chatDeliveries
  .filter((d) => d.fromChapter === 2 && !d.reply)
  .map((d) => ({
    id: `ch2.line.${d.evidenceId}`,
    done: { said: d.evidenceId },
    line: d.evidenceId,
    note: "I feel like I’m missing something from that podcast… maybe I should go back to Waveline.",
  }));

/** Timed supervisor lines (see pins.ts): opening a file schedules, playback sends. */
const deliveryRules: Rule[] = chatDeliveries.flatMap((d) => [
  ...(d.onOpen
    ? [
        {
          id: `delivery.${d.evidenceId}.open`,
          when: {
            event: "fileOpened" as const,
            id: d.onOpen,
            chapter: { min: d.fromChapter },
          },
          if: { not: { said: d.evidenceId } },
          do: [{ sayEvidence: d.evidenceId, delay: d.delay ?? 0 }],
        },
      ]
    : []),
  ...(d.playback
    ? [
        {
          id: `delivery.${d.evidenceId}.playback`,
          when: {
            event: "playback" as const,
            id: d.playback.file,
            atLeast: d.playback.at,
            chapter: { min: d.fromChapter },
          },
          if: { not: { said: d.evidenceId } },
          do: [{ sayEvidence: d.evidenceId }],
        },
      ]
    : []),
]);

export const rules = chapterRules(2, [
  {
    id: "ch2.greeting",
    when: { event: "chapterStarted" },
    do: [
      { toast: "Season 2 audio indexing complete." },
      { chat: "ch2.greeting" },
    ],
  },
  {
    // A one-frame flicker at every chapter change from here on.
    id: "ch2.flicker",
    when: { event: "chapterStarted", chapter: { min: 2 } },
    do: [{ playSetPiece: "flicker" }],
  },
  {
    // Tagging any message thread earns the Metadata Inspector.
    id: "ch2.threadTagged",
    when: { event: "fileTagged", app: "Relay", chapter: { min: 2 } },
    if: { notFlag: "threadTagged" },
    do: [
      { setFlag: "threadTagged" },
      { sfx: "unlock" },
      { chat: "ch2.metadata" },
    ],
  },
  {
    id: "ch2.devanFlagged",
    when: {
      event: "fileTagged",
      id: "Devan",
      value: "Sensitive",
      chapter: { min: 0 },
    },
    if: { notFlag: "flaggedDevan" },
    do: [{ setFlag: "flaggedDevan" }],
  },
  {
    id: "ch2.devanPush",
    when: {
      event: "fileOpened",
      id: ["E_DEVAN_THREAT", "E_WREN_0304"],
      chapter: { min: 2, max: 4 },
    },
    once: true,
    do: [{ chat: "ch2.devan" }],
  },
  ...deliveryRules,
  {
    id: "ch2.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch2.nudge" }],
  },
]);
