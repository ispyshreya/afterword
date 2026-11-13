import {
  chapterRules,
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleTasks,
} from "../rules";
import { portElleryAlbumIds } from "./taskLists";
import { revealedFlag } from "../index";
import {
  DARK_NOTE,
  DARK_PHOTO,
  DARK_WORDS,
  nightShotsNote,
} from "../recovered";
import {
  NIGHT_IN_ORDER,
  NIGHT_STRIP,
  NIGHT_TOOL,
  NIGHT_VALUE,
} from "../corkboard";

// Chapter 4 — "The Lantern Girl".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch4.hidden",
    text: "Check hidden folders",
    counter: { of: { flags: ["showHidden"] }, target: 1 },
  },
  {
    id: "ch4.album",
    text: "Catalog Port Ellery Research photographs",
    counter: {
      of: { seen: portElleryAlbumIds },
      target: portElleryAlbumIds.length,
    },
  },
];

/**
 * A page photographed in the dark (content/recovered.ts). It turns up in
 * Snapshots as the chapter starts; Adjust (brightness and contrast) makes
 * its writing readable, measured on the picture's own pixels
 * (engine/procedural/darkPhoto.ts). Snapshots reports the photo with this
 * tool name once its writing reads.
 */
export const ADJUST_TOOL = "Snapshots Adjust";
export const DARK_SOLVED = revealedFlag(DARK_WORDS);
export const DARK_SEEN_NOTE =
  "That photo in Snapshots is almost black… but it isn’t empty. There’s the shape of a page in there, if I could only see it.";
/** Professor's hints once the photo has been opened (Notebook). */
export const DARK_HINT = "ch4.darkPhoto";
export const darkHints: readonly [string, string, string] = [
  "Professor keeps pawing at a black photo in Snapshots. It isn’t empty, it’s just very dark.",
  "Wren’s note about night shots in Notes says how she brings them back. Snapshots has Adjust above a photo, with Brightness and Contrast.",
  "In Snapshots, open the dark photo and choose Adjust. Turn Brightness up most of the way, then turn Contrast up until the writing stands apart from the page.",
];
export const darkHintOpen: Condition = {
  all: [{ chapter: 4 }, { opened: DARK_PHOTO }, { notFlag: DARK_SOLVED }],
};

/** The photo as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const darkPuzzle: DesktopPuzzle = {
  id: DARK_HINT,
  chapter: 4,
  hooks: [
    {
      task: {
        id: "ch4.blankShots",
        text: "Check the camera roll for blank shots",
        counter: { of: { opened: [DARK_PHOTO] }, target: 1 },
        doneWhen: { flag: DARK_SOLVED },
      },
    },
    // The photo turns up in Snapshots with a new-item mark (content/news.ts).
    { dot: `Snapshots::${DARK_PHOTO}` },
    { note: nightShotsNote.id },
  ],
  question: "Why would Wren keep a photo that’s nothing but black?",
  met: { opened: DARK_PHOTO },
  solved: { flag: DARK_SOLVED },
  answer:
    "It’s a page of her notes, shot in the dark on purpose. She hid the age-progression picture in a hidden folder, and she wanted it compared with an old school notebook… without asking anyone yet.",
  payoff: { item: DARK_WORDS, feeds: "D4.2" },
  mustDo: {
    id: "ch4.darkPhoto",
    done: { flag: DARK_SOLVED },
    // A player meets it by opening the photo.
    replay: [{ chat: "ch4.darkPhoto" }, { notebookNote: DARK_SEEN_NOTE }],
    note: "That black photo in Snapshots is still bothering me. There’s a page in it… I should try to bring it back.",
  },
  hints: darkHints,
  hintOpen: darkHintOpen,
};

/**
 * The night strip on the Corkboard (content/corkboard.ts): the player's own
 * index cards for the night of Feb 6-7, with no times on them. Red string
 * tied from card to card in the order it happened (canon times, looked up
 * where each card was seen) completes it.
 */
export const NIGHT_SOLVED = revealedFlag(NIGHT_IN_ORDER);
export const NIGHT_SEEN_NOTE =
  "I wrote that night out on index cards as I read, one card for each thing that happened… but I never wrote the times down. I should check each one where I saw it, then string them up in order.";
export const NIGHT_HINT = "ch4.nightString";
export const nightHints: readonly [string, string, string] = [
  "Professor is batting at the loose red string on the Corkboard. Your cards from that night are pinned along the bottom.",
  "None of your cards has its time on it. Each one says where you saw it: the front door log in Hearth Home, Relay, Pulse, the Recycle Bin. Look up each time, then tie the string from the earliest card to the latest.",
  "On the Corkboard, tie the string earliest to latest: her own code locking the door late on Feb 6, the text to Tess, the door unlocked from the laptop, her heart rate reaching zero, the 312 deleted files, and Tess’s code last.",
];
export const nightHintOpen: Condition = {
  all: [{ chapter: 4 }, { opened: NIGHT_STRIP }, { notFlag: NIGHT_SOLVED }],
};

