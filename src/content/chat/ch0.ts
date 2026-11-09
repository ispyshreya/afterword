import type { Beat } from "./types";
import { chatDeliveries } from "../pins";

// Chapter 0 — Intake. Marcus: all lowercase, emoticons, dad jokes.

// His early-February trip comes up in passing once the photos are kept
// (pins.ts: a required line, said inside that beat).
const westcoast = chatDeliveries.find((d) => d.inBeat === "ch0.photosDone")!;

export const ch0: Beat[] = [
  {
    id: "ch0.greeting",
    lines: [
      "lol welcome aboard 0419!! ok so the vibe here is gentle + thorough. we're basically digital funeral directors. if you see anything weird just ping me, most 'weird' is sync junk. coffee's on me (metaphorically, I'm in Boston)",
    ],
  },
  {
    id: "ch0.notebook",
    lines: [
      "oh and grab the Notebook app, every executor gets one, great for jotting stuff.",
    ],
    choices: [
      {
        id: "thanks",
        label: "Thanks, I will.",
        flags: ["notebookWelcomed"],
        reply: ["the best executors are the nosy ones. in a nice way :)"],
      },
      {
        id: "why",
        label: "What do people jot down?",
        flags: ["notebookAsked"],
        reply: [
          "names, dates, whatever helps you keep a life straight in your head. it's yours, I never peek",
        ],
      },
    ],
  },
  {
    // Small talk the player can raise whenever they like. Each question once.
    id: "ch0.smalltalk",
    lines: [],
    offer: { before: 7 },
    choices: [
      {
        id: "howLong",
        label: "How long have you been at Afterword?",
        flags: ["askedHowLong"],
        // The trip is his own aside after the photos; he doesn't repeat it.
        reply: [
          "since the very beginning! Danny and I go way back. feels like forever and five minutes at the same time lol",
        ],
      },
      {
        id: "exec0388",
        label: "What happened to EXEC-0388?",
        flags: ["askedAbout0388"],
        offer: { before: 5 },
        reply: [
          "Priya! great kid. got pulled onto a rush job. you're fresh eyes!",
        ],
      },
      {
        id: "advice",
        label: "Any advice for a first assignment?",
        flags: ["askedAdvice"],
        offer: { before: 5 },
        reply: [
          "be gentle, be thorough, and if the family asked for it, keep it. everything else is just data :)",
          "also hydrate. grief work is thirsty work lol",
        ],
      },
    ],
  },
  {
    id: "ch0.nudge",
    lines: [
      "no rush at all! the queue's in the console on the right :) catalog the Desktop folder, close Streamly, keep 5 photos for her mom.",
    ],
  },
  {
    id: "ch0.photosDone",
    lines: [
      "5 for mom. that's gonna mean a lot to her :)",
      { evidence: westcoast.evidenceId },
    ],
    choices: [
      {
        id: "glad",
        label: "I hope so.",
        flags: ["photosHoped"],
        reply: ["it will. trust me, I've done a lot of these"],
      },
      {
        id: "more",
        label: "Should I keep more than five?",
        flags: ["photosAskedMore"],
        reply: [
          "keep as many as feel right! five is just the minimum for the archive",
        ],
      },
    ],
  },
];
