import type { Beat } from "./types";

// Chapter 1 — Inventory. Marcus: lowercase, cheerful, keeps you on the surface.

export const ch1: Beat[] = [
  {
    id: "ch1.sting",
    lines: ["oh, ignore any weird pings. old laptop :)"],
  },
  {
    id: "ch1.accountReset",
    lines: [
      "ugh, that one never had a saved login. family still wants it closed though, so if you can get through the reset questions, go for it. they're always stuff like pet names lol",
    ],
  },
  {
    id: "ch1.greeting",
    lines: [
      "look at you go. ok here's your real queue →",
      "catalog her photos, close the rest of her accounts, and open Lockbox for financial closure. the hint reader should help.",
    ],
    choices: [
      {
        id: "onIt",
        label: "On it.",
        flags: ["ch1Acknowledged"],
        reply: [":)"],
      },
      {
        id: "lockbox",
        label: "What if I can't open Lockbox?",
        flags: ["askedLockboxHelp"],
        reply: [
          "people almost always use a date that matters to them. birthdays, anniversaries. look around her stuff, it's usually hiding in plain sight",
        ],
      },
    ],
    closes: { chapter: 2 },
  },
  {
    id: "ch1.recovery",
    lines: [
      "nice!! financial closure unlocked.",
      "here, Recovery's yours now. if you see family photos in the bin, restore 'em, people delete stuff by accident when they're struggling.",
    ],
    choices: [
      {
        id: "willDo",
        label: "Will do.",
        flags: ["agreedToRestore"],
        reply: ["you're a natural"],
      },
      {
        id: "okay",
        label: "Is it okay to bring back things she deleted?",
        flags: ["askedAboutRestoring"],
        reply: [
          "totally. the family can always let it go later. better kept than lost :)",
        ],
      },
    ],
    closes: { chapter: 3 },
  },
  {
    id: "ch1.deletions",
    lines: [
      "ha, cloud sync does that. ghost deletions. seen it a hundred times. don't sweat it, just catalog what's left.",
    ],
    choices: [
      {
        id: "fine",
        label: "Okay. Back to cataloging.",
        flags: ["acceptedSyncStory"],
        reply: ["that's the spirit"],
      },
      {
        id: "when",
        label: "At that hour of the night?",
        flags: ["questionedDeletions"],
        reply: ["servers don't sleep lol. that's kind of their whole thing"],
      },
    ],
    closes: { chapter: 3 },
  },
  {
    id: "ch1.nudge",
    lines: [
      "how's the inventory going? if you're stuck, Lockbox first. financial closure makes the family's week so much easier",
    ],
  },
  {
    // Marcus's work queue is empty while a Notebook page is still open.
    id: "ch1.queueClear",
    lines: [
      "look at you, queue's all clear! that's everything for today, take a breather :)",
    ],
  },
];