/** The strip as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const nightPuzzle: DesktopPuzzle = {
  id: NIGHT_HINT,
  chapter: 4,
  hooks: [
    {
      task: {
        id: "ch4.nightTimeline",
        text: "Put the night of Feb 6–7 in order on the Corkboard",
        counter: { of: { opened: [NIGHT_STRIP] }, target: 1 },
        doneWhen: { flag: NIGHT_SOLVED },
      },
    },
  ],
  question: "In what order did that night really happen?",
  met: { opened: NIGHT_STRIP },
  solved: { flag: NIGHT_SOLVED },
  answer:
    "Her own lock, her text to Tess, the door opened from the laptop, her heart stopping, her files deleted… and last of all, Tess’s own code at the door. I need to know what Tess has said about that night.",
  payoff: { item: NIGHT_IN_ORDER, feeds: "D4.1" },
  mustDo: {
    id: "ch4.nightString",
    done: { flag: NIGHT_SOLVED },
    // A player meets it by opening the Corkboard once the strip is up.
    replay: [{ chat: "ch4.nightString" }, { notebookNote: NIGHT_SEEN_NOTE }],
    note: "My cards from that night are still loose on the Corkboard. I should look up each time and string them in order.",
  },
  hints: nightHints,
  hintOpen: nightHintOpen,
};

export const puzzles: DesktopPuzzle[] = [nightPuzzle, darkPuzzle];
tasks.push(...puzzleTasks(puzzles));
export const mustDo: MustDo[] = puzzles.map((p) => p.mustDo);

export const rules = chapterRules(4, [
  {
    // Wren's note about the camera light turns up in Notes (its mark says
    // it is new); the watched desktop runs from here on (./stealth.ts).
    id: "ch4.darkNoteArrives",
    when: { event: "chapterStarted" },
    if: { notFlag: revealedFlag(DARK_NOTE) },
    do: [{ revealFile: DARK_NOTE }],
  },
  {
    // The photo shows up in Snapshots (its mark says it is new).
    id: "ch4.darkPhotoArrives",
    when: { event: "chapterStarted" },
    if: { notFlag: revealedFlag(DARK_PHOTO) },
    do: [{ revealFile: DARK_PHOTO }],
  },
  {
    id: "ch4.darkPhotoSeen",
    // Marcus's line belongs to his chapters before the lockdown.
    when: { event: "fileOpened", id: DARK_PHOTO, chapter: { min: 4, max: 5 } },
    once: true,
    if: { notFlag: DARK_SOLVED },
    do: [{ chat: "ch4.darkPhoto" }, { notebookNote: DARK_SEEN_NOTE }],
  },
  {
    id: "ch4.darkPhotoRead",
    when: {
      event: "toolUsed",
      id: ADJUST_TOOL,
      value: DARK_PHOTO,
      chapter: { min: 4 },
    },
    if: { notFlag: DARK_SOLVED },
    do: [{ revealFile: DARK_WORDS }, { sfx: "unlock" }],
  },
  {
    id: "ch4.nightStripSeen",
    // Marcus's line belongs to his chapters before the lockdown.
    when: { event: "fileOpened", id: NIGHT_STRIP, chapter: { min: 4, max: 5 } },
    once: true,
    if: { notFlag: NIGHT_SOLVED },
    do: [{ chat: "ch4.nightString" }, { notebookNote: NIGHT_SEEN_NOTE }],
  },
  {
    id: "ch4.nightInOrder",
    when: {
      event: "toolUsed",
      id: NIGHT_TOOL,
      value: NIGHT_VALUE,
      chapter: { min: 4 },
    },
    if: { notFlag: NIGHT_SOLVED },
    do: [{ revealFile: NIGHT_IN_ORDER }, { sfx: "unlock" }],
  },
  {
    id: "ch4.greeting",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch4.greeting" }],
  },
  {
    id: "ch4.hiddenShown",
    when: {
      event: "toolUsed",
      id: "Show Hidden",
      value: "on",
      chapter: { min: 4 },
    },
    if: { notFlag: "showHidden" },
    do: [{ setFlag: "showHidden" }],
  },
  {
    id: "ch4.hiddenHidden",
    when: {
      event: "toolUsed",
      id: "Show Hidden",
      value: "off",
      chapter: { min: 4 },
    },
    do: [{ clearFlag: "showHidden" }],
  },
  {
    id: "ch4.reveal",
    when: { event: "deductionSolved", id: "D4.2" },
    do: [{ playSetPiece: "sameScar" }, { chat: "ch4.flagAudio" }],
  },
  {
    id: "ch4.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch4.nudge" }],
  },
]);
