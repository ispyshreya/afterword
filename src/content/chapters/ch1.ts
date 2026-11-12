import {
  chapterRules,
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleTasks,
} from "../rules";
import { bankStatementIds, photographIds } from "./taskLists";
import { revealedFlag } from "../index";
import {
  loginsNote,
  RESET_EXPORT,
  RESET_FORM,
  RESET_TOOL,
  RESET_VALUE,
} from "../accounts";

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

/**
 * The account with no saved login (content/accounts.ts). Close Account in
 * the console offers its password reset; the security questions are facts
 * of Wren's life found elsewhere on the laptop. The reset brings out the
 * account's export.
 */
export const RESET_SOLVED = revealedFlag(RESET_EXPORT);
export const RESET_SEEN_NOTE =
  "One account has no saved login, just three security questions. They’re about her life… I’ve probably already seen every answer somewhere on this laptop.";
/** Professor's hints once the reset form has been opened (Notebook). */
export const RESET_HINT = "ch1.accountReset";
export const resetHints: readonly [string, string, string] = [
  "Professor is sitting on Close Account in the Executor Console, beside the one account with no saved login.",
  "Wren’s note about logins in Notes says what her reset questions are about. Each answer is somewhere you have already been: her photos, her mail, her browser.",
  "The cat’s name is on his photos in Snapshots. Her mother signs her mail in Postbox. Her Thursday nights are bookmarked in Driftwood. Type each into the reset form in Close Account.",
];
export const resetHintOpen: Condition = {
  all: [{ chapter: 1 }, { opened: RESET_FORM }, { notFlag: RESET_SOLVED }],
};

/** The reset as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const resetPuzzle: DesktopPuzzle = {
  id: RESET_HINT,
  chapter: 1,
  hooks: [
    {
      task: {
        id: "ch1.noLogin",
        text: "Check the account in Close Account that has no saved login",
        counter: { of: { opened: [RESET_FORM] }, target: 1 },
        doneWhen: { flag: RESET_SOLVED },
      },
    },
    { note: loginsNote.id },
  ],
  question: "How do I get into an account nobody saved the password for?",
  met: { opened: RESET_FORM },
  solved: { flag: RESET_SOLVED },
  answer:
    "Her security questions were just her life: the cat, her mom, Thursday nights. And her plan for bad nights says she kept nothing in the house. No pills at all.",
  payoff: { item: RESET_EXPORT, feeds: "D1.1" },
  mustDo: {
    id: "ch1.accountReset",
    done: { flag: RESET_SOLVED },
    // A player meets it by opening the reset form.
    replay: [{ chat: "ch1.accountReset" }, { notebookNote: RESET_SEEN_NOTE }],
    note: "There’s still that account with no saved login in the Executor Console. Its questions are about her… I should go back and answer them.",
  },
  hints: resetHints,
  hintOpen: resetHintOpen,
};
export const puzzles: DesktopPuzzle[] = [resetPuzzle];
tasks.push(...puzzleTasks(puzzles));
export const mustDo: MustDo[] = puzzles.map((p) => p.mustDo);

export const rules = chapterRules(1, [
  {
    id: "ch1.resetSeen",
    // Marcus's line belongs to his early, cheerful chapters.
    when: { event: "fileOpened", id: RESET_FORM, chapter: { min: 1, max: 4 } },
    once: true,
    if: { notFlag: RESET_SOLVED },
    do: [{ chat: "ch1.accountReset" }, { notebookNote: RESET_SEEN_NOTE }],
  },
  {
    id: "ch1.resetDone",
    when: {
      event: "toolUsed",
      id: RESET_TOOL,
      value: RESET_VALUE,
      chapter: { min: 1 },
    },
    if: { notFlag: RESET_SOLVED },
    do: [{ revealFile: RESET_EXPORT }, { sfx: "unlock" }],
  },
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
