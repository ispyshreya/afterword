# Session 15-1 report (round 15, helper 1)

Scope: the proof slice S1, S2, S3, S8 (Chapter 3), D2 (Chapter 2), D6
(Chapter 5). Started at HEAD 6084759. Spoiler-free: mechanics and
components only; story specifics are in audit/SPOILERS_DEV_NOTES.md
(Round 15, helper 15-1).

Commits:

- 2a6f4ca: S1, S2, S3, S8, D2, D6: watched state, file rename, desktop
  clock, with unit tests.
- ccd5573: route script plays the three desktop puzzles.
- 9650fba: accessibility sweep covers the new dialogs and card;
  test:deductions starts chapters with their desktop puzzle done.
- This report and the dev notes.

## 1. Roadmap/bug IDs completed

- S1. Watched state (src/engine/systems/watch.ts, save field
  `watchedUntil`). In Chapter 3, opening an item in one of ten apps can
  start it: the camera light comes on and the supervisor comments within
  seconds on what was just opened. At most three times a chapter (the
  existing smart-home log reaction counts as one), only after 20 s in the
  chapter, 20 s rest between, never during a scripted long silence. Rule
  conditions `watched`, `watchRested`, `chapterTime`, `chatFree` and the
  `watch` action are general, for later items to reuse.
- S2. While watched the tray ghost's eyes are open (closed otherwise, a new
  16 px sprite drawn in code) and the fan hum rises through the ambience
  mix, so the Ambience volume setting applies.
- S3. After the second time a handwritten Notebook line in the player's
  voice records the pattern; it is a new Chapter 3 must-do item, so the
  chapter holds (with a held note naming an app) until it happens.
- S8. Professor hint in the Notebook from the first time until noticed (or
  while held); tier 1 is exactly the requested line. The light blinks
  slowly; Reduce Flashing turns it into a soft fade; Reduce Motion holds it
  steady (tested in CSS and seen in the real UI).
- D2. My Files has Rename (context menu and F2) with an in-OS dialog that
  refuses empty names, the reserved characters, over-long names, a
  trailing full stop and duplicates in the folder. A file's name ending now
  decides how it opens: a wrong ending gives a styled "doesn't match its
  name" viewer until it is named back. A Chapter 2 file that reads as noise
  opens as a recording once given an audio ending, and then also lists in
  Waveline. Taught by a new Notes entry, the file's size and type, a
  supervisor line on opening it and a Notebook line; new must-do item and
  three-tier hint (tier 1 names My Files). Save field `renamed`.
- D6. The tray clock is now a button opening a styled Date & time panel
  (Set time automatically, date, time, Apply, Close; refuses days that do
  not exist). It sets only the desktop's own clock (save field
  `osClockOffset`); story time, chat times, evidence dates and save times
  are unchanged (tested). A Chapter 5 Notes entry shows as a closed card and
  opens when the desktop clock reads before its closing time; once open it
  stays open. Supervisor line, Notebook line, new must-do item and
  three-tier hint (tier 1 names Notes).
- Marks: recordings and notes that turn up, and the closed card, carry the
  "new" dot in Waveline and Notes (story-agnostic rule in content/news.ts).
- Chapter Select: each chapter start replays the earlier puzzles as a
  player does them (new `replay` field on must-do items); verified in the
  real UI from Chapter Select for Chapters 2, 3 and 5.

Old saves: the read-only 2026-11-11 backup was verified against its
SHA256SUMS before and after; copies in a temp folder (autosave, previous
autosave, checkpoint) load with the three new fields at their defaults and
every solved page kept. %APPDATA% was not touched.

## 2. Tests

- Unit: 821 before, 852 after (54 files), all passing. New suite
  tests/desktop-puzzles.test.ts; gate, route, Chapter Select, leak and
  baseline tests account for the additions (baselines exclude exactly the
  new items and compare the one changed rule in its earlier shape).
- Full check list, all passing: build; test:ipc; test:shell;
  test:windows (drag fps with 8 windows 162.7); test:environment;
  test:a11y (6 corruption levels, 35 reader states, 0 missing, 0 contrast
  failures, lowest normal text 4.68:1, lowest large 3.81:1); test:keyboard;
  test:audio; test:probe; test:deductions (0 renderer errors); routes E0,
  A, B, C, D (each plays all three puzzles where its chapters are on the
  route, 0 renderer errors).

## 3. Not finished

- Nothing in scope is unfinished.
- The earlier one-off light blinks (a Chapter 3 log entry and a Chapter 5
  page) stay momentary blinks and do not start the watched state.
- The lowest normal-text contrast in the sweep moved from 4.81:1 to 4.68:1
  (still above 4.5:1); the pair was not identified.

## 4. For Shreya

- The tray ghost now has its eyes shut whenever the laptop is not being
  watched, in every chapter.
- A run saved inside Chapter 2, 3 or 5 before this change has to do that
  chapter's new puzzle before the chapter can end (your Chapter 5
  checkpoint included). Later chapters are unaffected.
- On your next play, check the new supervisor lines, the Notebook lines and
  the two new Notes entries read the way you want.

## Continuation 1: CI Route E0

1. Root cause: a route-script assumption, not an app bug. Pressing Escape
   closes the top window, which stays in the page for its short exit
   animation. The script's close-everything loop counted that fading frame
   as a window. On a slower machine the fading frame was still there when
   the loop closed the last real window, so the loop then saw one "window"
   left, none of them active, and timed out trying to close it. The app was
   correct throughout: the remaining window became active at once and a
   fading frame is never active. Reproduced locally with a 4x CPU
   throttle; the fixed loop passed the same repro repeatedly.
2. Fix: the loop counts only windows that are still open (not fading
   out). No retries or longer timeouts were added.
3. Checks, all passing: npm test (852), build, test:shell, routes E0, A,
   B, C, D (0 renderer errors each).
