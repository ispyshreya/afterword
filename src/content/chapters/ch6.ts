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

export const rules = chapterRules(6, [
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
