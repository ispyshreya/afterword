# Session 15-3 report (round 15, helper 3)

Scope: E1, the wipe climax, with E4 (Reduce Motion / Reduce Flashing) for
this piece. Started at HEAD dc9d058. Spoiler-free: mechanics and components
only; story specifics are in audit/SPOILERS_DEV_NOTES.md (Round 15, helper
15-3).

Commits:

- 5ab3eda: staged wipe climax with melting windows, file flights and the
  crash-and-reboot transition, plus unit tests.
- 0ea6a5b: runtime climax check in test:a11y, and the route scripts
  exercise the climax.
- This report.

## 1. Roadmap/bug IDs completed

- E1 wipe climax. The remote wipe now escalates in four stages tied to its
  own timer (src/engine/vfx/climax.ts, pure and unit-tested):
  - steady: the wipe as before;
  - unease: glitch bursts closer together, a steady tint over the
    wallpaper (under icons and windows, so no text sits under it), and
    files flying from open windows into the Recycle Bin at each deletion
    batch (at most 6 per batch, 12 in the air); desktop icons the wipe
    takes fly into the bin instead of flickering out;
  - melt: windows of wiped apps sag and slide off the bottom of the stage
    in pixel steps, one every 7 s, furthest back first;
  - collapse: bursts every 5-8 s and the wipe banner shudders by a pixel.
  The supervisor's chat lines escalate in capitals, one per stage after the
  first; a run loaded late in the wipe only gets the line for where it is.
  When the timer runs out: a short torn-screen moment, a pixel-style stop
  screen, black, a reboot card, then the ending's normal sequence. Endings
  reached before the timer runs out cut straight to their own sequence: no
  crash, no second reboot, and every climax layer is gone (a window caught
  mid-melt finishes leaving at once).
- Safety of the endings: only eight apps that hold nothing an ending needs
  can melt (a test keeps them apart from the apps the ending actions use).
  A melting window drops behind every other window, never takes the
  pointer, and passes focus to the next window. The console, mail, browser,
  mounted drive apps, Recycle Bin, sheet app, Notebook, chat, process list
  and device panel never melt. Ending logic, gates, passwords and canon are
  unchanged; the climax reads the wipe clock and never changes story state
  (its lines go through the normal rule table, with one new rule condition
  for seconds into the wipe).
- E4 for this piece. Reduce Motion: windows fade out in 80 ms where they
  stand, no flights, no bin squash, no shudder, no torn screen, the tint
  switches instantly, crash screens fade in 80 ms. Reduce Flashing: bursts
  stay at one gentle colour shift every 20-30 s at every stage, no torn
  screen, every crash-screen change is a 600 ms fade (one change per second
  at most). The camera light's Reduce Flashing behaviour from 15-2 is kept.
  The effects catalogue lists all four new effects with their variants.
- Art: all code-drawn (pixel drips as an inline SVG, 16 px file icons, the
  existing mascot sprite on the stop screen), token colours only; the
  movement uses transforms and opacity only.

No new save fields; the save format is unchanged.

## 2. Tests

- Unit: 882 before, 910 after (58 files), all passing. New suite
  tests/climax.test.ts (28 tests: stage timing and order, burst cadence and
  its Reduce Flashing variant, melt eligibility and order, flight schedule
  and caps, the supervisor lines firing once each in order and only the
  current one on a late load, crash timelines for every settings combination,
  which endings crash or cut, and a played wipe where every ending action
  still works in the last stage). tests/queue-clear.test.ts lists the new
  beats and rules as additions.
- New runtime check scripts/verify-climax.ts (runs inside test:a11y): for
  full effects, Reduce Motion, Reduce Flashing and both, it loads a run in
  the melt stage and checks the melt and its variant, that a melting window
  takes no pointer while the mail window stays open and clickable, the
  capitals line, flights at a batch edge (none with Reduce Motion), the
  frame rate across that batch edge (55+), the crash phases and fade, one
  crash only, and that nothing of the climax is left on the ending screen.
- test:a11y also measures contrast for the late chat lines, the stop screen
  and the reboot card at the top corruption level.
- Route scripts: B, C and D forward the wipe into its melt stage (debug
  menu, dev runs) and complete their ending while a window melts behind
  them; A checks the hand-over button is usable in the last stage, then lets
  the timer run out through the crash and reboot. Each route checks the
  crash count (1 for A, 0 otherwise) and that no climax layer is left.
- The open-views wipe check (test:environment) now samples its batch edge
  in the second stage, before the photo window it watches could melt away;
  it failed once on the first run for exactly that reason.
- Full check list, all passing: build; test:ipc; test:shell;
  test:windows (drag fps with 8 windows 163.0); test:environment;
  test:a11y (6 corruption levels, 35 reader states, 0 missing, 0 contrast
  failures, lowest normal text 4.68:1, lowest large 3.81:1; the climax
  states 41 pairs, lowest 4.68:1 normal, 5.36:1 large; climax runtime check
  165 fps across a batch edge with files flying); test:keyboard;
  test:audio; test:probe; test:deductions; routes E0, A, B, C, D (0
  renderer errors each).
