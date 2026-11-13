# Session 15-7 report (round 15, helper 7)

Scope: D7 (Chapter 5 previous-versions puzzle) and M1 (Chapter 6 ghost
cursor set piece). Started at HEAD 93df5ac. Spoiler-free: mechanics and
components only; story specifics are in audit/SPOILERS_DEV_NOTES.md
(Round 15, helper 15-7).

Commits:

- b509fe8: D7, the Chapter 5 previous-versions puzzle in Properties, with
  unit tests.
- 9593253: M1, the Chapter 6 ghost cursor set piece, with unit tests.
- 16ab8bb: desktop file icons worked out from the desktop's own files
  (with a unit test that they match the full listing), ghost cursor fades
  use the short Reduce Motion duration, the carried file's faded icon,
  the versions tab's "Pin this version" label and button spacing.
- 5770451: route script plays D7 and passes through M1 and recovers;
  test:deductions plays D7 through the UI two ways; the accessibility sweep
  measures the new surfaces; the Reduce Motion check covers the ghost
  cursor.
- This report and the dev notes.

## 1. Roadmap/bug IDs completed

- D7. Every file's Properties dialog now has two tabs, General and
  Previous versions (folders, apps, messages and pages keep the plain
  dialog). Previous versions lists a document's earlier saves newest first
  with their dates; Open shows a version read-only inside the dialog; Copy
  copies its text; Restore puts it in place and keeps the replaced version
  in the list, so a restore can always be undone. Most files say "There are
  no previous versions available", so the tab does not point at anything.
  A Chapter 5 document turns up on the desktop as a file icon (also listed
  in My Files > Desktop) with a new-item dot; opening (or restoring) its
  earlier save solves the puzzle, and the opened version can be pinned
  from the tab ("Pin this version").
  Declared as a DesktopPuzzle: surface task, desktop dot, teaching note in
  Notes, supervisor line and handwritten Notebook line on first encounter,
  open Notebook question answered on solve, payoff feeding a Chapter 5
  page, must-do item with Chapter Select replay and dot, three-tier
  Professor hint (tier 1 names My Files).
- Chapter 5 spacing: the new puzzle is met at the chapter start and feeds
  the chapter's first page; the existing clock puzzle feeds the middle
  page; nothing feeds the last page, so the chapter still ends on a single
  page with no puzzle stacked on it. No page was trimmed or reworded.
- M1. Some time after the Chapter 6 lockdown (30 s, once the supervisor
  has stopped talking) a second cursor, drawn in pixels in cold mint with
  hollow eyes and plainly not the player's, comes down from the camera,
  clicks the desktop document, types it a new name and drags it into the
  Recycle Bin, while the camera light is on. Once per run.
  - Never takes the player's pointer or focus (aria-hidden layer that lets
    every press through); waits while the player holds a button; lets go
    and leaves if the player reaches for the file or the bin, or opens,
    pins or renames it; ends if the chapter moves on or the wipe starts.
  - Never touches anything required: no deduction card, no evidence of any
    kind, nothing a desktop puzzle of the current or a later chapter needs,
    nothing pinned, no draft, nothing on the mounted drive, nothing the
    wipe spares. If its document is pinned it takes the desktop sticky
    note instead (bin only), or does nothing.
  - Everything is undoable: the Recycle Bin always restores what it threw
    away (even with the console's Recovery tool locked by the lockdown),
    and the file's Previous versions list the name it had (Restore gives it
    back); renaming by hand works too. A supervisor line and a Notebook
    line in the player's voice afterwards point at both ways back.
  - Reduce Motion: it fades out and back in at each stop (80 ms fades)
    instead of gliding, and the new name appears at once. Nothing flashes;
    the rename box has no blinking caret.
- Saves: three new optional fields, all with defaults and cleaned on load:
  `versionRestored` (file id to restored save, default empty), `trashed`
  (files thrown in the bin this run, default empty) and `ghost` (the set
  piece's record, default none). If the set piece fired, what it did
  persists and stays undoable after a load; a save made mid-run resumes
  the steps it had left. Saves from inside or after Chapter 5 get the new
  document on load (marked new only in a Chapter 5 save that already had
  marks), so mid-Chapter 5 saves stay completable.
- Owner backup (.scratch/owner-save-backup-2026-11-12, read-only, checked
  against its SHA256SUMS): copies in the scratch folder all load. The two
  autosaves are a fresh Chapter 0 assignment. chapter5.json (the
  checkpoint) and the three Chapter Select files load in Chapter 5 with the
  new document present, must do both Chapter 5 puzzles, and play through
  to the last chapter. %APPDATA%, the running game and release/ were not
  touched.

## 2. Tests

- Unit: 1045 before, 1095 after (66 files), all passing. New
  suites tests/previous-versions.test.ts (version order and contents,
  restore and restore back, nothing lost, tab markup, the tab only on
  files, arrival and dot, solve paths, pin from the tab, Chapter 5 page
  spacing, save repair, pre-marks saves, cleaning, Chapter Select) and
  tests/ghost-cursor.test.ts (never targets a required item in any
  chapter, target choice and pinned fallback, fires once and only after
  the lockdown, each step, undo through the bin with Recovery locked and
  through Previous versions, cancel paths, layer and Reduce Motion checks,
  save/load persistence, mid-run resume, cleaning, Chapter Select). The
  puzzle-hooks suite covers the new record automatically; additions-only
  digests and the content-cut list account for exactly the additions.
- Full check list on the final code: all pass. npm test
  (1095) and npm run build were rerun on the final code, and the build
  output was byte-identical to the build the Electron checks ran against
  (the last source change only moved a comment, merged an import and
  reflowed a line), so those runs stand: test:ipc, test:shell,
  test:windows (drag 163.4 fps with eight windows), test:environment,
  test:a11y (0 contrast failures, lowest 4.68:1 normal text and 3.81:1
  large text; the new puzzle surfaces 4.81:1 lowest; Reduce Motion and
  cutscene checks inside it passed), test:audio, test:probe and the five
  routes (test:ui with E0, A, B, C, D; A to D play the new puzzle and
  recover from the set piece, E0 plays the puzzle). Rerun on the final
  code: test:keyboard (44 checks, 0 failed; the first run had stopped
  when Electron failed to start one of its later instances, with no
  test failure before it, and the rerun on the identical build passed),
  the Reduce Motion check on its own (ghost cursor glides at 514 drawn
  positions without Reduce Motion, 2 with it, fades within the limit),
  and test:deductions (all pages by real pin gestures, the new puzzle
  both ways, 0 renderer errors).

## 3. Not finished

- Nothing in scope is unfinished.

## 4. For Shreya

- Every file's Properties now has a Previous versions tab; one Chapter 5
  file on the desktop has earlier saves worth reading.
- In Chapter 6 something else will move a file on your desktop while you
  watch. Nothing it does is permanent.
- Decide: if you pin the Chapter 6 target file before it comes, the
  cursor goes for the desktop sticky note instead (and does nothing if
  that is pinned too). Keep this, or have it skip pinned files and never
  fall back?
- Decide: the cursor waits 30 seconds after the lockdown. Shorter or
  longer?
- On your next play, check the new supervisor lines, the Notebook lines,
  the surface task wording and the new Notes entry read the way you want.
- Not mine: scripts/extract-canon.py was modified in the working tree by
  something outside this session during the first test run (it is left
  unstaged and untouched); please check whether you or another tool
  changed it.
