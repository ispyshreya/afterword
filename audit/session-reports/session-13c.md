# Session 13c report (fix round 13, helper c)

Scope: v2 roadmap item 1, AW-053 only (app navigation controls, matrix rows
G8, G11, G12, G20). AW-014 and AW-029 were done by helper 13b.

What changed (by component and mechanic):
- Calendar (G12): a styled Month/Week view switch. Week view shows seven day
  columns with each day's events in start-time order (time and duration on
  timed events), a week stepper with Previous/Next week buttons bounded to
  the calendar's months, and the same events and shared layer as the month
  view. Events stay draggable and context-menu pinnable. Switching views
  keeps the same stretch of time in view. BUILD_SPEC section 8 asks for
  "Month/week views", so no day view was added. Month view is unchanged.
- Corkboard (G11): dragging empty board space pans the view, alongside the
  existing zoom buttons and scrollbars. Presses on cards are ignored by the
  pan, so card drag-to-pin, context menu and click-to-open are unaffected.
  A 3 px threshold keeps clicks as clicks. The viewport is focusable (arrow
  keys scroll it) with a visible focus ring, shows grab/grabbing cursors, and
  the zoom buttons now have labels and disable at their limits.
- Process & Log Viewer, System Log (G20, B1/B2): log lines moved out of the
  component into content data (content/processes.ts), with canon-derived
  timestamps where canon has them, a per-line chapter gate, and a visibility
  function that returns nothing while the viewer is unavailable (before its
  chapter or once locked). The original lines are unchanged in wording;
  routine housekeeping lines were added so the filter has something to do.
  The tab is now a scrolling VT323 log with a labelled text filter
  (case-insensitive, all words must match, Escape or Clear resets), a live
  line count and an empty state. Processes.tsx no longer holds any log text
  or timestamps.
- Driftwood (G8): multi-page tabs. Up to six tabs, each with its own
  address and Back/Forward trail. Open with the new-tab button (home page),
  or Ctrl/Cmd-click or middle-click on a sidebar page or history visit;
  switch by click or Left/Right arrow keys; close with each tab's close
  button or middle-click (the last tab stays). At the limit the new-tab
  button disables and a short notice explains it. Cached-address matching,
  the offline page, history filtering, search reporting and the tips-form
  attachments are unchanged. Tab logic is a pure module
  (src/apps/Driftwood/tabs.ts).
- Styling: all new controls use the game's button and input styles, scale
  with the text-size setting, and have focus outlines. No browser selects or
  unstyled controls were added.
- Tests: four new unit test files (calendar-views 8, corkboard-pan 6,
  system-log 11, browser-tabs 10). test:environment now also checks week
  view navigation and selection, corkboard drag-to-pan with cards still
  opening, and Driftwood tabs (open, separate history, switch, close,
  limit). The UI route script now exercises the System Log filter when it
  visits the viewer. No existing selectors changed.
- Story-specific notes for the log content are in audit/SPOILERS_DEV_NOTES.md.

Commits: 27533fc (calendar), 70cda82 (corkboard), 91e9175 (System Log)
and 4ac71d8 (Driftwood tabs), then this report.

1. Roadmap/bug IDs completed
   - v2 roadmap item 1: AW-053 (G8, G11, G12, G20; System Log part of B1/B2)

2. Tests: counts before and after, all passing yes/no
   - npm test before: 471 tests in 32 files, all passing
   - npm test after: 506 tests in 36 files, all passing (yes)
   - npm run build: passing
   - npm run test:shell, test:windows, test:environment, test:a11y: all pass
   - npm run test:ui with AFTERWORD_ENDING=E0, A, B, C, D: all five endings
     and epilogues verified, zero renderer errors
   - Tracked screenshots under audit/screenshots/ untouched

3. Anything not finished, by ID
   - None. Note: audit/session-reports/MANAGER_STATE.md had an uncommitted
     manager edit in the working tree during this session; it was left as is
     and not staged.

4. Anything Shreya needs to do (decisions, installs), in plain words
   - Nothing.
