# Session summary

This is the one summary file for the fix sessions. Add new sections here;
do not create another summary file.

## Six protected screenshots: restore or commit (Session 11, owner decides)

These six tracked screenshots show as modified in the working tree:

- audit/screenshots/SPOILERS/routes/hearth-scrubbed.png
- audit/screenshots/SPOILERS/routes/pulse-grey.png
- audit/screenshots/SPOILERS/routes/pulse-replaying.png
- audit/screenshots/SPOILERS/routes/spectrogram-playtest.png
- audit/screenshots/desktop-ch0-1280x720.png
- audit/screenshots/desktop-ch0-2560x1440.png

**Recommendation: restore all six to their committed versions**
(`git restore -- <the six paths>`), rather than committing the working copies.

Reason:

- The working copies were written by check runs, not made on purpose. Each
  one has the same size in pixels as its committed version and differs from
  it in under 0.5% of its pixels (0.009% to 0.49%), which is ordinary
  run-to-run noise from a re-capture. Committing them would add about 5 MB of
  binary history and record nothing new.
- Since Session 11, no check script writes into `audit/screenshots/` unless
  it is run with `AFTERWORD_CAPTURE_TRACKED=1` (or `--capture-tracked`).
  After a one-time restore, the working tree stays clean through any number
  of check runs, so the files cannot drift again by accident.
- If fresh reference captures are wanted later, rerun the capturing script
  with the opt-in on purpose and commit the result as its own change.

Nothing was restored or committed for these files; the choice is the owner's.

## Session 12 independent re-audit

Commit reviewed: `0459d95`. **PLAYABLE WITH ISSUES**, overall implementation 7/10, A-L verified coverage 89.32%. Unit suite 452/452; build, five routes and probe pass. Offline sampler failed its active-sample threshold (473/480), with zero outbound endpoints observed. Original AW defects: 47 fixed, 3 partial; six additional findings. No game code or protected screenshot changed.

Reports: `audit/v2/`; exact targeted reruns: `audit/v2/AFTERWORD_IMPROVEMENT_ROADMAP.md`. Re-run portions of Sessions 3/4, 5, 6, 9, 10 and 11, then Session 12. See `session-12.md` for the validation limits. Keep raw audit captures private.

## Round 13 fix round

**Every code fix in the Session 12 roadmap is done, and the offline check now passes at full length.** Six helpers ran one at a time (13a-13f). Each was checked independently before pushing, and CI was green after each one. The game has not been re-audited or played by a person since these fixes.

1. **Roadmap and bug IDs completed**

| Helper | IDs | What changed |
|---|---|---|
| 13a | AW-054 | Unlocking a tool now autosaves straight away |
| 13b | AW-014, AW-029 | Restored files have readable contents; the filesystem has one canonical path |
| 13c | AW-053 | Calendar week view, Corkboard panning, System Log filter, Driftwood tabs |
| 13d | AW-052, AW-055 | Cached video and voicemail play; transcript voices follow the current speaker |
| 13e | AW-025, AW-056 | The wipe removes items from open app views at the same moment as the file explorer; Reduce Motion has real variants |
| 13f | AW-051, 4.6, 4.4 (sampler and full run) | Everything pinnable with the mouse can be pinned by keyboard; keyboard-driven accessibility checks now include reader and menu states; offline sampler fixed |

2. **Tests: 452 before, 624 after, all passing (yes).** Final check on `601964c`, the last code commit, with a package rebuilt from it:
   - Unit tests, build, audio, shell, environment, accessibility and probe checks pass. All five UI routes pass with zero renderer errors.
   - Dragging with eight windows open runs at 59.7 fps (needed 55).
   - Keyboard: 34 surfaces driven by real key presses. On 31 the card was confirmed in the Notebook; the other 3 have no Pin and open their menu by keys. All 43 checks pass.
   - Accessibility: 16,146 text pairs with 0 contrast failures, covering 23 reader states and 7 menu states at corruption 0-5. Lowest ratios are 4.73:1 for normal text and 3.81:1 for large text.
   - Offline, full 10-minute run on the package: 627 active samples (needed 480) and 0 outbound endpoints. This check ran locally, not in CI.
   - CI: Tests, UI routes (including the new Keyboard pinning job) and Windows builds all succeeded on `700fda5`.

   Why the offline check failed before: the sampler slept a fixed second on top of each sample's cost, so samples came about every 1.22 s, which allows only about 490 in 10 minutes. It now runs on a fixed schedule. A second bug let samples with no game running count as active; that is fixed too. The 480 threshold did not change.