- The read-only owner backup was verified against its SHA256SUMS; copies in
  the scratchpad (both autosaves, the checkpoint and the three Chapter
  Select files) load through the normal restore path. %APPDATA% and
  release/ were not touched.

## 3. Not finished

- Nothing in scope is unfinished.

## 4. For Shreya

- Route A in the test scripts now reaches its ending by letting the timer
  run out (the long way, with the crash). The hand-over way to the same
  ending is still checked by the unit tests.
- Decide whether the ending where the wipe runs on to 100% after you act
  should also get the crash and reboot. Right now only a wipe that runs out
  on its own crashes; that ending keeps its existing bar-to-100% opening.
- On your next play through the wipe, check the pacing feels right: the
  melting starts a bit after the halfway point and the last stage is about
  the final minute. Say if you want it earlier, later or calmer.
- Windows of a few apps disappear during the late wipe; you can reopen them
  from the Start menu, but their contents are being wiped anyway.

## 15-3b follow-up

Scope: two owner decisions on the wipe climax. Started at HEAD fd0f783.
Spoiler-free; story specifics are in audit/SPOILERS_DEV_NOTES.md (Round 15,
helper 15-3b).

Commits:

- 3fb9b55: crash and reboot on every completed wipe; earlier stage
  escalation; unit tests.
- 0fc42f9: the climax runtime check and the route scripts follow.
- This report.

### 1. Roadmap/bug IDs completed

- E1 follow-up, owner decision 1: every ending in which the wipe completes
  (its bar reaches 100%) now plays the crash and reboot once before its
  epilogue, whichever way the ending was reached. Endings that stop the
  wipe cut to their own sequence as before. The old bar-to-100% opening
  step is removed (the crash replaces it), so there is one crash, no second
  reboot and no climax layer left behind; the 15-4 cutscenes follow as
  before. Ending logic and conditions are unchanged.
- E1 follow-up, owner decision 2: the stages are earlier, by time into the
  wipe:
  - 0:00-1:00: files vanish batch by batch with their ticks, the camera
    light watches (the watched state runs for the first minute), and small
    wallpaper flickers every 6-12 s replace the random glitch bursts;
  - 1:00-2:00: glitch bursts every 14-20 s, the colour shift, flying files,
    and the supervisor's first line in capitals;
  - from 2:00: windows of wiped apps start melting (one every 7 s), bursts
    every 9-14 s;
  - final 30 s: full intensity (bursts every 5-8 s, the banner shudders,
    one melt every 4 s).
  Reduce Flashing: flickers become a slow dimming, bursts a gentle colour
  shift, never more than one every 20-30 s. Reduce Motion is as in 15-3.
  Melting is still limited to the eight apps that hold nothing an ending
  needs, a melting window still never takes the pointer, and the effects
  catalogue is updated.

No new save fields; the save format is unchanged.

### 2. Tests

- Unit: 938 before, 944 after (59 files), all passing. tests/climax.test.ts
  gains stage-boundary tests (1:00, 2:00, final 30 s), the first stage's
  flickers and watched light, faster final-stage melting, crash-or-cut for
  every ending path (each final action through the unchanged ending
  choice), no ending keeping a wipe opening of its own, and every ending
  action played at four points of the wipe. tests/queue-clear.test.ts and
  tests/fidelity.test.ts follow the one changed rule and step list.
- scripts/verify-climax.ts (in test:a11y): the run loads in the melt stage
  and checks the stage mark matches; two settings combinations complete the
  wipe by the timer, two from the console button, each with one crash.
- Route scripts: A still reaches its ending by the timer; B now waits for
  the crash after its action; both check exactly one crash once the
  epilogue is up and no crash screen left; C and D check none.
- test:environment and test:keyboard moved their wipe samples earlier so
  the windows they watch are not melting away (root cause: the melt stage
  now starts at 2:00, inside their old windows).
- Full check list, all passing first time, no retries or timeout changes:
  build; test:ipc; test:shell; test:windows (drag fps with 8 windows
  162.1); test:environment; test:a11y (0 contrast failures, 0 missing
  states, lowest normal text 4.68:1, lowest large 3.81:1; climax runtime
  check 163-166 fps across a batch edge); test:keyboard; test:audio;
  test:probe; test:deductions; routes E0, A, B, C, D (0 renderer errors
  each).
- The read-only owner backup was verified against its SHA256SUMS; copies in
  .scratch/15-3b/saves (both autosaves, the checkpoint and the three Chapter
  Select files) load through the normal restore path. %APPDATA% and
  release/ were not touched.

### 3. Not finished

- Nothing in scope is unfinished.

### 4. For Shreya

- On your play through the wipe, say if the new pacing feels right; every
  boundary is one number in src/engine/vfx/climax.ts.
- The endings gallery replay never plays the crash (it reads nothing from
  your run), so a replay starts straight on the epilogue.
