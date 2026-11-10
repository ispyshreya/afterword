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
