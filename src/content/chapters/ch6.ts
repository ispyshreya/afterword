import { Action, chapterRules, ObjectiveDef } from "../rules";

// Chapter 6 — "Executor". The console lockdown.

export const tasks: ObjectiveDef[] = [
  { id: "ch6.catalog", text: "Stay inside the Catalog" },
  { id: "ch6.follow", text: "Follow Trust & Safety instructions" },
];

/** One lockdown routine, whichever trigger comes first. */
const lockdown = (file: string): Action[] => [
  { lockdown: true },
  { sfx: "lockdown" },
  { chat: "ch6.lockdown", vars: { file } },
  { toast: "Permissions updated by Trust & Safety" },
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
    do: lockdown("0388_notes.txt"),
  },
  {
    id: "ch6.lockdownPinned",
    when: { event: "evidencePinned", id: "E_BANGOR_2010", chapter: { min: 6 } },
    if: { lockdown: false },
    do: lockdown("bangordailynews.com/2010/voss-death"),
  },
  {
    id: "ch6.reveal",
    when: { event: "deductionSolved", id: "D6.3" },
    do: [{ playSetPiece: "twoNames" }, { chat: "ch6.silence" }],
  },
]);
