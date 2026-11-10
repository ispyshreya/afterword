# Session 14g report (round 14, helper g)

Scope: owner decisions D6 (listening optional), D7 (Recycle Bin check),
D9 (playtest idle limit) and D10 (queue-clear nudge as a chat line).
Started at HEAD 258f22d. Commits:

- f263481: D9, 3-minute idle limit; scrolling and playing media count.
- f741cf6: D9, formatting of the live check.
- 5561386: D7, Recycle Bin UI check (test only).
- 76f1d20: D6, episode review from transcripts; reading-only route test.
- 6e98597: D10, queue-clear chat line and Notebook answer.
- b2083d3: D10, test names by role instead of character name.
- This report.

The owner has finished the game, so this report names story mechanics
plainly. Commit messages, test names and logs stay spoiler-free.

## 1. Roadmap/bug IDs completed

### D6. Listening is optional

**Audit: every place where playing a recording could be needed, and how
it is satisfied now**

| Where | Before | Now |
|---|---|---|
| Ch2 task "Review Episodes 1–4 rough cuts" | Opening each episode in Waveline (no listening, but only the recording counted) | Opening the recording, its script PDF (the accessibility transcript) or a production copy. New task counter `openedAny`, one group per episode. |
| Ch5 task "Review the remaining recordings" (episodes 5–8) | Same as above | Same as above |
| Ch2 must-do item: the listener-tips line (D6.3 card) | Opening episode 2 in Waveline, its script, or the four restored production copies (line 35 s later), or listening past 1:15 | Unchanged. Proven by the reading route. While the line is on its way the Notebook doesn't nag. |
| Prologue must-do item: the west-coast aside | Comes with the "keep 5 photos" task | Unchanged (no audio) |
| Ch7: the wipe starting (needed before any final action) | Wren's video reaching its end, or 3 min after mounting | Unchanged. The video shows its transcript under the player. "Finish video" jumps to the end with no sound and starts the wipe. Leaving it alone, the timer starts the wipe. |
| Deduction cards that are recordings (the 2009 tape, the memos including Day 749) | Pinned from the Waveline list row or reader | Unchanged. A test pins every accepted recording card with nothing played. |
| Spectrogram fragment (outro) | Spectrogram view draws without playback | Unchanged |
| Relay voice messages | Full transcript shown before playback; nothing waits on them | Unchanged |
| Pulse final-night replay | The heart-rate sheet (the card) shows without the replay | Unchanged; the replay is optional |
| Hearth Home timeline | Log rows open by clicking or by scrubbing; no audio | Unchanged |
| Onboarding video | Autoplays on a new assignment; nothing waits on it; the window can be closed | Unchanged |
| Ending epilogues (episode 9 etc.) | Play after the run is complete; the finale has a skip | Unchanged; not part of completing a chapter |

