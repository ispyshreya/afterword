# Session 5 report: story fidelity and app depth

## 1. Roadmap/bug IDs completed
- Handoff Appendix C: every item.
- Bug Register S-8: every item.
- Roadmap 2.5 (AW-021), 2.6 (AW-019, AW-020, AW-039, AW-042), 2.7 (AW-026, AW-027, AW-028).
- AW-031, AW-032, AW-038, AW-039, AW-043, AW-044.

What changed, by component and mechanic:
- **Endings.**
  - Each ending's epilogue is now an ordered list of steps in content (`content/endingSteps.ts`), matching BUILD_SPEC section 10 and set piece 9 step for step. The ending player renders that list in order.
  - Fixed orderings: the blackout shot now comes last, just before the credits, with the light held for exactly one second. A conditional headline now appears in its specified position instead of being appended at the end. The good-ending finale now runs in this order: wipe freeze and glitch, the chat window typing and then closing, windows closing one by one, then a 20-second dawn.
  - The closing episode now plays as a Reel-style scene: a dim room, a speaker label, voice blips, typed lines and a progress bar.
  - Also added: the wipe running to 100% in one ending, a silent black card, short credits, the lantern color per ending, a fading last chat bubble, an inbox card, and a title card.
- **Climax.** The final actions (hand over, press tip, send) only work once the remote wipe has started, so the climax can't be skipped. Trying them earlier shows the "paused" message.
- **Portraits.**
  - New seeded portrait generator (`engine/procedural/portrait.ts`). It builds each face from parts: face shape, skin, hair style and color, brows, eyes and highlights, mouth, moustache, glasses, earrings, clothing, age lines, an optional mark, and a print style.
  - Who looks like whom is now content (`content/portraits.ts`). The engine no longer matches names.
  - Portraits now follow the spec's portrait rules: they share features only where the spec requires it, and no two portraits are pixel-identical copies.
  - The chat avatar changes in the later chapters as the spec describes.
  - Every named person now has a distinct face.
  - Checked visually by rendering to PNG (`scripts/render-portraits.ts`, output in `audit/screenshots/SPOILERS/portraits/`).
- **Day count (AW-038).** One convention, taken from canon: the start date is Day 0. The sheet note now agrees with the sheet.
- **Continuity.** One email no longer names a person who couldn't have been there.
- **Lockdown (AW-031, AW-032).**
  - Both triggers run one shared routine: the full four-line speech with the real in-game time, the sound, the toast, and the webcam light held for 3 seconds.
  - Each console tile now announces its own lock with the specified toast as it greys out. A new `toolLocked` engine event drives this. Each locked tile also shows a sliding padlock.
- **Objectives (roadmap 2.5).** Every Marcus task in every chapter now has a completion counter. The console shows it live, e.g. "Catalog 40 photographs 12/40". The counters are opened, seen (opened or tagged), closed, flags, tagged and kept-photo counts. They are built from content lists, so new items are counted automatically.
- **Pulse (roadmap 2.6).**
  - The heart-rate chart plots each day's real readings, with axis times taken from the data.
  - The sleep-stage bars come from each day's stage data.
  - The final night opens with no line drawn. Replay draws the line at 60× speed, with monitor beeps in real time that slow as the rate falls. Music is silent during the replay, and the window title bar greys for 2 seconds at the end.
- **Hearth Home (roadmap 2.6).**
  - One chronological log, oldest first. The front-door log is the device's lock-event data, complete from the start as the spec says.
  - The scrubber now spans the full three days. Every log entry the slider passes is reported in order, so fast drags fire the beat.
  - The device cards (door, lights, doorbell, thermostat) show the state at the slider position, and the house icon swings when the door unlocks.
  - The saved-frames count is dynamic.
- **Waveline (roadmap 2.7).**
  - The waveform is seeded per file from its own transcript, and a playhead moves across it.
  - The transcript highlights the current line during playback and keeps it in view. Timecoded transcripts follow their timecodes.
- **Driftwood (roadmap 2.7).**
  - The address bar loads only exact or normalized cached addresses. It ignores the scheme, "www." and a trailing slash, and it is case-insensitive. Anything else shows the "lost at sea" page, now with a bobbing boat.
  - Pages whose title is a headline now have real addresses.
  - Search stays a separate sidebar feature.
  - Back and Forward now walk the visit history.
- **Unique filenames (AW-028).** A duplicate voice memo was merged into the single file it duplicated. A test now checks that filenames are unique per folder in every file app.
- **Hints (AW-043).** The Professor hint tier is saved per deduction, so it survives closing the Notebook. Asking past the last tier no longer counts as another hint, and the button disables.
- **Badges (AW-044).** "Without Professor" badges are stored with the endings seen and kept across new runs and Chapter Select. Older saves that kept the badge as a run flag are migrated on load.
- **Route-D timeout (root cause and fix).** The ending-D route script didn't time out in this session; it passed on every run. I did find the likely cause of the Session 4 timeout:
  - The epilogue advances on its own clock while the script clicks "Continue →". That button is rebuilt on every step and is missing on wordless steps (dawn, blackout, title card).
  - The script checked that the button existed and then clicked it. If the step changed in between, the click waited for a button that only came back later, or never came back. Ending D has the most wordless steps, so it was the most exposed.
  - Fix in `scripts/playthrough.ts`: each click now gives up after 1.5 seconds and the loop looks at the screen again. The loop also now fails loudly if the last screen is never reached, instead of reporting success.
- **Route script coverage.** The C route also exercises a fast scrubber drag and the full final-night replay, including the greyed title bar. It saves screenshots to the spoiler folder.

New tests: `tests/fidelity.test.ts` has 29 tests. It covers:
- portraits
- the day-count convention
- continuity
- unique filenames
- the lock history
- the order of every ending
- conditional headlines
- every task's counter and completion
- Hearth Home crossing and device states
- Pulse data
- waveform seeding
- transcript sync
- exact address matching
- the shared lockdown routine and its per-tile toasts
- badges and their migration

Also: a climax-gate test (`tests/investigation.test.ts`) and a hint-tier persistence test (`tests/shell-components.test.ts`).

## 2. Tests
- Before: 263 tests in 17 files.
- After: 294 tests in 18 files.
- All passing: yes. `npm test` and `npm run build` pass.
- All five route scripts pass (`npm run test:ui` with E0, A, B, C and D), with no renderer errors. Ending D passed on every run (two full runs).
- `npm run test:shell` passes.

## 3. Anything not finished, by ID
- None of this session's items are open.
- I made all of the work as one commit rather than one per roadmap item. The changes share the new task-counter and condition types, so splitting them would have left commits that don't build.

## 4. Anything Shreya needs to do
Nothing.
