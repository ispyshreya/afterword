# Session 13a report (fix round 13, helper a)

Scope: v2 roadmap item 5 / AW-054 (requirement F11: autosave on tool unlock).

What changed (by component and mechanic):
- Game store, rule action executor: granting a tool the player does not
  already hold now schedules an immediate autosave checkpoint. The save is
  deferred to the end of the current action (microtask) and skipped if that
  action already issued its own autosave after the grant (for example a
  solved deduction or a chapter change), so each grant is covered by exactly
  one write and no duplicate is made. Several grants in one batch share one
  write. Re-granting a held tool writes nothing.
- Debug menu "Unlock all tools" now goes through the same rule action, so it
  is checkpointed too instead of setting state directly.
- Save format, atomic write path, slot routing and migration are unchanged.
  Chapter Select runs still write only their own slot; chapter seeding writes
  one select-slot save and never the main autosave or checkpoint. Gallery
  replay does not touch the store's save path.
- New unit tests (tests/autosave.test.ts, 7 tests) spy on save writes:
  one write on a direct unlock action, one write on the event-to-rule-to-unlock
  path, one write for a batch, none on a re-grant, no extra write when the
  unlock happens inside a solve, select-run unlock goes only to the select
  slot, and Chapter Select seeding never writes the main slots. Four of these
  fail on the previous code.

1. Roadmap/bug IDs completed
   - v2 roadmap item 5 / AW-054 (F11 tool-unlock checkpoint)

2. Tests: counts before and after, all passing yes/no
   - npm test before: 452 tests in 29 files, all passing
   - npm test after: 459 tests in 30 files, all passing (yes)
   - npm run build: passing
   - npm run test:shell: all shell checks passed
   - npm run test:ipc: passed (atomic writes, concurrent saves, 3 slots,
     corruption fallback, quit cancellation, offline renderer)
   - npm run test:ui with AFTERWORD_ENDING=C: ending and epilogue verified,
     zero renderer errors

3. Anything not finished, by ID
   - None.

4. Anything Shreya needs to do (decisions, installs), in plain words
   - Nothing.
