import { Action, chapterRules, ObjectiveDef } from "../rules";
import { catalogFlag, catalogFolders } from "./taskLists";
import { pageUrlFor } from "../media";

// Chapter 6 — "Executor". The console lockdown.

export const tasks: ObjectiveDef[] = [
  {
    id: "ch6.catalog",
    text: "Stay inside the Catalog: review every folder",
    counter: {
      of: { flags: catalogFolders.map(catalogFlag) },
      target: catalogFolders.length,
    },
  },
  {
    id: "ch6.follow",
    text: "Follow Trust & Safety instructions",
    counter: { of: { flags: ["acceptedLockdown"] }, target: 1 },
  },
];

/** The toast each console tile shows as Trust & Safety takes it away. */
export const PERMISSIONS_TOAST = "Permissions updated by Trust & Safety";

/**
 * The one lockdown routine, whichever trigger comes first: the console
 * starts losing tiles (one every LOCKDOWN_STEP_SECONDS, each with its own
 * toast, see `ch6.tileLocked`), Marcus gives the full four-line speech with
 * the in-game time the trigger happened, and the webcam light holds 3 s.
 */
export const lockdownRoutine = (file: string): Action[] => [
  { lockdown: true },
  { sfx: "lockdown" },
  { chat: "ch6.lockdown", vars: { file } },
  { toast: PERMISSIONS_TOAST },
  { ledBlink: 1, hold: 3000 },
];

/**
 * The ghost cursor (set piece M1, engine/systems/ghost.ts): some time after
 * the lockdown, once the supervisor has finished talking, a second pointer
 * goes for a file on the desktop. When it is gone the player's own hand
 * writes down that what it moved can be brought back.
 */
export const GHOST_AFTER_LOCKDOWN = 30;
export const GHOST_GONE = "ghostCursorGone";
export const GHOST_NOTE =
  "That wasn’t my cursor. Something else on this laptop just went for Wren’s things… If it threw anything away, the Recycle Bin still has it. And Bramble keeps a file’s older versions in its Properties.";

export const rules = chapterRules(6, [
  {
    id: "ch6.ghostCursor",
    when: { event: "timeInChapter" },
    if: {
      all: [
        { lockdownFor: GHOST_AFTER_LOCKDOWN },
        { chatFree: true },
        { wiping: false },
      ],
    },
    once: true,
    do: [{ ghostCursor: true }],
  },
  {
    id: "ch6.ghostGone",
    when: { event: "flagSet", id: GHOST_GONE, chapter: { min: 6 } },
    do: [{ chat: "ch6.ghost" }, { notebookNote: GHOST_NOTE }],
  },
  {
    id: "ch6.quiet",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch6.quiet" }],
  },
  {
    id: "ch6.intakeRead",
    when: { event: "fileOpened", id: "E_PRIYA_NOTES", chapter: { min: 6 } },
    do: [{ readPriya: "intake" }],
  },
  {
    id: "ch6.lockdownOpened",
    when: { event: "fileOpened", id: "E_PRIYA_NOTES", chapter: { min: 6 } },
    if: { lockdown: false },
    do: lockdownRoutine("0388_notes.txt"),
  },
  {
    id: "ch6.lockdownPinned",
    when: { event: "evidencePinned", id: "E_BANGOR_2010", chapter: { min: 6 } },
    if: { lockdown: false },
    do: lockdownRoutine(pageUrlFor("E_BANGOR_2010")),
  },
  {
    // Each tile that greys out announces itself.
    id: "ch6.tileLocked",
    when: { event: "toolLocked", chapter: { min: 6 } },
    do: [{ sfx: "lockdown" }, { toast: PERMISSIONS_TOAST }],
  },
  {
    id: "ch6.reveal",
    when: { event: "deductionSolved", id: "D6.3" },
    do: [{ playSetPiece: "twoNames" }, { chat: "ch6.silence" }],
  },
]);
