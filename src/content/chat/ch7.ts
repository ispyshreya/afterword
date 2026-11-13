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
  // Opening something he keeps an eye on while the light is on
  // (chapters/stealth.ts): before the wipe, then in capitals during it.
  { id: "ch7.caught1", lines: ["What are you looking at?"] },
  { id: "ch7.caught2", lines: ["Close that."] },
  { id: "ch7.caught3", lines: ["I said close it."] },
  { id: "ch7.caughtWipe1", lines: ["I SAW THAT."] },
  { id: "ch7.caughtWipe2", lines: ["PUT IT DOWN."] },
  { id: "ch7.caughtWipe3", lines: ["THAT WON'T HELP YOU."] },
  // The wipe's climax: as it escalates he stops sounding like a person at a
  // desk. Capitals only, short, never explaining (content/chapters/ch7.ts
  // schedules them; engine/vfx/climax.ts stages the screen around them).
  { id: "ch7.climax1", lines: ["CLOSE THE DRIVE, 0419."] },
  { id: "ch7.climax2", lines: ["YOU CAN STILL WALK AWAY FROM THIS."] },
  { id: "ch7.climax3", lines: ["STOP. LET IT FINISH."] },
  { id: "ch7.climax4", lines: ["IT'S ALREADY GONE. ALL OF IT."] },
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
