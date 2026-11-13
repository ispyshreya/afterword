import type { Beat } from "./types";

// Chapter 5 — Undertow. Marcus: still lowercase, fewer jokes, pushing.

export const ch5: Beat[] = [
  {
    id: "ch5.sting",
    lines: ["just checking you're still there."],
  },
  {
    // The contact list on the Desktop (chapters/ch5.ts).
    id: "ch5.contacts",
    lines: [
      "see? even wren didn't want the producer around at the end. family gets that file as is, no edits",
    ],
  },
  {
    // The note that closed itself (chapters/ch5.ts).
    id: "ch5.timedNote",
    lines: [
      "those timed notes lock for good once they expire. clock drift probably made it worse. it's a to-do list, let it go",
    ],
  },
  {
    id: "ch5.greeting",
    lines: [
      "if you think anyone's responsible, file it here, we pass reports to the authorities. honestly? the producer lied about being there. just saying.",
    ],
    choices: [
      {
        id: "think",
        label: "I'll think about it.",
        flags: ["reportConsidered"],
        reply: ["no pressure. trust your gut"],
      },
      {
        id: "how",
        label: "How do you know she lied?",
        flags: ["askedHowHeKnew"],
        reply: ["the door log. it's right there in Hearth Home."],
      },
      {
        id: "notMyJob",
        label: "Isn't that a job for the police?",
        flags: ["deferredToPolice"],
        reply: ["that's literally who we send it to. we're on the same side"],
      },
    ],
    closes: { chapter: 6 },
  },
  {
    id: "ch5.forwarded",
    lines: ["got it, forwarded :)"],
  },
  // Opening something he keeps an eye on while the light is on
  // (chapters/stealth.ts). Questions only; he never says how he knows.
  {
    id: "ch5.caught1",
    lines: ["hey, quick one. what are you reading right now?"],
  },
  {
    id: "ch5.caught2",
    lines: ["that's not on today's list. what are you looking for?"],
  },
  {
    id: "ch5.caught3",
    lines: ["you keep wandering off the list. anything you want to tell me?"],
  },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    id: "ch5.queueClear",
    lines: ["that's everything for today. take a breather, you've earned it."],
  },
];