Only two rules in the game listen for playback (the listener-tips line and
the video's end). Each has a reading or timer twin.

**New test `tests/reading-route.test.ts` (16 tests)**

- Static audit:
  - every playback rule has a non-playback twin with the same effect;
  - a line sent by playback is also sent by opening a plain document;
  - a video whose end moves the story on is skippable;
  - every task group that contains a recording also contains a transcript
    (8 of them, the eight episodes);
  - must-do items never wait for playback;
  - every recording card pins without being played.
- Reading-only route: a whole game, new assignment to an ending.
  - Chapters 0–7, one test per chapter.
  - Every task and every page is done by opening files and pinning.
  - Episodes are reviewed from their scripts; no recording is even opened.
  - The listener-tips line arrives from reading the script.
  - No media position is ever reported, so nothing played for even one
    second.
  - In Chapter 7 the video is read, then "Finish video" is pressed (the
    only media report, a jump to the end). The wipe starts and the run
    ends in C.
  - A second Chapter 7 run never touches the video: the timer starts the
    wipe and the run ends in A.
- I checked that the test fails if the Chapter 2 task goes back to
  counting recordings only.
- Real UI: test:deductions already ends the Chapter 2 hold by reading
  episode 2 in pass 1 and by listening in pass 2. The five route scripts
  still listen to episode 2 and pass, so audio stays fully playable.

### D7. Recycle Bin batch view (check only, no product change)

I extended `restoreAllAndCheckBin` in `scripts/verify-deduction-pins.ts`
(runs in both Chapter 1 passes). It now checks:

- **Before Restore All, in Icons and in Details:**
  - the summary row is visible with 1:47 AM;
  - exactly the 8 batch folders are listed;
  - no loose batch file is listed;
  - in Details, the 8 folders sit in the group under the summary row.
- **After Restore All, in both views:**
  - the summary row is still visible with its time;
  - it says "all restored";
  - the folders have left the bin.

It passed on the current build, so no product change was needed.

### D9. Playtest idle limit

- `IDLE_AFTER_SECONDS` is now 180.
- These count as activity:
  - mouse and keyboard (as before);
  - wheel and `scroll` events in any window, heard in the capture phase,
    so scrollbar drags and keyboard scrolling count too;
  - playback reports, which every recording or video sends while it plays
    (Waveline, Reel, voice messages).
- The report's intro line now says "a window was scrolled ... in the last
  3 minutes".
- README and CHANGELOG don't state the limit, so neither changed.
- Unit tests:
  - the edge at 179/180 s, through `isActivePlay`;
  - the running recorder under fake timers: 179 counted, the 180th not;
    scroll revives it; a playing recording keeps it alive and the limit
    runs from the last reported position; mouse and keys still count.
- Live check (`verify-playtest`, part of test:shell): the page clock is
  moved instead of waited out.
  - Still counting at 179 s, stopped at 181 s.
  - A programmatic scroll of a Notebook pane revives counting.
  - A recording playing 700 s after the click keeps counting; a paused
    one doesn't.

### D10. Queue-clear nudge is a chat line

- The system toast is removed. The same rule ids (`chN.queueClear`, once
  per chapter) now send a one-line beat, `chN.queueClear`, through the
  normal chat path. The pacer then gives a closed chat 14c's toast and
  unread count.
- The lines, each written for his voice at that point:
  - Ch1: "look at you, queue's all clear! that's everything for today,
    take a breather :)"
  - Ch2: "queue's empty! that's everything for today, go take a breather
    :)"
  - Ch3: "all done! that's everything for today. take a breather, you
    earned it :)" (after the first crack he keeps up the cheerful act, as
    his Ch3 nudge does)
  - Ch4: "that's everything for today :) take a breather. if anything
    else turns up, send it my way first" (fits his "a little too
    interested" Ch4 tone and the flag-audio-to-me beat)
  - Ch5: "that's everything for today. take a breather, you've earned
    it." (fewer jokes, no emoticon)
  - Ch6: "That's everything for today. Take a breather." (the post-lockdown
    shift: capitals, full stops, no emoticons; the Ch6 queue includes
    accepting the lockdown, so this always comes after it)
- **Notebook answer:** "…but what about the things that don’t fit?"
  - It is in the held-note handwriting style (`handwriting held-note`,
    `data-queue-note`).
  - It shows in that chapter once his line is in the chat, while any page
    is open. It is worked out from the chat log, so nothing new is stored.
- **Safety:**
  - The bubble has no evidence id. It pins only as a plain `chat:N` card,
    which no blank accepts (tested in every chapter, including a refused
    solve).
  - Required lines, must-do lists, the 14b repair and the gates are
    untouched. Digests of every earlier beat, every earlier rule, and of
    `chatDeliveries` plus all must-do lists equal their values from before
    the change.
  - Chapter Select's replayed history contains no such line.
  - A run whose nudge already fired as a toast (a 14d-era save) is not
    nudged again.
- New tests/queue-clear.test.ts (13 tests). Updated chat.test (beat list,
  additions only) and notebook-pages (the old toast test now checks the
  chat line). Live check added to verify-notifications: the chat toast
  shows the line, there is no system toast, the taskbar unread badge shows,
  and the Notebook shows the handwritten line.

## 2. Tests

