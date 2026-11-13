# Session 15-8 report (round 15, helper 8)

Scope: S4, S5, S6, S7 (the watched desktop from Chapter 4 on) and the tray
ghost eyes rule. Started at HEAD 5e8bed2. Spoiler-free: mechanics and
components only; story specifics are in audit/SPOILERS_DEV_NOTES.md
(Round 15, helper 15-8).

Commits:

- 01d36c7: tray ghost eyes follow one rule in every chapter, with unit
  tests per chapter.
- 71a6abf: S4, a Chapter 4 note in Notes; the camera light comes on by
  itself from Chapter 4.
- 4638b8d: S6, the supervisor's status steps away; the light is off then.
- 4134ac3: S5, opening a watched item under the light locks it for a
  minute.
- 4435b24: S7, being seen in Chapters 6-7 hurries the lockdown or
  shortens the wipe.
- 3ad607c: only items read in a reader lock; recordings still count
  during the wipe.
- b71be36: the lock card's countdown follows the clock (found by route
  E0).
- 55f5136: routes, test:deductions, the accessibility sweep and the
  Reduce Motion check cover the new mechanics.
- This report and the dev notes.

## 1. Roadmap/bug IDs completed

- Tray ghost eyes rule. One rule, in every chapter: the tray ghost's eyes
  are open exactly while the camera light is on (the watched state, or a
  one-off blink of the light), and shut otherwise. Before, a one-off blink
  lit the light with the eyes shut. Unit tests render the tray in every
  chapter (0-7): shut unwatched, open watched, shut again after, open for
  a blink; corruption never changes it.
- S4. A note turns up in Notes as Chapter 4 starts (new-item mark; saves
  from before get it on load). It teaches the light and waiting for it to
  go out. From Chapter 4 on, opening something can bring the camera light
  on for 15 s, no sooner than 30 s into a chapter, with 40 s of dark
  between, never during a scripted silence and never while the supervisor
  is away. No chat line goes with it (the Chapter 3 commented version is
  unchanged).
- S6. From Chapter 4 until the lockdown, the supervisor's status steps
  away for the last 45 s of every 150 s of the chapter; anything he says
  brings him back. While away the light is off: a running watch ends, none
  starts, one-off blinks stay dark. The chat header, its idle line and the
  tray tooltip say "away". New rule condition `away`.
- S5. From Chapter 5, opening one of a small set of items while the light
  has already been on 2 s draws a short question from the supervisor
  (three per chapter, the last repeats; he never says how he knows) and
  locks the item for 60 s: the reader shows a "Locked by the device
  administrator" card with a countdown, and the item opens again by
  itself. The opening that brings the light on never counts, and one
  opening reported twice counts once. A handwritten Notebook line the
  first time. Recordings play outside the reader, so they never lock.
  Never a game over; nothing is lost. New rule action `caught` and
  condition `watchedFor`.
- S7. After the Chapter 6 lockdown has begun, being seen brings its next
  tool locks 30 s closer instead (every step it jumps still announces
  itself; once all have locked it changes nothing). During the Chapter 7
  wipe it takes 20 s off the wipe, never leaving less than 90 s, in
  capitals, and nothing locks, so every ending stays in reach. Endings
  logic, canon and passwords unchanged.
- Puzzle hook rule: these are mechanics, not desktop puzzles; nothing is
  required and no chapter is held by them, so no DesktopPuzzle record was
  added. They are taught in-world (the Chapter 4 note, the Notebook line,
  the existing Chapter 3 hint).
- Saves: two new optional fields with defaults, cleaned on load:
  `relocked` (item to the second it opens again, default empty; unknown
  items and non-numbers dropped) and `watchedFrom` (second the current
  watch began, default 0). The away status is worked out from the clock
  and chat, not saved.
- Owner backup (.scratch/owner-save-backup-2026-11-12, read-only):
  SHA256SUMS verified before and after. Copies in .scratch/15-8 all load
  with the new fields at their defaults and play through to the last
  chapter with all 16 pages. %APPDATA%, the running game and release/
  were not touched.

