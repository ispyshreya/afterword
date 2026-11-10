# Session 14e report (fix round 14, helper e)

Scope: P1, the offline playtest log. Started at HEAD 8c0197a. Commits:
9553d52 (the feature, its tests and checks), plus this report.

## 1. Roadmap/bug IDs completed

### P1. Opt-in offline playtest log

**The setting**
- Settings (the portal page and the desktop app) has a new "Playtest log"
  section with a "Record a playtest log" checkbox. **It is off by default.**
- A note under the heading says what is recorded, that it stays on this
  computer, and that the report holds only times, counts, chapter numbers
  and question numbers.
- "Reset settings" never turns the log on or off. It is a choice to
  record, so it is not reset with the other settings.

**What is recorded** (only while the setting is on, and only in your own
assignment, not Chapter Select replays):
- **Active play time per chapter.** One second counts only when all of
  these hold:
  - the desktop is on screen (the game clock is running, so the portal,
    menus and endings don't count);
  - the window is not minimized or hidden;
  - the window is in front (it has focus);
  - you used the mouse or keyboard, or a recording or video was playing,
    in the last **2 minutes**.
  - I chose 2 minutes so that reading a long document or listening to a
    podcast still counts, but walking away doesn't.
- **Hints per question:** each Professor hint tier shown, by question id.
  Asking after the last tier does not count again.
- **Wrong solves per question.**
- **Time since the last progress**, in active time. Progress means the
  same moments the game already counts as progress: a pin, a solved
  question, a finished task, a new chapter. The longest stretch without
  progress is also kept per chapter.
- Which questions were solved while recording.

**The report**
- "Copy my playtest report" puts a plain-text summary on the clipboard.
  It contains:
  - the game version;
  - total active play, current chapter and time since the last progress;
  - per chapter: active time and the longest stretch without progress;
  - per question id (D1.1 ...): solved or not, hints, wrong solves.
- Durations are written like "12 min 05 s" or "1 h 02 min". They are
  never clock-style, so they can't be mistaken for an in-game time.
- The report is built only from fixed text plus numbers, chapter numbers
  and question ids. No titles, sentences, names, answers or ending ids.
- The page also shows "Recorded so far: ..." (or "Nothing recorded yet."),
  a status line for screen readers, and a "Clear playtest log" button.

**Turning it off**
- Unchecking it, when something was recorded, shows "Recording is off.
  Clear what was recorded so far?" with two buttons:
  - "Clear recorded data" (gets focus): empties the log on screen and on
    disk;
  - "Keep it": keeps the data, and the report can still be copied.

**Where it lives and how it is kept safe**
- The data is stored in `saves/playtest.json` in the user profile, next
  to settings.json. It is not inside game saves, so it never travels with
  a save slot.
- It goes through the existing save channel. The only main-process change
  is that this channel now accepts the one extra name "playtest" (written
  atomically with a previous copy, like settings). Any other name is
  still refused.
- No new IPC channel and no new preload function.
- The main process now tells the page when the window is minimized,
  hidden or restored. It does this with a DOM event, the same way it
  already sends the quit request. The page can't call anything new.
- **Clipboard:** it uses the renderer's existing clipboard path (the same
  one as the context menu's "Copy text"). There is no network code at all.
- Unsaved changes are written at most every 15 s while playing. They are
  also written immediately when the window is minimized, when the log is
  switched off, and on Save & Quit.
- Reading a stored log is tolerant: a missing, damaged or unknown file,
  field or question id is dropped. An empty log never blocks start-up.

## 2. Tests

- npm test: **716 before, 732 after, all passing.**
  - New tests/playtest-log.test.ts (16 tests):
    - the active-play rule, including the 119/120 s idle edge, hidden and
      unfocused;
    - nothing is recorded when the setting is off, in a replay, or after
      the run has ended;
    - per-chapter time and the longest stall;
    - hints, wrong solves, pins and solves through the real store;
    - the hint cap;
    - tolerant reading of stored logs;
    - an old settings file loads with the log off;
    - your backup (below);
    - the empty and full reports;
    - **the story-text scan.** A full run is played through the store:
      every chapter, every hint tier and a wrong solve on every page, then
      every page solved. The test then checks the report three ways:
      - with the fixed report text removed, only numbers, question ids
        and the version are left;
      - no evidence title or body, content title or body, deduction
        title, sentence, question, fact, hint, word answer, word option,
        accepted card id, chat line, chat choice, people entry or canon
        value appears in it (more than 500 strings checked);
      - every word in the report is one of the report's own fixed words.
    - the Settings section: off by default, Copy disabled, "Nothing
      recorded yet."
- New live check `scripts/verify-playtest.ts` (`npm run test:playtest`,
  now also part of `npm run test:shell`), 13 checks:
  - off by default, and nothing is written while it is off (an old-format
    settings file);
  - on: active time and a Professor hint are recorded;
  - **minimized time is not counted** (7 s before, 7 s after a 7.5 s
    minimize);
  - switching off offers to clear, with the offer focused;
  - "Keep it" keeps the data;
  - the copied clipboard text has the chapter time, the hint line and the
    stall time;
  - "Clear recorded data" empties playtest.json;
  - no network requests and no renderer errors.
  - One thing found while building it: under Playwright the page always
    reports itself visible and focused. That is why minimize detection
    uses the main window's minimize/restore events rather than only the
    page's own visibility.
- npm run test:ipc: pass. It now also round-trips the playtest key and
  checks that an unknown key is still refused.
- npm run test:a11y gets a new state, "Settings playtest offer": the log is
  switched on then off, so the offer is checked for contrast at every
  corruption level, for keyboard access, and for clipping at 115% and
  130%. Its profiles also start with a recorded log, so the Copy and Clear
  buttons are enabled during the keyboard sweep.
- Final-commit runs (9553d52, rebuilt):
  - npm run build: pass
  - test:ipc: pass
  - test:shell: pass (shell, notification and playtest checks)
  - test:windows: pass, **drag fps with 8 windows 59.7**
  - test:environment: pass
  - test:audio: pass
  - test:probe: pass
  - test:a11y: pass. 0 contrast failures at every corruption level
    (17,250 text pairs), 0 keyboard issues (1,268 controls), 0 clipped
    surfaces, 0 missing states (24 reader states, including the new
    one), keyboard pinning passed. The new state has no reading text, so
    it is listed as a note in the text-size check, like the video frame.
  - test:ui E0, A, B, C, D: all pass. Each ending was reached, the
    epilogue verified, and renderer errors were [].
- test:offline was not run. It needs a packaged exe (`npm run dist:win`),
  which is the manager's H1 step. This change adds no network code, and the
  live check and the IPC check both assert zero network requests.
- Diff scan: no placeholders, TODO/FIXME or emoji. Commit message and test
  names are spoiler-free. git status clean afterwards, apart from this
  report.

## How your save was checked

- I never read, opened or wrote %APPDATA%. Every game launch used a
  temporary profile.
- A test copies settings.json, autosave.json and chapter5.json from the
  read-only backup into a temp folder (deleted afterwards). It asserts:
  - your settings.json has no playtest field and merges with it **off**;
  - the missing playtest.json gives an empty log;
  - both saves load through the real load path with the setting still
    off;
  - ticking and asking a hint afterwards records nothing.
- A synthetic old-format settings file is checked the same way, so CI
  covers it without your files.
- The game save format is unchanged. Settings gains one optional field
  (`playtestLog`, false when missing).

## 3. Anything not finished, by ID

None.

## 4. Anything Shreya needs to do

- **Decide whether 2 minutes is the right idle limit.** Change it if a
  playtester tends to read or think for longer without touching the mouse.
- To use it: Settings > Playtest log > tick "Record a playtest log". After
  playing, press "Copy my playtest report" and paste it wherever you like.
- Nothing to install.

## Continuation 1 (manager verification: intermittent test:shell failure)

Fix commit: 2e04bba. Report update: this section.

### Root cause (confirmed)

- The manager's hypothesis is right.
- `Windows` passed `active` to each frame as a prop, under
  AnimatePresence.
- A frame that is closing or minimizing stays in the DOM during its exit
  animation. AnimatePresence renders it from its last element, so it keeps
  the props it had at that moment, including `active=true`.
- The window behind it becomes active at the same time. For the length of
  the exit there were two `.active` frames.
- The exit lasts 0.26 s for a minimize and 0.14 s for a close. It can last
  much longer if animation frames stall, for example when the game window
  is covered on a busy desktop.
- The stale frame also kept its old focus behaviour. The new front
  window's focus step skips when focus sits in a text field, so a text
  field in the leaving window could keep the keyboard.

**Evidence**
- A new shell check minimizes the chat while it is in front of Postbox,
  then inspects the frames one animation frame later.
- On the old build it fails deterministically: `actives: ["Chat",
  "Postbox"]`.
- On the fixed build it passes every time.

**Not identified:** what minimized or closed the chat in the manager's
run. No code path does it on its own in that flow, and an earlier probe
with 6 rounds of the same Chapter Select, Postbox and Ctrl+F sequence
never hit it. Whatever started that exit, the fix removes the whole class
of problem.

### Fix (product, not the script)

- **One active window.** `activeWindowId()` picks the highest window on
  screen; a tie goes to the newest, so there is never more than one.
  `Windows` publishes that id to a small shared store before paint.
- **Frames read it live.** Each frame reads the store instead of a prop, so
  a frame rendered from an old element still reads the current value.
- **Exiting frames step aside.** A frame that is animating out
  (`useIsPresent()` is false) is never active. It gets the `exiting` class
  (no pointer events), `inert` and `aria-hidden`.
- **Focus moves on.** If the exiting frame held focus, the focus is
  dropped and handed to the window in front. The front window's focus step
  also no longer defers to a text field inside an exiting window.
- **Ctrl+F** finds the right search box, because only the real front
  window carries `.active`.

### Regression checks

- tests/window-active.test.ts (4 tests):
  - the active window is the highest one on screen, and minimized windows
    never count;
  - a tie goes to the newest window;
  - 500 random window lists always give exactly one active window;
  - the frame source reads the active id live (not as a prop) and marks
    exiting frames inert.
- scripts/verify-shell.ts, new check: "a window animating out is not
  active, takes no focus, and Ctrl+F finds the window in front".
  1. With the chat in front of Postbox and holding focus, minimize the chat.
  2. One frame later, assert:
     - the chat frame is mid-exit and inert;
     - exactly one `.active` window, and it is Postbox;
     - focus is in Postbox.
  3. Fire Ctrl+F and assert focus lands in "Search Postbox".

### Tests and runs on 2e04bba (rebuilt)

- npm test: **732 before, 736 after, all passing.**
- npm run build: pass
- **test:shell, 5 runs in a row: all pass** (shell, notification and
  playtest checks, including the new race check)
- test:ipc: pass
- test:windows: pass, **drag fps with 8 windows 59.7**
- test:environment: pass
- test:audio: pass
- test:probe: pass
- test:deductions: pass
- test:a11y: pass.
  - 0 contrast failures at every corruption level.
  - 0 keyboard issues (1,268 controls).
  - 0 clipped surfaces and 0 missing states.
  - Keyboard pinning 43/43.
- test:ui E0, A, B, C, D: all pass. Each ending was reached, the epilogue
  verified, and renderer errors were [].
- git status clean afterwards, apart from this report. Diff scan: no
  placeholders, TODO/FIXME or emoji. The commit message is spoiler-free.
- Your save is unaffected. This change touches only the window frames.