- npm test: **750 before, 783 after, all passing.**
- npm run build: pass.
- Final runs on b2083d3's code (built from 6e98597; b2083d3 only renames
  two tests):
  - test:shell: pass (shell, notification checks incl. D10, playtest checks
    incl. D9)
  - test:windows: pass, **drag fps with 8 windows 60.0**
  - test:environment: pass
  - test:audio: pass
  - test:probe: pass
  - test:ipc: pass
  - test:deductions: pass (166 s, incl. the D7 bin checks; renderer
    errors 0)
  - test:ui E0, A, B, C, D: all pass. Each ending was reached, the
    epilogue verified, and renderer errors were [].
  - test:a11y: pass. 0 contrast failures at every level (17,250 pairs), 0
    keyboard issues (708 controls), 0 clipped surfaces, 0 missing states,
    keyboard pinning 43/43.
- git status clean. Diff scan: no placeholders, TODO/FIXME or emoji. No
  copies of tests or sources were left in the repo; temporary probes lived
  in the session scratchpad.

## How your save was checked

- I never read, opened or wrote %APPDATA%. Every launch used a temp
  profile.
- tests/queue-clear.test.ts copies chapter5.json and autosave.json from
  the read-only backup into a temp folder (deleted afterwards). It
  checks:
  - The checkpoint loads with no queue-clear line anywhere in its history.
  - After 10 minutes of play with the Chapter 5 queue done, the loaded
    history is unchanged, and every new line is in Chapter 5. Nothing goes
    into past chapters.
  - The autosave loads in Chapter 0 with no such line.
  - The same check runs in CI on the id-only fixture of the checkpoint.
- The existing 14b/14d/14f owner-save tests still pass.
- The save format is unchanged. D6 changes only how a task counts, and D9
  touches only settings and the playtest log.

## 3. Anything not finished, by ID

None.

## 4. Anything Shreya needs to do

- **Read the six queue-clear lines** above and say if any should change.
  The Ch4 line ("send it my way first") hints at his control a little.
  Say if you'd rather it stayed neutral.
- **The listener-tips line still comes 35 seconds after you open episode
  2 or its script.** By the time you have read the transcript it has
  arrived. If you solve the chapter's last page within those 35 seconds,
  the chapter waits out the rest. Say if you want it sooner.
- **The final video:** without "Finish video" the wipe starts 3 minutes
  after mounting. That is the existing design and I kept it.
- Nothing to install.

## Owner follow-up

Started at 3d8dec0. Commits:

- afa179f: the two reworded queue-clear lines.
- 3211bc5: the settling state for a chapter waiting only on a timer.
- This report section.

### 1. Two queue-clear lines reworded

- Ch2 is now exactly: "queue's empty! go stretch, grab a snack, that's it
  for today :)"
- Ch6 is now exactly: "That's everything for today. Step away from the
  screen for a while."
- Ch1, Ch3, Ch4 (with "send it my way first") and Ch5 are unchanged.
- The additions-only digests (every earlier beat and rule, required lines,
  must-do lists) still match. The voice tests still pass: Ch2 is
  lowercase with ":)", and Ch6 has capitals with no emoticon.

### 2. A solved chapter that waits only on a timer

**What I chose: both a visible rest and a shorter wait.**

- **When it applies.** The last page is solved, and every missing must-do
  item is a supervisor line already on its way. Today that is the
  listener-tips line after opening episode 2 or its script. I call this
  the chapter *settling*. It is not the 14b *held* case:
  - The "Something still doesn't add up" toast does not show.
  - No handwritten pointer line shows.
- **The wait is shorter.** The pending line is brought forward to arrive
  at most 4 seconds later (`SETTLE_SECONDS`). A line whose own remaining
  delay is shorter keeps it. The chapter ends by itself the moment the
  line arrives.
  - The wait is not zero, so the moment reads as the solved page resting,
    not an instant cut. It is short enough never to look stuck.
  - The same cap applies if the player opens the episode only after
    solving the last page, while the chapter is held.
- **The Notebook while settling:**
  - A handwritten status line, "Just finishing my notes", in the
    held-note colour, with three pen dots that rise and fade in turn.
  - Under Reduce Motion the dots stay still and fully drawn.
  - It is a polite live region (`role="status"`), so screen readers
    announce it.
  - The pages above stay as they were (solved).
  - A frozen game would show neither the new line nor the moving dots.
