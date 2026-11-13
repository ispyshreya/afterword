import type { Beat } from "./types";
import { SILENT_TYPING_MS, TITLE_DONE_MS } from "../setpieces";

// Chapter 6 — Executor. Marcus: proper capitals and full stops, no
// emoticons, shorter. The shift is deliberate.

export const ch6: Beat[] = [
  {
    id: "ch6.quiet",
    lines: ["you've been quiet for a while. everything ok over there?"],
    choices: [
      {
        id: "fine",
        label: "All good. Just working.",
        flags: ["reassuredMarcus"],
        reply: ["Good. Keep going."],
      },
      {
        id: "tired",
        label: "Just tired.",
        flags: ["admittedTired"],
        reply: [
          "Take a break if you need one. The files aren't going anywhere.",
        ],
      },
    ],
    closes: { chapter: 7 },
  },
  {
    // The lockdown speech. {file} is what the player opened; {clock} the time.
    id: "ch6.lockdown",
    lines: [
      "You opened {file} at {clock}.",
      "I'd like you to stay inside the Catalog from here on.",
      "This is for your protection. Some of what's on that machine is upsetting, and people who spend too long with the dead start to see patterns that aren't there.",
      "Priya did.",
    ],
    reminder: "I'd like you to stay inside the Catalog from here on.",
    choices: [
      {
        id: "understood",
        label: "Understood.",
        flags: ["acceptedLockdown"],
      },
      {
        id: "where",
        label: "Where is Priya now?",
        flags: ["askedWherePriya"],
        reply: ["Reassigned."],
      },
    ],
    closes: { chapter: 7 },
  },
  {
    // After the last deduction of the chapter: once his title bar has
    // changed, he starts typing and stops (set piece 5).
    id: "ch6.silence",
    lines: [{ ghost: SILENT_TYPING_MS, after: TITLE_DONE_MS }],
  },
  {
    // After the second cursor has been on the desktop (chapters/ch6.ts).
    id: "ch6.ghost",
    lines: ["Intake is tidying the device remotely. Nothing for you to do."],
  },
  // Opening something he keeps an eye on while the light is on
  // (chapters/stealth.ts). Short; he never says how he knows.
  { id: "ch6.caught1", lines: ["What are you reading?"] },
  { id: "ch6.caught2", lines: ["That isn't in the Catalog. Close it."] },
  { id: "ch6.caught3", lines: ["Again. Stay inside the Catalog."] },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    // By now the queue includes his instructions, so he is short with it.
    id: "ch6.queueClear",
    lines: [
      "That's everything for today. Step away from the screen for a while.",
    ],
  },
];