3. **Not finished, by ID**
   - 4.3: not tested on a clean Windows 10/11 machine or a standard account.
   - 4.4: the offline check samples socket tables once a second. It is not a packet capture or a disconnected-machine test, so a socket opened and closed between samples would not be seen.
   - 4.5: no independent 2-hour soak.
   - 4.7 / E11: no blind human playthrough or listening review.
   - Accessibility limits: no screen reader was run, and key presses came through the test driver, not a physical keyboard. Rows in Notes, Waveline, Driftwood, Snapshots, My Files, Calendar and Corkboard are one Tab stop each, so long folders take many presses.
   - The Session 12 independent re-audit has not been repeated against this code. Its `remaining-runtime.ts` script needs a new sample selector first.

4. **What Shreya needs to do**
   - Play the game blind and listen through the Sound Test. Only a person can do these two.
   - Optional: try the installer on a standard account or another PC, or run with the network unplugged, for stronger offline proof.
   - Optional: decide on code signing.
   - The six screenshots above were restored to their committed versions at the start of this round, so that decision is closed.
   - You may notice one small visual change: hidden files are now less faded and slanted, because the old fade failed contrast.

## Round 14

**Every Round 14 item is done, and so are the changes you asked for while it ran.** Seven helpers ran one at a time (14a-14g). Each was checked independently on the final build, then pushed, and CI was green after each one. Your save files were never opened by any test, and the read-only backup still matches. The game has not been re-audited since these changes; you asked for that to wait.

1. **Items done**

| Helper | Items | What changed |
|---|---|---|
| 14a | A1, A2, A6 | The Recycle Bin's batch row stays after Restore All, and any file from the batch counts. Email and headers are always two separate cards, with Pin in Properties. Every blank accepts each card a reasonable player could pin. A new check solves every page with real right-click, drag and keyboard pins. |
| 14b | A3, G1-G4 | Hidden must-do list per chapter, so no chapter can end with something missing. The Ch6 softlock was the optional small-talk reply, not the listener-tips line. Old saves get any missing required line put back in place when they load. The Notebook shows a handwritten pointer to the app. |
| 14c | A4, A5, N1-N3 | Drafts Send is greyed out with a plain note and a toast when it opens. Chat button on the taskbar, tray ghost, Start menu and Console. Marcus toasts and unread counts. Red dots for new things only, with a test that proves they ignore clues. |
| 14d | B1-B5 | Open questions at the top and cards newest first. Every sentence shows from its chapter start, with typed blanks. Solved pages fold into plain facts, so the Questions tab reads as a case summary. Professor's first hint names an app. "Pin here" spot on the taskbar. |
| 14e | P1 | Opt-in offline playtest log with "Copy my playtest report" (numbers and question IDs only). Also fixed a bug where a closing window could stay marked active. |
| 14f | C1 | Content cut to 252 items / 18,678 words (from 1,700 / 61,360). All 117 required items are kept unchanged, each with 2-3 decoys from the same week. The bin shows the 312-file batch as 8 folders. |
| 14g | Your follow-ups | Episode listening is optional (reading counts). Bin check. 3-minute idle limit. Marcus's queue-clear lines plus the Notebook's "...but what about the things that don't fit?". A visible "Just finishing my notes" pause of at most 4 s. Ctrl+F waits for an app that is still opening. |
| H1 | Housekeeping | `npm run dist:win` rebuilt the installer and the portable exe, and `release/SHA256SUMS.txt` was regenerated and verified. |

   Your decisions applied this round:
   - Marcus offers the west-coast line himself, as a passing excuse.
   - The headers card is renamed "Received headers · a tape from 2009".
   - The deductions check stays in CI.
   - The tray ghost opens the chat.
   - App dots clear when the app is opened, while items keep their own markers.
   - About 2 hours of play, with no further cuts.
   - The Recycle Bin keeps 8 folders.
   - Chapter 1 tasks are 10 photos and 3 bank statements.
   - Two queue-clear lines reworded.

2. **Tests: 624 before, 791 after, all passing (yes).** Final check on `e59978c`, the last code commit, with the package rebuilt:
   - Unit tests, build, IPC, environment, accessibility, audio, probe and the new deductions check pass. All five routes (E0, A, B, C, D) reach their ending with zero renderer errors.
   - Dragging with eight windows open runs at 56.8 fps (needed 55).
   - Shell check: 5 of the last 7 runs passed fully. One failed only on the clipboard checks, while the Windows clipboard was broken on this PC. One failed two playtest checks while you were using the desktop (that feature counts only focused time). After that, 3 runs in a row passed in full.
   - Offline check on the new package, full 10-minute run: 624 samples with the game running (needed 480) and 0 connections to anything outside this computer. It ran locally, not in CI.
   - CI: Tests, UI routes (including the new Deductions job) and Windows builds succeeded after every helper, last on `3ee3a20`.
   - Two helpers needed one continuation each: 14e for the two-active-windows race, 14g for the Ctrl+F race. Both were fixed in the game, not by loosening checks.

