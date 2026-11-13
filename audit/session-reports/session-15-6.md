# Session 15-6 report (round 15, helper 6)

Scope: D4 (Chapter 4 image-adjust puzzle) and D5 (Chapter 4 corkboard
timeline puzzle), plus the Chapter Select new-item dot gap and a vitest
scratch-folder fix. Started at HEAD c2cc7e8. Spoiler-free: mechanics and
components only; story specifics are in audit/SPOILERS_DEV_NOTES.md
(Round 15, helper 15-6).

Commits:

- 4bdddcb: test: vitest ignores scratch folders.
- 9c1db8e: Chapter Select starts carry the new-item dots their desktop
  puzzles arrive with (Chapters 3, 4 and 5).
- 280949f: D4, the Chapter 4 image-adjust puzzle in Snapshots, with unit
  tests.
- 5437b33: D5, the Chapter 4 corkboard timeline puzzle, with unit tests.
- 84349a6: route script plays both puzzles through the real UI; the
  accessibility sweep measures them.
- ca8fd99: shorter status line while the string is being tied (it was cut
  off in narrow windows).
- This report and the dev notes.

## 1. Roadmap/bug IDs completed

- D4. Snapshots has an Adjust button above every photo: a styled panel
  with Brightness and Contrast sliders (native range inputs in the Bramble
  OS slider style, arrow keys move them in steps of 5) and a Reset. The
  adjustment is applied to the picture's own pixels. A Chapter 4 photo is
  drawn in code into real pixels (a small pixel font for its writing); as
  taken it is nearly black and the writing measures about 1:1 against the
  page. The game measures the writing-to-page contrast on the adjusted
  pixels; at 3:1 or better it counts as read, the words appear under the
  photo, and the photo reopens readable afterwards. Contrast alone,
  darkening, or turning both all the way up never reads; a band of
  settings does. With Reduce Flashing on, the picture follows the sliders
  in small steps, so a jump from dark to bright never lands in one frame.
  The photo arrives with a new-item dot in Snapshots (Snapshots can now
  carry item marks for things that turn up in it; the dot sits beside the
  file name, never over the picture).
- D5. From Chapter 4 the Corkboard has a strip of the player's own index
  cards along the bottom of the board, with no times written on them;
  each card names the app where its time can be found. Click a card, or
  focus it and press Enter, to tie the red string's loose end to it; or
  drag from the loose end to the next card. "Undo last string" and "Take
  the string down" are always there, so it is never a dead end. A
  finished wrong string says how many strings run forward in time, never
  which; a status line is read out as it changes. In order, the cards show
  their times and the night can be opened in the reader (and pinned). The
  order is computed from canon times; canon is unchanged. The strip leaves
  with the board in the wipe.
- Both follow the puzzle hook rule as DesktopPuzzle records: hook (a
  surface task each; D4 also a new-item dot and a teaching note in Notes),
  an open Notebook question on first encounter that becomes a short answer
  in the player's voice on solve, and a payoff that helps with a page of
  Chapter 4. Supervisor line and handwritten Notebook line on first
  encounter; must-do item (chapter gating) with Chapter Select replay;
  three-tier Professor hint (tier 1 names Snapshots and the Corkboard).
- Chapter 4 spacing (plan: never stack a big puzzle and a big page at a
  chapter end): both puzzles are met at the chapter start. The timeline
  feeds the chapter's first, small page and the image puzzle feeds its
  last, big one, so the chapter still ends on a single big page. No page
  was trimmed or reworded; nothing else in Chapter 4 changed.
- Chapter Select dot gap (15-5 known gap, fixed for all chapter puzzles):
  a chapter started from Chapter Select now marks exactly the new-item
  dots its desktop puzzles declare (Chapter 3 memo, Chapter 4 photo,
  Chapter 5 note), with their app icon dots. Loads still mark nothing new.
- vitest now skips git-ignored working folders (.scratch, release,
  dist-electron, test-results, playwright-report, local save and profile
  folders), so stray copies of test files there no longer run.
- Saves: one new field, `corkString` (the tied string, a list of card
  ids), optional, default empty; damaged values are cleaned on load.
  Saves from inside or after Chapter 4 get the photo on load (marked new
  in Chapter 4); a Chapter 4 save loads with no string and can finish both
  puzzles (unit tests build both). The read-only owner backup was verified
  against its SHA256SUMS; copies in the scratchpad (both autosaves, the
  checkpoint and the three Chapter Select files) load, re-encode as valid
  saves and play through to the last chapter with every page solved (two
  start in Chapter 0 and pass through both new puzzles). %APPDATA% and
  release/ were not touched.

## 2. Tests

- Unit: 999 before, 1045 after (64 files), all passing. New suites
  tests/dark-photo.test.ts (pixels: unreadable as taken, readable after
  adjusting, no single-slider or blown-out solve, a band of settings, the
  transcription matches the pixels; panel markup and keyboard steps;
  gentle easing; solve through the store; Chapter Select; older-save
  repair) and tests/night-string.test.ts (canon order, fair play: every
  time readable in its app by Chapter 4; tying rules; feedback never names
  the order; undo, take down and retie; solved string locked; keyboard
  markup; payoff; save repair and cleaning; Chapter Select). The
  puzzle-hooks suite covers both records automatically and now follows
  each puzzle on its own (a chapter can hold two). Baseline tests (content
  cut, additions-only digests, reading route, news marks, hint naming,
  must-do note wording) account for exactly the additions.
- Full check list, all passing on the final code (rerun from scratch
  after the last code commit): build; test:ipc; test:shell; test:windows
  (drag fps with 8 windows 163.0); test:environment; test:a11y (6
  corruption levels, 35 reader states, 0 missing, 0 contrast failures,
  lowest normal text 4.68:1, lowest large 3.81:1; puzzle scope 382 pairs,
  lowest normal 4.81:1); test:keyboard (44 checks); test:audio;
  test:probe; test:deductions; routes E0, A, B, C, D (each plays all
  seven desktop puzzles on its route, 0 renderer errors).

## 3. Not finished

- Nothing in scope is unfinished.
- The new photo's raw darkness was tuned so pencil and page are two
  levels apart out of 255 near black (measured 1.01:1). On an OLED screen
  in a dark room that might still be faintly visible to a very sharp eye;
  worth a glance on your next play.

## 4. For Shreya

- Snapshots now has an Adjust button (brightness and contrast) on every
  photo, and the Corkboard has a strip of your own cards from Chapter 4.
- A run saved inside Chapter 4 before this change has to do both new
  puzzles before the chapter can end.
- Decide whether a finished wrong string should keep saying how many
  strings run forward in time (current, friendlier) or only say that the
  order is wrong (stricter).
- On your next play, check the two new supervisor lines, Notebook lines,
  surface task wordings and the new Notes entry read the way you want.
