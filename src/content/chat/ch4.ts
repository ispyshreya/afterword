import type { Beat } from "./types";

// Chapter 4 — The Lantern Girl. Marcus: lowercase, a little too interested.

export const ch4: Beat[] = [
  {
    id: "ch4.nightString",
    lines: [
      "oh nice, you made cards. legal loves a timeline for the closure file. just string them up in order whenever, the times are all in the logs somewhere lol",
    ],
  },
  {
    id: "ch4.darkPhoto",
    lines: [
      "oh that's just a black square lol. pocket shot probably. the family won't want it, you can skip it",
    ],
  },
  {
    id: "ch4.greeting",
    lines: ["family asked if there were hidden photo folders, can you check?"],
    choices: [
      {
        id: "checking",
        label: "Checking now.",
        flags: ["ch4Acknowledged"],
        reply: ["thank you! Show Hidden is in your console"],
      },
      {
        id: "why",
        label: "Why would she hide photos?",
        flags: ["askedHiddenFolders"],
        reply: [
          "people hide all kinds of things. exes, surprises, embarrassing haircuts lol. we don't judge, we just catalog",
        ],
      },
    ],
    closes: { chapter: 5 },
  },
  {
    id: "ch4.flagAudio",
    lines: [
      "wow. good catch. did Wren record Tess saying any of this? flag every audio file straight to me. don't open them, they might be evidence.",
    ],
    choices: [
      {
        id: "sure",
        label: "Sure.",
        flags: ["toldMarcusTruth"],
        reply: ["you're a lifesaver :)"],
      },
      {
        id: "myself",
        label: "I'll keep reviewing them myself.",
        flags: ["keptRecordingsToSelf"],
        reply: [
          {
            text: "suit yourself :)",
            pace: [{ pause: 3000 }, { typing: "auto" }],
          },
        ],
      },
    ],
    closes: { chapter: 6 },
  },
  {
    id: "ch4.nudge",
    lines: [
      "any luck with the hidden folders? the Port Ellery album still needs cataloging too, whenever you get to it",
    ],
  },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    id: "ch4.queueClear",
    lines: [
      "that's everything for today :) take a breather. if anything else turns up, send it my way first",
    ],
  },
];
