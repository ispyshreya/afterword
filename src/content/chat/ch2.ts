import type { Beat } from "./types";

// Chapter 2 — Dead Air. Marcus: lowercase, helpful, steering.

export const ch2: Beat[] = [
  {
    // The memo that opens as noise (chapters/ch2.ts).
    id: "ch2.misnamed",
    lines: [
      "oh that one's just corrupted, the old recorder did that constantly lol. skip it, nobody's going to miss a garbled file",
    ],
  },
  {
    id: "ch2.greeting",
    lines: [
      "the rough cuts finished indexing! can you review eps 1-4 for the family archive?",
      "and tag each Relay thread while you're in there. Personal, Financial, whatever fits :)",
    ],
    choices: [
      {
        id: "listen",
        label: "I'll listen to them properly.",
        flags: ["willListenEpisodes"],
        reply: [
          "aw. honestly most executors skim. transcripts are right there if you're in a hurry",
        ],
      },
      {
        id: "skim",
        label: "Do I need to listen to all of it?",
        flags: ["askedToSkim"],
        reply: [
          "nah, skim the transcripts. you're cataloging, not reviewing lol",
        ],
      },
    ],
    closes: { chapter: 3 },
  },
  {
    id: "ch2.metadata",
    lines: [
      "here, metadata inspector, so your exports have proper timestamps for the police packet.",
    ],
    choices: [
      {
        id: "thanks",
        label: "Thanks.",
        flags: ["thankedForInspector"],
        reply: ["anytime!"],
      },
      {
        id: "police",
        label: "Police packet?",
        flags: ["askedPolicePacket"],
        reply: [
          "standard stuff. families sometimes want everything in one place for the detectives. we make it easy",
        ],
      },
    ],
    closes: { chapter: 4 },
  },
  {
    id: "ch2.devan",
    lines: [
      "ex-boyfriend. it's always the ex. tag that thread Sensitive, the family will want it for police.",
    ],
    choices: [
      {
        id: "tag",
        label: "I'll tag it.",
        flags: ["agreedToFlagDevan"],
        reply: ["good call"],
      },
      {
        id: "wait",
        label: "Shouldn't the police decide that?",
        flags: ["pushedBackOnDevan"],
        reply: ["sure sure. we just make their job easier :)"],
      },
    ],
    closes: { chapter: 4 },
  },
  {
    id: "ch2.nudge",
    lines: [
      "checking in! episodes 1-4 and the Relay tags are all that's left on your list. no pressure, the dead are very patient lol",
    ],
  },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    id: "ch2.queueClear",
    lines: ["queue's empty! go stretch, grab a snack, that's it for today :)"],
  },
];
