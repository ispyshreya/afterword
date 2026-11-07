import type { Beat } from "./types";
import { persona } from "./persona";

// Chapter 7 — TIDEPOOL. Marcus: capitals, flat, final.

export const ch7: Beat[] = [
  {
    id: "ch7.greeting",
    lines: ["You've spent enough time with her. Finish the assignment."],
    choices: [
      {
        id: "almost",
        label: "I'm almost done.",
        flags: ["stalledMarcus"],
        reply: ["Good."],
      },
      {
        id: "after",
        label: "What happens to her files afterwards?",
        flags: ["askedAboutAfter"],
        reply: ["They're wiped. That's the job."],
      },
    ],
    closes: { mounted: true },
  },
  {
    id: "ch7.wipe",
    lines: ["I'm sorry it came to this. It isn't personal."],
  },
];

/**
 * Lines that belong to ending sequences rather than the live chat.
 * `finaleTypingMs`: in the good endings, his chat window shows the typing
 * indicator this long, then closes on its own.
 */
export const endingChat = {
  /** By the end, the player knows who he is. */
  speaker: persona(7),
  finaleTypingMs: 4000,
  lastWord: "Smart. She'd have liked you.",
};