- **The 14b held case is unchanged.** If the player still has to do
  something (nothing is on its way), the toast and the pointer line show
  as before.
- **History.** The line is logged when it actually arrives: in its
  chapter, after the last page was solved, and before anything of the
  next chapter. The 14b load-time repair is unchanged. It only applies to
  saves already past the chapter, and it still places a missing line at
  "last opened + delay". That is a sensible position for a line that
  arrived during play, so the two stay consistent. The save format is
  unchanged (it only changes a pending line's due time).

**Tests**

- tests/progression-gates.test.ts, updated and new:
  - Opening any trigger file after the last page settles the chapter.
    The line arrives after 4 s, not 35 s, and the chapter moves on.
  - Solving the last page with the line already on its way settles.
    There is no held toast and no pointer line. The line arrives within
    4 s, in its chapter, after the solve, and nothing of that chapter
    comes after it.
  - A line with less than 4 s left keeps its own timing.
  - A held chapter where the player still has something to do does not
    settle.
  - The Notebook markup shows the settling status (status role, live
    region, decorative dots) and no pointer line.
- Real UI (`test:deductions`, Chapter 2 pass 1, the reading pass): after
  reading episode 2 the Notebook must show the settling status as a
  `status`, with no pointer line. The check also asserts:
  - the pen dots are still under Reduce Motion (the script's setting);
  - the dots animate (`pen-dot`) when Reduce Motion is off;
  - the chapter ends by itself in less than the line's full delay.
  - Measured: settled 3 to 4 s, then ended. Pass 2 (listening) still ends
    at once.

### Checks on the final code (3211bc5, rebuilt)

- npm test: **783 before, 787 after, all passing.**
- npm run build: pass.
- test:environment, test:audio, test:probe, test:ipc: pass.
- test:deductions: pass (143 s, renderer errors 0, including the settling
  check).
- test:ui E0, A, B, C, D: all pass. Each ending was reached, the epilogue
  verified, and renderer errors were [].
- test:a11y: pass. 0 contrast failures at every level, 0 keyboard issues
  (708 controls), 0 clipped surfaces, 0 missing states, keyboard pinning
  43/43.
- test:windows: pass on the rerun, **drag fps with 8 windows 57.3**.
  - The first run in the batch measured 38.5 fps.
  - At the time another Afterword (packaged, running since Nov 9 11:36)
    and a separate Electron instance (since Nov 9 12:04) were using a lot
    of CPU.
  - I did not start either of them and did not stop them.
- test:shell: **not green on this machine right now, for an outside
  reason.**
  - All shell checks pass except "error log is written ... and copied by
    Copy log". The log file is written; the clipboard read comes back
    empty.
  - test:playtest's clipboard check fails the same way, and only that
    one.
  - The Windows clipboard itself is unavailable to every process here:
    PowerShell's Set-Clipboard/Get-Clipboard fail with "Requested
    Clipboard operation did not succeed". A 10-minute retry loop never
    got it back.
  - No change in this follow-up touches the error log, the clipboard or
    Settings.
  - The same checks passed on 590e889 earlier, when the clipboard worked.
  - test:notify passes in full (including the D10 queue-clear checks),
    and so do all the other playtest checks.
  - Please rerun test:shell once the clipboard is free again (for example
    after closing the other Afterword and Electron windows).
- git status is clean. Diff scan: no placeholders, TODO/FIXME or emoji.
  No test or source copies were left in the repo; probes lived in the
  session scratchpad and system temp.

### Owner's save

- %APPDATA% was never touched. Every launch used a temp profile.
- The owner-save tests (14b, 14d, 14f, 14g) all pass on copies.
- Her checkpoint is in Chapter 5, which has no timed line. The settling
  rule only changes how soon an already scheduled line arrives, so her
  saves load exactly as before.

## Continuation 1 (manager verification: intermittent Ctrl+F check in test:shell)

Fix commit: 7c7484b. Report update: this section.

### Root cause

- **An app's code loads on its first open.** Before the idle-time preload
  has run (1.5 s after the desktop appears), the first window of an app
  shows only its loading note for a moment. Its title bar is already
  there, so the window looks open.
- **Ctrl+F looked for the search box once.** If it was pressed in that
  moment, there was no search box yet, so nothing was focused and focus
  stayed on the window frame. The window was the only `.active` one, which
  matches what the manager saw.
- **test:shell hits that moment.** It opens Postbox about 0.8 s after the
  Chapter Select boot, so on a loaded machine that first Postbox open can
  land before its code has arrived.
- **The later timeout most likely follows from it.** Without a focused
  text field, the "hello" and Esc typed next are not caught by a search
  box, and the rest of the window steps run in a different state.
- **What I could not reproduce.** CDP CPU throttling (4x to 20x) and a
  24-thread busy loop alone never made Postbox's code late enough: it is a
  small local file.

**Deterministic reproduction**

- I delayed only the Postbox code file by 2.5 s with a main-process file
  protocol handler, set from the test.
- Before the fix the check failed every time. The new diagnostics said:
  "focus on section.os-window.active; active window Postbox".
- After the fix it passed every time.
- I checked the other candidates and they did not explain it:
  - the 14e two-active-windows race: one active window, as you saw;
  - the 14c chat toast and unread updates;
  - the settling status and Notebook lines: neither takes focus;
  - a stale active window in the Ctrl+F handler.

### Fix (product)

- `src/engine/os/searchFocus.ts`, used by App's Ctrl+F.
- When the window in front has no search box yet, Ctrl+F waits up to 5 s
  for one to appear in that same window, then focuses it.
- Anything typed while it waits is kept and put into the box. Backspace
  works; modifier keys alone change nothing.
- The wait is dropped by any other key or shortcut, a click, another
  window coming to the front, or the window closing.
- When the box is already there, Ctrl+F behaves exactly as before.

### Checks

- **verify-shell:**
  - It now delays the first Postbox code load by 2.5 s on every run, so
    the race is exercised each time instead of by chance.
  - It waits for focus instead of sampling it once.
  - New check: "Ctrl+F while an app is still opening waits for its search
    box and keeps what was typed".
  - A failure prints where focus is (element, class, label), which window
    is active, and whether the app is still loading.
- **Unit tests** (tests/shortcuts.test.ts, 4 new):
  - printable keys and Backspace are kept;
  - modifier keys alone change nothing;
  - other keys and shortcuts drop the wait;
  - the wait is bounded.

### Runs

- **test:shell 8 times in a row** on 7c7484b. Each run ran verify-shell,
  verify-notifications and verify-playtest separately, so a clipboard
  failure could not stop the chain.
  - Every run: 74 checks passed.
  - The only failures were the two clipboard checks you accepted as
    environmental: the error log Copy log check and the playtest report
    copy check.
  - The new Ctrl+F checks passed 8 of 8 with the slowed load.
- **Full check list on 7c7484b (rebuilt):**
  - npm test: **787 before, 791 after, all passing**
  - build: pass
  - test:ipc: pass
  - test:windows: pass, **drag fps with 8 windows 57.0**
  - test:environment, test:audio, test:probe: pass
  - test:deductions: pass (140 s, settled 3 s, renderer errors 0)
  - test:ui E0, A, B, C, D: each ending reached, renderer errors []
  - test:a11y: pass. 0 contrast failures, 0 keyboard issues (708
    controls), 0 clipped surfaces, keyboard pinning 43/43.
  - test:shell inside this batch: the same clipboard check only.
- **Processes.** I never touched the owner's packaged game or anything
  using %APPDATA%\afterword. The only processes I stopped were my own: the
  busy-loop stress script and the Playwright Electron processes from my
  repro runs (temp profiles under %TEMP%\afterword-*).
- git status is clean. Diff scan: no placeholders, TODO/FIXME or emoji.
  The repro scripts lived in the session scratchpad, not the repo.
- **Owner's save:** untouched. This change only affects Ctrl+F in the
  shell.
