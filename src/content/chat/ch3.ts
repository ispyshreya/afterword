import type { Beat } from "./types";

// Chapter 3 — Ghost in the Machine. Marcus: still lowercase; the first crack.

export const ch3: Beat[] = [
  {
    id: "ch3.sting",
    lines: ["you're really thorough, huh. that's good. mostly."],
  },
  {
    id: "ch3.backmask",
    lines: [
      "lol that one sounds like a chipmunk falling down the stairs. one of her sound experiments i think. skip it, it's not for the family",
    ],
  },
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
  // The watched desktop (chapters/ch3.ts): a friendly word about whatever
  // was just opened. Never how he knows.
  {
    id: "ch3.watch.Snapshots",
    lines: ["ooh is that one of her photos? she had such a good eye :)"],
  },
  {
    id: "ch3.watch.Notes",
    lines: [
      "her notes are a whole mood lol. you don't have to read every one, promise",
    ],
  },
  {
    id: "ch3.watch.Postbox",
    lines: ["inbox archaeology! skim it, most of that is newsletters"],
  },
  {
    id: "ch3.watch.Relay",
    lines: [
      "messages are the hardest part of this job honestly. take a breath if you need one",
    ],
  },
  {
    id: "ch3.watch.Waveline",
    lines: ["ooh the podcast stuff. her voice is so calming right?"],
  },
  {
    id: "ch3.watch.Driftwood",
    lines: ["browser history is mostly recipes and cat videos, trust me lol"],
  },
  {
    id: "ch3.watch.Calendar",
    lines: ["her calendar was PACKED. no idea how she kept up"],
  },
  {
    id: "ch3.watch.Pulse",
    lines: ["health data's on the boring list, you can skim that one :)"],
  },
  {
    id: "ch3.watch.Tally",
    lines: ["spreadsheets lol. she color coded everything didn't she"],
  },
  {
    id: "ch3.watch.MyFiles",
    lines: ["digging through documents! thorough, I like it"],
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
