# Session 4 report: the story rule engine

## 1. Roadmap/bug IDs completed
- Roadmap 2.4: AW-022, AW-023, plus AW-031 and AW-032, which 2.4 also lists.
- AW-042, partly. Hearth Home's front-door log now comes from the lock-event list in content, so that list is no longer dead or duplicated. `content/filesystem.ts` stays for Session 6.
- Requirements Matrix Group B: B1, B2, B3, B4 and B6 are addressed. B5 is left for Session 6. B7 is partly done (see section 3).

What changed, by component and mechanic:
- **Trigger bus and rule engine.** There is a new event bus and rule engine (`engine/systems/rules.ts`, `content/rules.ts`). It carries the nine events from the spec: fileOpened, appOpened, searchRun, evidencePinned, deductionSolved, chatChoice, toolUsed, timeInChapter and settingChanged. It also carries a few engine events: chapterStarted, flagSet, fileTagged, playback, reportSubmitted, finishAttempt and wipeStarted.
  - Rules are declared as `when / if / do` with chapter scoping and once-only rules.
  - Every action in the spec is implemented. There are also a few extra actions, such as notebook note, lockdown, sound and checkpoint.
- **Chapter rule tables.** Each chapter has its own table in `src/content/chapters/ch0.ts`–`ch7.ts`. Every story beat that used to sit in the store or a component now lives there.
  - Story-specific presentation (portraits, audio and video profiles, page addresses, set-piece text) moved into content modules.
  - Components ask named content gates instead of comparing chapter numbers or flags.
- **Chat scripts.** Each chapter has its own script in `src/content/chat/ch0.ts`–`ch7.ts`, with scripted lines, reactive lines and 2–3 replies per conversation. Every reply sets a flag and can be used once.
  - Typing delay is 35 ms per character (600–3500 ms) with an animated typing indicator.
  - Scripted pauses, enforced silences and typing-only moments are supported.
  - The delivery pacer keeps running while the chat window is closed. Loading a save shows the chat history straight away instead of replaying it.
  - Every chat beat in spec Section 9 and every chat item in handoff Appendix C now exists. That includes the two ending chat moments.
- **Search events and trigger log.** Search boxes report searchRun to the bus after typing stops (Postbox, Relay, My Files, Recycle Bin, Snapshots, Driftwood and the generic lists). Every fired rule is written to the debug menu's trigger log.
- **Chapter Select.** Chapter starts now replay the run through the same rule tables, using a quiet replay mode with no sounds, toasts or saves.
- **Other changes:**
  - Chapter names are declared in one place.
  - Console tool requirements moved into chapter data.
  - Marcus's task checklist now ticks the tasks that have simple completion checks (some in every chapter from 0 to 4).
  - The Hearth Home timeline now fires its beat when the slider crosses a logged moment, not only when it lands exactly on it.
  - The early-chapter nudge now comes after six minutes without progress, with its own line in each chapter.

New tests:
- `tests/story-logic.test.ts` is the grep test. It fails if `src/apps`, `src/engine`, `src/console` or `src/App.tsx` contain an evidence-ID literal or a deduction-ID literal, if the store compares the chapter to a number, if a component sets a story flag directly, or if the chapter-name list is copied. I checked it by planting a stray ID and a chapter comparison: both made it fail.
- `tests/rules.test.ts` covers matching, conditions, every action, the trigger log, the nine events and the beats chapter by chapter.
- `tests/chat.test.ts` checks that every required chat beat exists, that replies are one-time, the typing delay, and the pacing, using fake timers.

## 2. Tests
- Before: 192 tests in 13 files.
- After: 249 tests in 16 files.
- All passing: yes. `npm test` and `npm run build` pass.
- All five route scripts pass (`npm run test:ui` with E0, A, B, C and D), with no renderer errors.
- `npm run test:shell`: all shell checks pass.

## 3. Anything not finished, by ID
- AW-029 / B5 (virtual filesystem): left for Session 6 as instructed. My Files still reads two view-state flags (hidden files, restored bin) through content gates. Session 6 rewrites it anyway.
- AW-021 (roadmap 2.5): only the tasks with simple completion checks tick. The rest of Marcus's tasks still need their checks.
- B7: the desktop, taskbar and start menu are still inside `App.tsx`. This session added the rule engine and the chat pacer to the engine folder, but didn't split the shell components out.
- AW-025 (set pieces, roadmap 3.3): the two big reveal moments are now described in content and started by rules. Their richer animation is still the roadmap 3.3 work.

## 4. Anything Shreya needs to do
Nothing. No installs or decisions needed.

---

# Session 4 follow-up: shell components (Requirements Matrix B7)

## 1. Roadmap/bug IDs completed
- Requirements Matrix Group B, row B7. This is a pure refactor with no behavior change: the page structure, class names and text are the same as before.

What changed, by component:
- **Shell components moved out of `App.tsx`** into `src/engine/os/`. `App.tsx` went from 811 to 562 lines and now only holds the screen flow (portal, warning, boot, load, gallery and Chapter Select pages) and the global key and audio wiring.
  - `Desktop.tsx`: the brand mark, desktop icons (including the wipe fade-out) and the sticky note.
  - `Taskbar.tsx`: the start button, the Notebook drop target, window tabs, the sound tray button and the tray clock.
  - `StartMenu.tsx`: the app list, Contractor portal and Save & Quit.
  - `Dialog.tsx`: one shared confirm dialog. Chapter Select, New assignment and Quit all use it.
  - `Notifications.tsx`: the toast and the remote-wipe banner.
  - `DebugPanel.tsx`: the developer debug menu and the trigger log.
  - The shared "open an app" type now lives in `WindowManager.tsx`.
- **Small engine systems given a home** in `src/engine/systems/`:
  - `clock.ts`: the in-game clock (game time from play seconds, tray label, countdown label, the one-second tick loop and the wipe length). The store, Chapter Select start and the taskbar now share it instead of repeating the calculation.
  - `hints.ts`: Professor's three hint tiers, the hint counter, the pulse rule and the hints-used count. The Notebook deduction page uses it instead of keeping the rules inline.
  - The matrix also listed chat and deductions. Chat already has its home (`engine/systems/chatPacer.ts` with the scripts in `content/chat/`). Deduction checking already lives in `content/deductions.ts` and the solve step in the store, both listed as sound in the handoff, so I didn't move them.
- `tests/story-logic.test.ts` already scans all of `src/engine`, so the new files are covered without changes.

New tests:
- `tests/shell-components.test.ts`:
  - It fails if `App.tsx` inlines any of the shell pieces again.
  - It covers the clock (game time, tray label, countdown, ticking only while running), the hint tiers and pulse, the desktop icon fade, the start menu list, and how the dialog, toast and wipe banner render.

## 2. Tests
- Before: 249 tests in 16 files.
- After: 263 tests in 17 files.
- All passing: yes. `npm test` and `npm run build` pass.
- All five route scripts pass (`npm run test:ui` with E0, A, B, C and D), with no renderer errors.
  - Route D timed out once while waiting for a button, during a run of all five routes back to back. It passed twice when run again on its own. That looks like timing flakiness in the script, not a change in the game, but it's worth watching.
- `npm run test:shell` passes.

## 3. Anything not finished, by ID
- B7 is done.
- These stay scheduled for later sessions, as planned: AW-029 / B5 (virtual filesystem), AW-021 (the remaining task completion checks) and AW-025 (set-piece animation).

## 4. Anything Shreya needs to do
Nothing.
