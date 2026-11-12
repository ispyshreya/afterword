# Session 15-4 report (round 15, helper 4)

Scope: E2 (ending cutscenes), R5 (the episode recording scene), E3 (two
closure moments), E4 (Reduce Motion / Reduce Flashing and captions for the
cutscenes). Started at HEAD 554606d. Spoiler-free: components and mechanics
only; story specifics are in audit/SPOILERS_DEV_NOTES.md (Round 15, helper
15-4).

Commits:

- db45801: animated pixel-art epilogue cutscenes for every ending (scene
  player, per-ending scene lists, painters, speaking close-up, closing
  camera light, unit tests).
- 650b6e4: cutscene runtime check in test:a11y; the route scripts verify
  the cutscenes.
- This report.

## 1. Roadmap/bug IDs completed

- E2: every ending (E0, A, B, C, D) now plays an animated pixel-art
  cutscene in its epilogue.
  - Data-driven: one shot list per ending (src/content/cutscenes.ts), played
    by a new `cutscene` step in the ending order. Each shot names its
    painter, length, caption, optional news headline (the ending's specified
    headlines, unchanged and in order), what moves and the frame Reduce
    Motion holds. Conditional headlines keep their run-flag conditions.
  - Player (src/apps/Endings/Cutscene.tsx): two canvases reused for the
    whole sequence; the live one redraws on a 12 fps frame clock only when
    the frame changes; shot changes cross-fade with opacity only. Pause
    freezes the picture and the clock.
  - Painters (src/art-next/cutscenePainters.ts): 21 code-drawn scenes on a
    160 x 90 grid at integer scale (4x, 3x in the episode player), fillRect
    only, token colours, top-left light, ink outlines, small walking figures
    with four-frame walk cycles, close-ups from the existing portrait models.
  - Static cards replaced where they carried a story beat (one ending's
    closing card is now its last shot, captioned with the same line). The
    intentionally silent black card in another ending is kept.
  - One ending now closes on the camera notch light as its final shot; the
    light stays on through the closing screen. Found and fixed: that light
    used to be drawn inside the ending screen's layer, under the notch, so
    it never actually showed.
  - Gallery replay plays the same cutscenes and reads nothing from the
    current run (no conditional shots in a replay); the saved run is
    checked unchanged afterwards.
  - Skipping: unchanged. The ending screens already had Pause and
    Continue; the cutscene uses the same two buttons (Continue moves to the
    next shot). No new skip button.
- R5: the episode recording scene now has the speaker at the mic: seated
  (chair back, desk, hands on the script), headphones, boom mic and desk
  lantern, drawn from her model sheet (same face shape and mark, a later-day
  variant, not a pixel copy of any existing portrait). Mouth frames (open,
  half, closed) follow the same schedule that plays her voice blips, one
  blip per syllable with room between them (no stacked voices); she blinks
  every 3-6 s with a 100 ms frame. The old unsynced voice loop is gone.
- E3: two short closure moments, placed in the endings where they fit
  canon (details in the spoiler notes).
- E4: Reduce Motion: every shot is one held frame of a settled moment (no
  walks, pans or drift), the speaker holds a resting face while her voice
  still plays, cross-fades take 80 ms, the headline card appears in place.
  Reduce Flashing: lights that would alternate hold one colour, camera
  flashes are left out, every shot change is a 600 ms cross-fade (with both
  settings the gentle fade wins, as for the crash screens), the closing
  light and headline card fade in. With full effects lights alternate at
  most once per 500 ms. Every shot has a caption in a polite live region;
  the episode is captioned line by line with the speaker's label; the
  closing light has a caption. The effects catalogue lists both new effects.

No new save fields; the save format is unchanged.

## 2. Tests

- Unit: 912 before, 938 after (59 files), all passing. New suite
  tests/cutscenes.test.ts (26 tests): every ending has a sequence, every
  shot has a painter, caption and held moment; headline text and order;
  the closing light is the last step and stays on; replay sees only
  unconditional shots; timing totals per ending and identical under every
  setting; cross-fade lengths; Reduce Motion holds (no walk mid-stride);
  Reduce Flashing holds every light steady (pixel-exact); painters are
  integer-only, full-frame, deterministic; the speaker matches her model
  sheet without cloning a portrait, is seated with headphones and script,
  and has talk and blink frames confined to mouth and eyes; blips never
  overlap and fit their line; mouth follows the blips; blink timing.
  tests/fidelity.test.ts updated for the new step order.
- New runtime check scripts/verify-cutscenes.ts (runs inside test:a11y).
- The five route scripts record every shot their run shows and fail unless
  each shot the run earned played, captioned, in order; the good-ending
  routes check the speaker scene appears, and the light-closing route checks
  the light is on at its closing screen.
