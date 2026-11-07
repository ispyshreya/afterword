import { chapterRules, ObjectiveDef } from "../rules";

// Chapter 1 — "Inventory".

export const tasks: ObjectiveDef[] = [
  { id: "ch1.photos", text: "Catalog 40 photographs" },
  {
    id: "ch1.accounts",
    text: "Close Tunebox, CorePDX Gym and Cloudnest Storage",
    doneWhen: {
      all: [
        { closed: "Tunebox" },
        { closed: "CorePDX Gym" },
        { closed: "Cloudnest Storage" },
      ],
    },
  },
  {
    id: "ch1.lockbox",
    text: "Unlock Lockbox for financial closure",
    doneWhen: { flag: "vaultUnlocked" },
  },
  {
    id: "ch1.statements",
    text: "Tag 6 bank statements Financial",
    doneWhen: { tagged: "Financial", min: 6 },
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
          doneWhen: { flag: "recovered" },
        },
      },
    ],
  },
  {
    id: "ch1.restored",
    when: { event: "toolUsed", id: "Recovery", chapter: { min: 1 } },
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
