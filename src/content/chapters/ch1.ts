import { chapterRules, ObjectiveDef } from "../rules";
import { bankStatementIds, photographIds } from "./taskLists";

// Chapter 1 — "Inventory".

export const tasks: ObjectiveDef[] = [
  {
    // A photograph counts once it has been opened or tagged.
    id: "ch1.photos",
    text: "Catalog 10 photographs",
    counter: { of: { seen: photographIds }, target: 10 },
  },
  {
    id: "ch1.accounts",
    text: "Close Tunebox, CorePDX Gym and Cloudnest Storage",
    counter: {
      of: { closed: ["Tunebox", "CorePDX Gym", "Cloudnest Storage"] },
      target: 3,
    },
  },
  {
    id: "ch1.lockbox",
    text: "Unlock Lockbox for financial closure",
    counter: { of: { flags: ["vaultUnlocked"] }, target: 1 },
  },
  {
    id: "ch1.statements",
    text: "Tag 3 bank statements Financial",
    counter: {
      of: { tagged: bankStatementIds, tag: "Financial" },
      target: 3,
    },
  },
];

export const rules = chapterRules(1, [
  {
    id: "ch1.greeting",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch1.greeting" }],
  },
  {
    // Opening Lockbox completes the task and Marcus hands over Recovery.
    id: "ch1.recovery",
    when: { event: "flagSet", id: "vaultUnlocked", chapter: { min: 1 } },
    do: [
      { chat: "ch1.recovery" },
      {
        addObjective: {
          id: "ch1.restore",
          text: "Restore family photos from the Recycle Bin",
          counter: { of: { flags: ["recovered"] }, target: 1 },
        },
      },
    ],
  },
  {
    // Restore All (or restoring the last file of the deleted batch).
    id: "ch1.restored",
    when: {
      event: "toolUsed",
      id: "Recovery",
      value: "all",
      chapter: { min: 1 },
    },
    if: { notFlag: "recovered" },
    do: [
      { setFlag: "recovered" },
      { toast: "Season 2 restored. Audio indexing completes in Chapter 2." },
    ],
  },
  {
    // Priya's second note sits in the Recycle Bin.
    id: "ch1.scratchRestored",
    when: {
      event: "toolUsed",
      id: "Recovery",
      value: "priya_scratch",
      chapter: { min: 1 },
    },
    do: [{ readPriya: "scratch" }],
  },
  {
    id: "ch1.deletionsPinned",
    when: { event: "evidencePinned", id: "E_DELETED_147", chapter: { min: 1 } },
    once: true,
    do: [{ chat: "ch1.deletions" }],
  },
  {
    id: "ch1.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch1.nudge" }],
  },
]);
