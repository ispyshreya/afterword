# Session 15-5 report (round 15, helper 5)

Scope: D1 (Chapter 1 account-reset puzzle) and D3 (Chapter 3 Waveline
reverse and half-speed puzzle). Started at HEAD 5251c95. Spoiler-free:
mechanics and components only; story specifics are in
audit/SPOILERS_DEV_NOTES.md (Round 15, helper 15-5).

Commits:

- 405aba9: D1, the Chapter 1 account-reset puzzle in Close Account, with
  unit tests.
- 02183b4: D3, the Chapter 3 Waveline reverse and half-speed puzzle, with
  unit tests.
- fec1a2c: route script plays both puzzles through the real UI; the
  accessibility sweep measures them.
- This report and the dev notes.

## 1. Roadmap/bug IDs completed

- D1. Close Account (Executor Console) lists one more account from
  Chapter 1, with no saved login. "Reset password" opens a styled form with
  security questions; each answer is a fact readable elsewhere on the laptop
  in Chapter 1 (several equivalent sources each). Answers match loosely:
  case, spacing, punctuation, accents and a leading article do not matter.
  After "Check answers" each field says whether it matches. A full match
  brings out the account's export (in My Files and shown inline); the
  account then closes like the others.
- D3. Waveline has a new row under the transport for every recording:
  Reverse, and a 1x / 0.5x speed choice, with a plain-words status.
  Generated recordings play through the audio engine reversed and at the
  chosen rate. A Chapter 3 voice memo (sound generated in code, offline)
  only sounds like speech reversed at half speed; its waveform is drawn from
  its real samples. Its transcript is the auto-transcriber's guess until
  both settings are chosen, then it reads as words; while playing, a caption
  says what is heard (too fast and high, or the right pitch but running the
  wrong way). Choosing the setting is enough, so listening stays optional
  (owner decision D6). Reversed playback never counts as reaching a point
  in a recording, so no timed line fires from it. No flashing or animation
  was added; the playhead follows the existing Reduce Motion behaviour.
- Both follow the puzzle hook rule as DesktopPuzzle records: hook (a
  surface task each; D3 also arrives with a new-item dot; a teaching note in
  Notes each), an open Notebook question on first encounter that becomes a
  short answer in the player's voice on solve, and a payoff that helps with
  a page of the same chapter. Supervisor line and handwritten Notebook line
  on first encounter; must-do item (chapter gating) with Chapter Select
  replay; three-tier Professor hint (tier 1 names the Executor Console and
  Waveline). Both are mid-chapter: neither sits with a big page at a chapter
  end.
- Saves: no new save fields. Saves from inside or after Chapter 3 get the
  memo on load (marked new in its own chapter), so a Chapter 3 save stays
  completable; a Chapter 1 save shows the new task and can finish it (unit
  tests build both). The read-only owner backup was verified against its
  SHA256SUMS; copies in the scratchpad (both autosaves, the checkpoint and
  the three Chapter Select files) load, re-encode as valid saves and remain
  completable (they are in Chapters 0 and 5). %APPDATA% and release/ were
  not touched.

## 2. Tests

- Unit: 944 before, 983 after (61 files), all passing. New suites
  tests/account-reset.test.ts (matching and variants, fair play: every
  answer source visible in its own app at the start of Chapter 1 and
  holding an accepted answer, solve through the store, older save) and
  tests/backmask.test.ts (generated sound, only reversed + 0.5x is speech by
  analysis and the controls agree, solve by setting, transcript reveal,
  reversed playback ignored by position rules, older-save repair). The
  puzzle-hooks suite covers both records automatically. Baseline tests
  (content cut, collection sizes, additions-only digests, reading route,
  file-name uniqueness, hint naming) account for exactly the additions.
- Full check list, all passing on the final code: build; test:ipc;
  test:shell; test:windows (drag fps with 8 windows 162.1);
  test:environment; test:a11y (6 corruption levels, 35 reader states,
  0 missing, 0 contrast failures, lowest normal text 4.68:1, lowest large
  3.81:1; new puzzle scope lowest normal 4.81:1); test:keyboard (44 checks);
  test:audio; test:probe; test:deductions; routes E0, A, B, C, D (each plays
  every desktop puzzle on its route, 0 renderer errors).
- test:shell's first run in the batch exited 127 after its first part had
  passed (the shell could not start the next sub-check); run again on its
  own it passed in full with no change. No retries or timeouts were added.

## 3. Not finished

- Nothing in scope is unfinished.
- A chapter started from Chapter Select shows the Chapter 3 memo without its
  new-item dot (Chapter Select takes the view as it is, as for the earlier
  Chapter 5 puzzle); the surface task still points at it.

## 4. For Shreya

- Waveline now has Reverse and half-speed buttons on every recording.
- A run saved inside Chapter 1 or 3 before this change has to do that
  chapter's new puzzle before the chapter can end.
- Decide whether each reset field should say whether it matches (current,
  friendlier) or only say that something is wrong (stricter, more like a
  real website).
- On your next play, check the two new supervisor lines, Notebook lines,
  surface task wordings and the two new Notes entries read the way you want.
