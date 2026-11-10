import type { Beat } from "./types";

// Chapter 3 — Ghost in the Machine. Marcus: still lowercase; the first crack.

export const ch3: Beat[] = [
  {
    id: "ch3.greeting",
    lines: [
      "run the intake diagnostics for me? just open Process & Log Viewer and screenshot nothing lol, it's automatic.",
      "then review the smart-home accounts for closure.",
    ],
    choices: [
      {
        id: "sure",
        label: "Sure thing.",
        flags: ["ch3Acknowledged"],
        reply: ["you're the best"],
      },
      {
        id: "what",
        label: "What do the diagnostics check?",
        flags: ["askedDiagnostics"],
        reply: [
          "boring stuff! what's running, what's syncing. it's mostly so legal can say we looked :)",
        ],
      },
    ],
    closes: { chapter: 4 },
  },
  {
    id: "ch3.unlockReact",
    lines: [
      "smart-home accounts are the worst to close lol. so many tiny logs. export and shut it down, no need to read them all",
    ],
    choices: [
      {
        id: "ok",
        label: "Okay.",
        flags: ["hearthDismissed"],
      },
      {
        id: "reading",
        label: "I'm reading them anyway.",
        flags: ["hearthReading"],
        reply: ["thorough! love that. just don't get lost in there"],
      },
    ],
    closes: { chapter: 4 },
  },
  {
    // The first crack: a long silence, then a weak excuse, then nothing.
    id: "ch3.firstCrack",
    lines: ["oh that's ours! Afterword intake agent, totally normal."],
    choices: [
      {
        id: "installDate",
        label: "It was installed Oct 3. You got this laptop in March.",
        flags: ["askedInstallDate"],
        reply: [
          {
            text: "clock drift, probably.",
            pace: [{ typing: 9000 }, { pause: 2500 }, { typing: "auto" }],
            holdAfter: 120000,
          },
        ],
      },
      {
        id: "okCool",
        label: "Ok cool.",
        flags: ["acceptedIntakeAgent"],
      },
    ],
    closes: { chapter: 5 },
  },
  {
    id: "ch3.nudge",
    lines: [
      "how're the diagnostics? once those are done it's just the smart-home closure. easy afternoon :)",
    ],
  },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    id: "ch3.queueClear",
    lines: [
      "all done! that's everything for today. take a breather, you earned it :)",
    ],
  },
];
