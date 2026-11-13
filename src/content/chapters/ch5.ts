import {
  Action,
  chapterRules,
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleTasks,
} from "../rules";
import { revealedFlag } from "../index";
import {
  CONTACTS_DRAFT,
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
  laptopNote,
  timedNote,
  versionsNote,
} from "../recovered";
import { VERSIONS_TOOL, versionKey } from "../versionKeys";
import { episodeMaterials } from "./taskLists";

// Chapter 5 — "Undertow". The false ending lives here.

export const tasks: ObjectiveDef[] = [
  {
    id: "ch5.report",
    text: "Submit an incident report if appropriate",
    counter: { of: { flags: ["reportFiled"] }, target: 1 },
  },
  {
    id: "ch5.recordings",
    text: "Review the remaining recordings",
    // Each episode counts once its recording or its transcript is opened.
    counter: { of: { openedAny: episodeMaterials(5, 8) }, target: 4 },
  },
];

/**
 * A note that closed itself on a date by the laptop's own clock (content/
 * recovered.ts). Opening its card in Notes while the desktop clock reads a
 * moment before that date opens it for good. The clock is the tray's Date &
 * time panel; story time never moves (engine/systems/clock.ts).
 */
export const TIMED_SOLVED = revealedFlag(timedNote.id);
export const TIMED_SEEN_NOTE =
  "That note closed itself the night it was written… by the laptop’s clock. A laptop only knows the time it’s told.";
export const TIMED_HINT = "ch5.timedNote";
export const timedHints: readonly [string, string, string] = [
  "Professor is asleep on the closed note in Notes. It goes by the laptop’s clock, not by the real day.",
  "Wren’s list of the laptop’s habits in Notes says what her timed notes follow. The clock in the taskbar opens Date & time.",
  "Click the taskbar clock, switch off Set time automatically, choose any day before the note closed, apply, then open the note in Notes again.",
];
export const timedHintOpen: Condition = {
  all: [{ chapter: 5 }, { opened: timedNote.card }, { notFlag: TIMED_SOLVED }],
};

/** The note as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const timedPuzzle: DesktopPuzzle = {
  id: TIMED_HINT,
  chapter: 5,
  hooks: [
    {
      task: {
        id: "ch5.expiredNotes",
        text: "Clear expired notes out of Notes",
        counter: { of: { opened: [timedNote.card] }, target: 1 },
        doneWhen: { flag: TIMED_SOLVED },
      },
    },
    // The closed card's new-item mark (content/news.ts newsKey).
    { dot: `Notes::${timedNote.card}` },
    { note: laptopNote.id },
  ],
  question: "Why did that note in Notes lock itself before I could read it?",
  met: { opened: timedNote.card },
  solved: { flag: TIMED_SOLVED },
  answer:
    "It only wanted the laptop’s clock turned back. And Wren wrote down how she locked her session notes… that’s how they open.",
  payoff: { item: timedNote.id, feeds: "D5.2" },
  mustDo: {
    id: "ch5.timedNote",
    done: { flag: TIMED_SOLVED },
    note: "There’s a note in Notes that locked itself before I could read it. I wonder what day the laptop thinks it is.",
  },
  hints: timedHints,
  hintOpen: timedHintOpen,
};
/**
 * A document whose last save is not the one that matters (content/
 * recovered.ts). It turns up on the Desktop as the chapter starts; its
 * Properties keep the earlier saves (content/versions.ts). Opening, or
 * restoring, the evening save from Previous versions solves it.
 */
export const VERSIONS_SOLVED = revealedFlag(CONTACTS_DRAFT);
export const VERSIONS_SEEN_NOTE =
  "Wren’s emergency contacts were saved at 1:47 in the morning, the night she died… and they say not to let Tess in. That doesn’t sound like the rest of this laptop.";
export const VERSIONS_HINT = "ch5.previousVersions";
export const versionsHints: readonly [string, string, string] = [
  "Professor is asleep on a file on the Desktop. My Files remembers every time a document was saved, even when the document forgets.",
  "Wren’s note about older saves in Notes says where Bramble keeps them. A file’s Properties has a Previous versions tab.",
  "Right-click emergency_contacts.txt on the Desktop, choose Properties, open Previous versions, select the save from February 6 and choose Open.",
];
export const versionsHintOpen: Condition = {
  all: [{ chapter: 5 }, { opened: CONTACTS_FILE }, { notFlag: VERSIONS_SOLVED }],
};
/** The tool report that opens the evening save. */
export const DRAFT_VERSION_KEY = versionKey(CONTACTS_FILE, CONTACTS_DRAFT_SAVE);

