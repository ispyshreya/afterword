// Test helper: the desktop puzzles a chapter needs before it can end
// (chapters ch1, ch2, ch3, ch4, ch5 must-do lists), done with real store actions
// the way a player does them. Ids only; no story prose.
import { content, contentById } from "../src/content";
import { fileNameOf } from "../src/content/filesystem";
import {
  BACKMASK_FILE,
  DARK_PHOTO,
  MISNAMED_FILE,
  MISNAMED_RECORDING,
  timedNote,
} from "../src/content/recovered";
import {
  BACKMASK_MODE,
  WATCH_SECONDS,
  WATCH_SETTLE,
} from "../src/content/chapters/ch3";
import {
  RESET_FORM,
  RESET_TOOL,
  RESET_VALUE,
  resetAccepted,
  securityQuestions,
} from "../src/content/accounts";
import { desktopPuzzles } from "../src/content/chapters";
import { ADJUST_TOOL } from "../src/content/chapters/ch4";
import { DRAFT_VERSION_KEY } from "../src/content/chapters/ch5";
import { CONTACTS_FILE, CONTACTS_DRAFT_SAVE } from "../src/content/recovered";
import { versionsOf, VERSIONS_TOOL } from "../src/content/versions";
import { NIGHT_STRIP, nightOrder } from "../src/content/corkboard";
import {
  READ_SETTINGS,
  writingReadable,
} from "../src/engine/procedural/darkPhoto";
import { useGame } from "../src/engine/state/store";
import { offsetFor } from "../src/engine/systems/clock";

const g = () => useGame.getState();
const ticks = (n: number) => {
  for (let i = 0; i < n; i++) g().tick();
};

/** A day well before the timed note closed. */
export const EARLIER_DAY = "2026-01-15T12:00:00";

/** Ordinary items (no card) a player opens while being watched. */
export const watchedOpens = () => [
  content.find(
    (i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId,
  )!.id,
  content.find((i) => i.app === "Notes" && i.chapter === 0 && !i.evidenceId)!
    .id,
];

/** Rename the misnamed memo so its ending says what it is. */
export function renameMemo() {
  g().rename(MISNAMED_FILE, fileNameOf(contentById[MISNAMED_RECORDING]), "audio");
}

/** Be watched twice: open a photo, wait, open a note. */
export function beWatchedTwice() {
  const [photo, note] = watchedOpens();
  ticks(Math.max(0, WATCH_SETTLE - g().chapterSeconds));
  g().openEvidence(photo);
  ticks(WATCH_SECONDS + WATCH_SETTLE);
  g().openEvidence(note);
}

/** Set the desktop clock back and open the timed note. */
export function openTimedNote() {
  g().setOsClock(offsetFor(EARLIER_DAY, g().playtimeSeconds));
  g().openEvidence(timedNote.card);
}

/** An answer a player could type for each security question. */
export const typedAnswers = () =>
  Object.fromEntries(securityQuestions.map((q) => [q.id, q.accepts[0]]));

/** Open the account reset and answer its questions (what Close Account does). */
export function resetAccount() {
  g().openEvidence(RESET_FORM);
  if (resetAccepted(typedAnswers())) g().useTool(RESET_TOOL, RESET_VALUE);
}

/** Open the flipped memo and set it to play reversed at half speed. */
export function hearBackmask() {
  g().openEvidence(BACKMASK_FILE);
  g().setPlayback(BACKMASK_FILE, BACKMASK_MODE);
}

/**
 * Open the dark photo and adjust it until its writing reads (what
 * Snapshots reports once the adjusted pixels make the writing readable).
 */
export function readDarkPhoto() {
  g().openEvidence(DARK_PHOTO);
  if (writingReadable(READ_SETTINGS)) g().useTool(ADJUST_TOOL, DARK_PHOTO);
}

/** Open the Corkboard's night strip and tie the string card by card in order. */
export function stringTheNight() {
  g().openEvidence(NIGHT_STRIP);
  for (const id of nightOrder) g().tieString(id);
}

/**
 * Open the contact list, then its Properties > Previous versions, and open
 * the evening save (what the tab reports when a version is opened).
 */
export function openEarlierSave() {
  g().openEvidence(CONTACTS_FILE);
  const row = versionsOf(CONTACTS_FILE, g()).find(
    (r) => r.id === CONTACTS_DRAFT_SAVE,
  );
  if (row) g().useTool(VERSIONS_TOOL, DRAFT_VERSION_KEY);
}

/** Whatever the current chapter's desktop puzzles need. */
export function playDesktopPuzzles(chapter = g().chapter) {
  if (chapter === 1) resetAccount();
  if (chapter === 2) renameMemo();
  if (chapter === 3) {
    beWatchedTwice();
    hearBackmask();
  }
  if (chapter === 4) {
    stringTheNight();
    readDarkPhoto();
  }
  if (chapter === 5) {
    openEarlierSave();
    openTimedNote();
  }
}

/** Open what each of this chapter's desktop puzzles is met by (its hook's target). */
export function meetDesktopPuzzles(chapter = g().chapter) {
  for (const p of desktopPuzzles)
    if (p.chapter === chapter && "opened" in p.met) g().openEvidence(p.met.opened);
}