- Full check list, all passing (no retries, no timeout changes): npm test;
  build; test:ipc; test:shell; test:windows (drag fps with 8 windows
  164.3); test:environment; test:a11y (6 corruption levels, 20508 text
  pairs, 0 contrast failures, 0 keyboard issues, 0 missing states, lowest
  normal text 4.68:1, lowest large 3.81:1; the new cutscene scope 55 pairs,
  lowest 8.26:1 normal, 15.08:1 large; cutscene runtime check passed for
  all four setting combinations, lowest 165.2 fps through walking shots and
  cross-fades); test:keyboard; test:audio; test:probe; test:deductions;
  routes E0, A, B, C, D (0 renderer errors each, every earned shot played
  in order with captions).
- The read-only owner backup was verified against its SHA256SUMS; copies in
  .scratch/15-4/saves (both autosaves, the checkpoint and the three Chapter
  Select files) load through the normal restore path. %APPDATA% and
  release/ were not touched.

## 3. Not finished

- Nothing in scope is unfinished.

## 4. For Shreya

- On your play through the endings, say if any shot holds too short to
  read with its caption. The headline shots keep the pacing the design
  specifies (four seconds in two endings, five in another); Pause holds any
  shot as long as you like.
- Decide whether the endings gallery replay should also show the
  run-dependent shots. Right now a replay shows only the shots every run
  gets, so it never depends on (or touches) your current run.
- The cutscene art is drawn in code at a small pixel size. If you want a
  human artist pass later, the private contact sheets can be regenerated
  under audit/screenshots/SPOILERS/ (don't open them before you play).

## 15-4b follow-up (owner decisions on the gallery replay and reading time)

### 1. Items completed

- Gallery replay now plays the run-dependent shots the player actually got
  when each ending was first reached, and nothing else from the run.
  - New optional save field `endingShots` (default `{}`): per ending, the
    ids of the run-dependent shots earned the first time that ending was
    reached. It lives next to `endingsSeen` and `noHintEndings` (the run
    save, carried across new runs and Chapter Select, merged on load with
    the record already held winning), sanitised on restore, so the save
    format stays compatible and old saves load unchanged.
  - Written once: reaching the same ending again keeps the first record. An
    ending already seen before the field existed gets no record later, so
    old saves keep replaying the shared shots only.
  - A replay reads the record and writes nothing: no run, flag or save
    changes (checked by unit tests and by the runtime check, which compares
    the saved run afterwards).
- Reading time: shots still hold 4-5 s per headline shot, and Pause is
  unchanged. Click, Space and Enter now also move to the next shot.
  - One input moves one shot: auto-repeat is swallowed, and a per-position
    gate ignores a second input that lands before the screen has moved on.
  - A focused button (Continue, Pause, Back) keeps its own action, so
    keyboard focus behaviour from 15-4 is unchanged; clicks on buttons do not
    also advance. The key is stopped at the capture phase, so nothing behind
    the cutscene sees it.
  - Reduce Motion and Reduce Flashing: advancing only changes the shot, so
    the setting's own transition (80 ms, 600 ms, or 400 ms) applies as before.

### 2. Tests

- Unit: 983 before, 999 after (62 files), all passing. New suite
  tests/ending-shot-record.test.ts (16 tests): record written on first reach
  only (both orders), empty list when nothing earned, survives new runs and
  a save round trip, load keeps the held record, old save defaults to `{}`
  and replays shared shots only, pre-existing endings get no late record,
  replay plan equals shared plus recorded in order, replay does not touch
  run or saves, key verdicts (Space/Enter advance, controls and modified keys
  pass, repeat swallowed), one input one shot, Reduce Motion transition.
- scripts/verify-cutscenes.ts (inside test:a11y) now seeds a record in the
  full-effects and Reduce Motion runs and none in the Reduce Flashing runs
  (old-save case), expects exactly the shots that implies, and checks that
  one Space press (nothing focused) and one click each move exactly one shot
  and leave Continue reachable by Tab.
- Owner backup copies (read-only originals; copied to
  .scratch/15-4b/saves): all six saves load through the normal restore
  path, carry no record, and replay shared shots only.
- Checks: npm test, build, test:ipc, test:shell, test:keyboard, test:a11y,
  test:deductions, test:ui E0/A/B/C/D: see the final reply for results.

### 3. Not finished

- Nothing in scope is unfinished.

### 4. For Shreya

- Nothing to decide. Endings you have already seen replay only the shots
  every run gets; any ending you reach for the first time from now on keeps
  its own record.