## 2. Tests

- Unit: 1095 before, 1149 after (67 files), all passing. New suite
  tests/stealth.test.ts (tray eyes in every chapter, the Chapter 4 note
  and its arrival, the light coming on from Chapter 4, away cycles and
  their effects, being seen and the lock, its countdown card, the
  question rotation, the Notebook line, the lockdown hurry and the wipe
  cut with its floor, save cleaning). The additions-only digests, the
  content-cut list and one start-of-chapter reveal list account for
  exactly the additions.
- Full check list on the final code (55f5136): npm test (1149), build,
  test:ipc, test:shell, test:windows (drag 163.4 fps with eight windows),
  test:a11y (0 contrast failures, 0 missing states; lowest 4.68:1 normal
  and 3.81:1 large text; the new stealth surfaces 4.68:1 lowest),
  test:keyboard (44 checks, 0 failed), test:audio, test:probe,
  test:deductions (0 renderer errors), the Reduce Motion check (the
  watched light blinks only with neither setting, steady with either) and
  routes E0, A, B, C, D (0 renderer errors; E0 is seen once, sees the
  lock card and waits it out): all pass.
- test:environment failed once in the full run (the corkboard
  drag-to-pan check found the board had not scrolled) and passed on a
  diagnostic rerun on the same build. It runs in a fresh Chapter 0 game,
  where none of this session's mechanics are active (they start in
  Chapter 4); the same check flaked once in session 15-0. The cause was
  not identified in this session.
- Route E0 found one real bug, fixed in b71be36: the lock card's
  countdown did not move, because the reader read the clock through the
  whole-game snapshot, which deliberately ignores clock-only changes.

## 3. Not finished

- Nothing in scope is unfinished.
- The intermittent corkboard pan check in test:environment (see section 2)
  is not explained; it predates this session.

## 4. For Shreya

- From Chapter 4 the little green light comes on by itself now and then;
  a new note in Notes explains what Wren did about it.
- Decide: the timings (light on 15 s, 40 s dark between; away 45 s of
  every 150 s; a lock lasts 60 s; Chapter 6 hurries 30 s; the wipe loses
  20 s but never drops below 90 s). Keep, or change any?
- Decide: the supervisor never steps away in the last chapter or after
  the Chapter 6 lockdown. Keep, or let him step away there too?
- On your next play, check the new note, the supervisor's questions and
  the Notebook line read the way you want.
- Still open from earlier: scripts/extract-canon.py is modified in the
  working tree by something outside these sessions; it was left unstaged.

## Continuation 1: test:environment corkboard pan

1. Root cause: a race in the check script. It is not an app regression.
   When it is opened from the Start menu, a window flies in with a spring
   animation of about half a second. The check's `open()` returned as
   soon as the window existed. The corkboard step then picked an empty
   point to grab from the window's position at that moment, while the
   window was still moving. When that point was near the window's left
   edge, the window had moved further right by the time the drag began.
   The first pointer moves then landed on the desktop before the pan
   threshold was reached, so the board never panned. Instrumented runs
   showed this directly: the grab point lay outside where the settled
   window could be, and the pointer moves went to the desktop icons.
2. Not a regression: with the same instrumentation, the check failed in
   2 of 3 runs on 5e8bed2 (built in a temporary worktree) and in 1 of 3
   runs on 15-8 code, by the same mechanism. Whether it fails depends on
   timing only, so earlier passes were the race going the right way.
   Session 15-0 saw the same flake. Nothing from this session runs in
   Chapter 0, where the check plays.
3. Fix (script only): `open()` in scripts/verify-environment-ui.ts now
   waits until the window has landed (its computed transform is "none")
   before the check measures or presses on it. No retries and no longer
   timeouts.
4. Checks: test:environment passed 3 times in a row on 15-8 code with the
   fix, and once on 5e8bed2 with the same fix. Unit, build and routes E0,
   A, B, C and D were rerun on the final code (results below).
5. Results: npm test 1149/1149 (67 files), build pass, routes E0, A, B,
   C and D pass with 0 renderer errors.