3. **Not finished**
   - A2: the "same card twice" symptom never reproduced. It is made impossible by design and checked on every run.
   - The full playthrough is estimated at about 2 h 20 min, not 1 hour. Reading and listening is now about an hour; the rest is puzzles and tasks. You accepted this.
   - Not re-audited (as you asked). Not tested on a clean PC or a standard account. No screen reader or physical-keyboard pass. The offline proof is socket sampling, not a packet capture.
   - Not scheduled: a bare `--debug` launch exits silently. Use `-- --debug`.

4. **What Shreya needs to do**
   - Play from a new assignment, and say if any new in-game wording should change: Marcus's west-coast excuse, the six queue-clear lines, the solved-page facts, the "Just finishing my notes" pause and the Drafts Send notes.
   - Your current save loads. In the Chapter 5 checkpoint, the missing west-coast line is added when it loads, one pin of a removed text is dropped, and history of removed items is dropped.
   - Optional: install from `release/` and check `SHA256SUMS.txt`, decide on code signing, and say when you want the re-audit and Round 15.

## Round 15 (owner's second playthrough feedback and new features)

1. **Shipped (spoiler-free, by component and mechanic)**
   - Feedback fixes R1-R9 and owner playtest fixes: puzzle-hook rule, camera notch, CI diet, chat reply drawer (late and small-talk replies never expire).
   - D1-D7: new desktop puzzles across chapters, each with a hook, a Notebook question and a payoff.
   - S1-S8: supervisor and stealth mechanics, including the tray ghost eyes rule, away status, re-lock and later-chapter consequences.
   - M1: ghost cursor set piece, with Reduce Motion fades.
   - O1-O2: cold open and chapter-ending transitions.
   - E1-E4: staged wipe climax, crash-and-reboot on every completed wipe, per-ending epilogue scenes, gallery replay of the shots recorded at first reach.
   - T1: trailer and screenshot mode (debug and --capture only).
   - H1: full suite, Windows build, checksums, push, heavy CI.

2. **Tests: 797 before (start of round), 1159 after, all passing (yes).** Final suite on `6273202`: unit (68 files), build, IPC, shell, windows, environment, accessibility, keyboard, audio, probe, deductions and routes E0, A, B, C, D all passed first time, no reruns.
   - Installer SHA-256: `b02317e8cc5e445aec974ceacb11a74a75ff897c00b38b10a71f37fc376ccc85`
   - Portable SHA-256: `4e94a41b00b8e6de671b15f9462494008161ed21c59d6c79a1d9e5767083436b`

3. **Known items**
   - Spoiler screenshots were tracked in earlier history and are now untracked and ignored; history still contains them until the owner's single cleanup before public release.
   - Several timing and wording choices are marked for the owner to check on the next play (see the per-session reports).
   - Two check-script timing flakes were root-caused and fixed in the scripts, not the game.
   - Not tested on a clean PC; no code signing.

## Round 16 (owner playtest feedback)

1. **Feedback addressed**
   - A. Player-facing copy cut: 29 strings removed, 25 shortened; one calendar hook added for a Chapter 1 security question (16-1).
   - B. Waveline episodes 1-4 shortened by about 40 percent and their recordings cut from 300 s to 180 s (16-2).
   - C. Episode playback now shows a picture panel with per-episode painted visuals (16-3).
2. **Tests (HEAD before final docs commit)**: unit 1174/1174 (69 files); build, audio, shell, windows, environment, a11y at all corruption levels, keyboard, probe, deductions, and routes E0/A/B/C/D all pass. The shell check failed once and passed on the single rerun. Spoiler scan of the round's diff: no leaks in commit messages, no tracked files under the spoiler screenshot folder.
3. **Release (SHA-256, release/SHA256SUMS.txt)**
   - Afterword Setup 1.0.0.exe: 1148ac85e2cdf044da0cf078d90e14fbb3392168a6303df61ac85ec83f7e8b0b
   - Afterword-1.0.0-portable.exe: ad94ad00985121df0b5bab1b0e6e0c6ea8165d3c5b957f5238e24f23805f36ef
4. **Known items**: unsigned; not tested on a clean PC; CI skipped for this push (billing).
