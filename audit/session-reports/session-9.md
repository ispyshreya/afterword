# Session 9: boot, set pieces and visual effects

## 1. Roadmap/bug IDs completed

- Roadmap **3.2** (**AW-024**): set piece 1, the boot sequence, plays every
  time the laptop is entered from the portal (new assignment, Continue,
  Load, Chapter Select). Stages: black, mascot fade-in with lantern, typed
  wordmark, connection bar with bouncing pixel hearts, shell logo that
  opens, login tile with the generated portrait, desktop slide-up. The first
  boot cannot be skipped; every later boot has a Skip button and Esc.
  Resetting settings keeps that state. A new assignment opens the onboarding
  video in Reel, already playing.
- Roadmap **3.3** (**AW-025**): set pieces 2 to 10 are choreographed as
  BUILD_SPEC section 5 specifies, including every AW-025 item: timings,
  silences and each animated change. No static card stands in for an
  animation. Set-piece timings live in `src/content/setpieces.ts`; the
  visual layer is `src/engine/vfx/`.
- **Requirements Matrix Group D** (all PARTIAL/FAIL rows):
  - D7: typing dots now 120 ms apart; toast wobble and bubble pop present.
  - D8: pinned-card flight with paper flutter and sparkle; SOLVED stamp
    lands with 20 pixel hearts and stars; wrong answer shakes the page
    3 x 6 px; a newly unlocked console tile flips (rotateY 180), glows mint
    and the mascot waves.
  - D11: film grain from level 3 (canvas noise tile, compositor-only);
    chromatic aberration on the supervisor's text only from level 4, and on
    the whole stage during glitch bursts.
  - D12: glitch bursts slice the real stage into 6 to 10 strips offset
    8 to 30 px for 120 to 300 ms with an RGB split (SVG filter), plus static.
  - D13: icon drift at level 4+, at most once per 10 minutes, never the icon
    near the pointer; clicking it snaps it back.
  - D15 to D17: see 3.2 and 3.3 above. D1 to D5 were already in place.
  - Chapter title cards between chapters (replacing the chapter toast).
- Reduce Motion and Reduce Flashing: every effect has both variants,
  listed in one catalogue (`src/engine/vfx/effects.ts`) and covered by
  stylesheet checks in the tests.
- Frame budget (done-when): drag frame rate with 8 windows open measured at
  **58.1 fps** (now a check in `npm run test:windows`; threshold 55).
  Before this session's fixes it measured 50.4 fps. Causes fixed:
  - every open app re-rendered once a second on the clock tick;
  - focusing, moving or opening a window re-rendered every app body;
  - the drag and busy cursors restyled every element on the stage.
- Set-piece frame sequences (1 to 10) were recorded with
  `npm run record:setpieces` to `audit/screenshots/SPOILERS/setpieces/`
  for a spoiler-aware reviewer.

## 2. Tests

- Unit tests: **353 before, 386 after** (21 files before, 23 after),
  all passing. New: `tests/boot.test.ts` (set piece 1 timing and skip rule)
  and `tests/vfx.test.ts` (glitch shapes and schedule, icon drift rules,
  set-piece timings, wipe batches and icon order, dawn colour blend,
  accessibility variants, frame-budget guards).
- `npm run build`: passing.
- `npm run test:shell`: all checks passed, including the new first-boot and
  later-boot skip checks.
- `npm run test:windows`: all checks passed, including the drag frame-rate
  check.
- `npm run test:environment`: all checks passed, no renderer errors.
- `npm run test:ui` with E0, A, B, C and D: all five reached and verified their ending and epilogue, no renderer errors.
- Screenshot output from the route and window scripts was written outside
  the repository; the six protected screenshots were not staged.
- All passing: **yes**.

## 3. Anything not finished, by ID

- None for AW-024, AW-025 or Group D.
- Observation for a later session: at corruption level 4 and above, the
  dripping cursor changes the stage cursor every 260 ms, which costs one
  long frame each time while idle with many windows open. Dragging is not
  affected (59 fps measured at a level-5 chapter).

## 4. Anything Shreya needs to do

- Nothing. No installs or decisions are needed. Commits are local on
  `master` and have not been pushed.