/** The earlier save as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const versionsPuzzle: DesktopPuzzle = {
  id: VERSIONS_HINT,
  chapter: 5,
  hooks: [
    {
      task: {
        id: "ch5.contacts",
        text: "Confirm Wren’s emergency contacts for the family",
        counter: { of: { opened: [CONTACTS_FILE] }, target: 1 },
        doneWhen: { flag: VERSIONS_SOLVED },
      },
    },
    // The file turns up on the Desktop with a new-item mark (content/news.ts).
    { dot: `Desktop::${CONTACTS_FILE}` },
    { note: versionsNote.id },
  ],
  question: "Why do Wren’s emergency contacts sound so unlike her?",
  met: { opened: CONTACTS_FILE },
  solved: { flag: VERSIONS_SOLVED },
  answer:
    "Someone saved over her list at 1:47 AM, after her heart had stopped. Her own save from that evening says Tess has the door code, and that Tess is the one who would come if she went quiet.",
  payoff: { item: CONTACTS_DRAFT, feeds: "D5.1" },
  mustDo: {
    id: "ch5.previousVersions",
    done: { flag: VERSIONS_SOLVED },
    // A player meets it by opening the file.
    replay: [{ chat: "ch5.contacts" }, { notebookNote: VERSIONS_SEEN_NOTE }],
    note: "Wren’s contact list in My Files doesn’t sound like her. I wonder what it said before its last save.",
  },
  hints: versionsHints,
  hintOpen: versionsHintOpen,
};
// Met at the chapter start and feeding its first page; the timed note
// feeds the middle page, so the chapter ends on its last page alone.
export const puzzles: DesktopPuzzle[] = [versionsPuzzle, timedPuzzle];
tasks.push(...puzzleTasks(puzzles));
export const mustDo: MustDo[] = puzzles.map((p) => p.mustDo);

/** People an incident report can never reach. */
const staff = ["marcus", "kessler"];
/** Accusing this person in Chapter 5 closes the case. */
const accused = ["tess", "callie"];
const forwarded: Action[] = [
  { chat: "ch5.forwarded" },
  { notebookNote: "…did that feel right?" },
];

export const rules = chapterRules(5, [
  {
    // The document shows up on the Desktop (its mark says it is new).
    id: "ch5.contactsArrive",
    when: { event: "chapterStarted" },
    if: { notFlag: revealedFlag(CONTACTS_FILE) },
    do: [{ revealFile: CONTACTS_FILE }],
  },
  {
    id: "ch5.contactsSeen",
    when: { event: "fileOpened", id: CONTACTS_FILE },
    once: true,
    if: { notFlag: VERSIONS_SOLVED },
    do: [{ chat: "ch5.contacts" }, { notebookNote: VERSIONS_SEEN_NOTE }],
  },
  {
    id: "ch5.contactsDraft",
    when: {
      event: "toolUsed",
      id: VERSIONS_TOOL,
      value: DRAFT_VERSION_KEY,
      chapter: { min: 5 },
    },
    if: { notFlag: VERSIONS_SOLVED },
    do: [{ revealFile: CONTACTS_DRAFT }, { sfx: "unlock" }],
  },
  {
    id: "ch5.greeting",
    when: { event: "chapterStarted" },
    do: [{ checkpoint: true }, { chat: "ch5.greeting" }],
  },
  {
    id: "ch5.reportFiled",
    when: { event: "reportSubmitted", chapter: { min: 5 } },
    if: { notFlag: "reportFiled" },
    do: [{ setFlag: "reportFiled" }],
  },
  {
    id: "ch5.accused",
    when: { event: "reportSubmitted", id: accused },
    do: [{ setFlag: "accusedTess" }, { endGame: "E0" }],
  },
  {
    id: "ch5.bounced",
    when: { event: "reportSubmitted", id: staff, chapter: { min: 5 } },
    do: [
      {
        toast:
          "Report bounced: Afterword staff can't be reported through Afterword systems.",
      },
    ],
  },
  {
    id: "ch5.forwarded",
    when: { event: "reportSubmitted", notId: [...staff, ...accused] },
    do: forwarded,
  },
  {
    id: "ch5.forwardedLater",
    when: { event: "reportSubmitted", notId: staff, chapter: { min: 6 } },
    do: forwarded,
  },
  {
    id: "ch5.decryptor",
    when: { event: "deductionSolved", id: "D5.1" },
    do: [{ unlockTool: "Decryptor" }],
  },
  {
    id: "ch5.sessionOpened",
    when: {
      event: "toolUsed",
      id: "Decryptor",
      value: "unlocked",
      chapter: { min: 0 },
    },
    if: { notFlag: "sessionDecrypted" },
    do: [{ setFlag: "sessionDecrypted" }],
  },
  {
    id: "ch5.timedNoteSeen",
    when: { event: "fileOpened", id: timedNote.card, chapter: { min: 5 } },
    once: true,
    if: {
      all: [
        { notFlag: TIMED_SOLVED },
        { not: { clockBefore: timedNote.closes } },
      ],
    },
    do: [{ chat: "ch5.timedNote" }, { notebookNote: TIMED_SEEN_NOTE }],
  },
  {
    id: "ch5.timedNoteOpened",
    when: { event: "fileOpened", id: timedNote.card, chapter: { min: 5 } },
    if: {
      all: [{ notFlag: TIMED_SOLVED }, { clockBefore: timedNote.closes }],
    },
    do: [{ revealFile: timedNote.id }, { sfx: "unlock" }],
  },
  {
    id: "ch5.watching",
    when: { event: "deductionSolved", id: "D5.3" },
    do: [{ ledBlink: 2 }],
  },
]);
