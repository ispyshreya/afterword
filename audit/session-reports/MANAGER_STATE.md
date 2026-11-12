# Manager state

## Round 15 (owner's second playthrough feedback + new features)

- Plan: audit/REPLAY_FEEDBACK.md (R1-R8) and audit/ROUND15_PLAN.md. Same spoiler rule as Round 14: owner reports may describe mechanics; commit messages and public text stay spoiler-free; story specifics in audit/SPOILERS_DEV_NOTES.md.
- Phase A: 15-0 = R1-R4, R6-R8 (+ padlock overlay check; owner commit cb1a3aa redrew doodle art but did not remove the overlay); 15-1 = slice S1-S3, S8, D2, D6. Then CHECKPOINT (manager full suite, dist:win, SHA256SUMS, push) and STOP for the owner's verdict.
- Phase B (only after owner go): E1-E4 (+R5), D1, D3, D4, D5, D7, S4-S7 (if slice proved), M1, O1-O2, T1, H1, SUMMARY.md Round 15 section.
- Token rules: helpers search with rg, never read whole folders/big content files; all check output piped to files, read tail only. Helper runs full check list before its final commit. Manager runs the full suite only at the checkpoint(s) and at the end; between those, reviews helper summary, git diff --stat, diff scan and CI.
- Owner save: fresh read-only backup with hashes in .scratch/owner-save-backup-2026-11-11/ (owner replayed since the 11-09 backup). Never touch; every change must keep it loading.
- Phase B order (owner, 2026-11-12): 15-2 owner playtest fixes (a puzzle hooks rule + D2/D6 hooks, b webcam notch, c CI diet, d chat reply drawer); 15-3 E1; 15-4 E2-E4 + R5 (+E3 closure); 15-5 D1, D3; 15-6 D4, D5; 15-7 D7 + M1; 15-8 S4-S7 + tray ghost eyes rule; 15-9 O1, O2; 15-10 T1; FINAL H1 (full suite, dist:win, SHA256SUMS, push, heavy CI via workflow_dispatch, SUMMARY.md Round 15). Manager full suite only after 15-4, after 15-8 and at the end.
- Owner save: new read-only backup with hashes in .scratch/owner-save-backup-2026-11-12/ (owner played the slice; includes Chapter Select saves select*.json). Never touch.
- Current helper: 15-2
- Current step: Phase B started; 15-2 helper running
- Continuations used (current helper): 0 of 2

### Round 15 log
- Setup: REPLAY_FEEDBACK.md and ROUND15_PLAN.md committed and pushed (24d1700, on top of owner commit cb1a3aa). Owner save backed up 2026-11-11.
- 15-0: helper started (R1-R4, R6-R8). Continuations used: 0 of 2.
- 15-0: helper commits 52ce329 (R7), 05d2697 (R2 R3 R8), 0519a16 (R1), 01d09c8 (R6), 756f804 (R4), e35054b (deductions script), fa83ff9 (report); unit 797 -> 820, all checks reported pass (drag fps 161.7; a11y 0 failures, lowest 4.81:1 / 3.81:1 large). R4: no overlay existed after cb1a3aa; three hard-to-read clues fixed. test:environment flaked twice (Dropbox Vite-cache lock; corkboard pan) then passed twice. Commit messages spoiler-free; diff scan clean. Owner backup copies load. Pushed. Owner decisions pending: three extra blank labels (recording / settings page / calendar entry); check darker portrait detail on next play.
- Owner added R9 (voicemail line + supporting note) to 15-0; committed d60153e; sent to the 15-0 helper as an owner follow-up.
- Owner decisions (2026-11-11): R8 keep the three extra labels (recording / settings page / calendar entry). R9 applied as 15-0 follow-up, then 15-1. Owner checks the darker portrait detail on next play.
- 15-0 R9: helper commit 8d275dd (one voicemail line reworded, one supporting board card in the same chapter, scoped baselines/tests; report section in session-15-0.md); unit 820 -> 821; content checks reported pass. Helper session ended on a usage limit after committing (not a failure). Commit message spoiler-free. PASS. 15-0 complete.
- CI on 24d1700, 865fa03, d60153e: Tests and UI routes success; Windows builds red only at the final upload step ("Artifact storage quota has been hit"; 37 stored artifacts). Build and tests inside that job pass. Account quota, not code; clearing old artifacts is the owner's call.
- 15-1: helper started (S1-S3, S8, D2, D6). Continuations used: 0 of 2.
- 15-1: helper hit a usage limit mid-work (no commits; uncommitted work in 13 files + 2 new). Resumed the same helper with its context (usage limit, not a failure; does not count as a continuation). Continuations used: 0 of 2.
- 15-1: helper commits 2a6f4ca (S1-S3, S8, D2, D6 + unit tests), ccd5573 (route script plays the three puzzles), 9650fba (a11y sweep of new surfaces; test:deductions pre-solves chapter puzzles), 564854c (report + dev notes); unit 821 -> 852 (54 files); all checks reported pass (drag fps 162.7; a11y 0 failures, lowest 4.68:1 / 3.81:1 large). New optional save fields watchedUntil, renamed, osClockOffset (defaults 0 / {} / 0); backup copies load. Commit messages spoiler-free; diff scan clean (no TODO/placeholder/emoji; no story terms in test names or report). Owner decisions raised: tray ghost eyes closed when unwatched in every chapter; mid-chapter saves in Ch2/3/5 (incl. the Ch5 checkpoint) now need that chapter's new puzzle.
- CHECKPOINT: manager full suite started on 564854c.
- CHECKPOINT result on 564854c: unit 852/852 (54 files), build, ipc, shell, windows (drag 55+ fps), environment, a11y (0 failures; lowest 4.68:1 / 3.81:1 large), keyboard, audio, probe, deductions, routes E0/A/B/C/D all pass first time, no retries. No owner save file modified during the run; read-only backup hashes OK. npm run dist:win built release/Afterword Setup 1.0.0.exe and Afterword-1.0.0-portable.exe; release/SHA256SUMS.txt regenerated (289ef240..., 6cfc8b21...) and verified (release/ is git-ignored). Pushed.
- CI on ce8adf7: Tests success; Windows builds red only at upload (artifact quota, as before); UI routes: Route E0 failed twice (original + rerun) in the new route-script rename step (closeAll after Escape on the file viewer: no active window); Routes A-D, probe, deductions, keyboard pass. Sent back to the 15-1 helper: continuation 1 of 2 (root cause required). Checkpoint held open until CI is green.
- 15-1 continuation 1: root cause: route script's close-all loop counted a window still in its exit fade (class "exiting", never active); on the slower CI runner it waited for a Close button that could not exist. App behaviour correct. Reproduced locally at 4x CPU throttle; fix passes at 4x (3 runs) and 8x. Commit 55dc35d (script-only: loop counts only windows not exiting; no retries or longer timeouts). Helper reran unit 852, build, shell, routes E0/A/B/C/D: pass. Manager reviewed the diff (scripts/playthrough.ts + report section). Game code unchanged, so the checkpoint build and SHA256SUMS stay valid. Pushed; awaiting CI.
- CI on d983ca8: no job started: GitHub says "recent account payments have failed or your spending limit needs to be increased" (Billing & plans). Owner action needed; CI cannot confirm until then. Manager ran routes E0/A/B/C/D locally on d983ca8 instead: all pass; owner saves untouched.
- Current step: STOPPED at the Phase A checkpoint, awaiting the owner's verdict on the slice and the GitHub billing fix. Do not start Phase B without an owner go.
- Owner go (2026-11-12): Phase A done; Phase B started. History rewritten (public repo); local = origin/master at 7f21045, clean. CI still not starting on 7f21045 (billing message); owner action.
- 15-2: helper started (owner playtest fixes a-d). Continuations used: 0 of 2.

## Round 14 (fix round from the owner's first blind playthrough)

- Plan: audit/ROUND14_PLAN.md (owner's items A1-A6, G1-G4, N1-N3, B1-B5, P1, C1, H1). Spoiler rule for this round: reports to the owner may describe story mechanics; commit messages, README, CHANGELOG and public text stay spoiler-free.
- Helper plan (sequential): 14a A1+A2+A6; 14b A3+G1-G4; 14c A4+A5+N1-N3; 14d B1-B5; 14e P1; 14f C1; H1 by manager (dist:win + SHA256SUMS).
- Owner save: never touched. Read-only backup and hashes in .scratch/owner-save-backup-2026-11-09/ (git-ignored); live save hashes must still match SHA256SUMS.txt there after every helper (unless the owner plays in between). Every change must keep that save loading (migration if needed).
- Per-helper manager verification on the final build: npm test, build, test:shell, test:windows (drag fps >= 55), test:environment, test:a11y, test:audio, test:probe, routes E0/A/B/C/D, git status clean afterwards, diff scan (placeholders/TODO/emoji; story terms in commit messages and public text), owner-save load check. Max 2 continuations per helper; root-cause any timeout. Push after pass; all workflows green. Before stopping a verification run, kill its whole process tree.
- Owner-reported issue outside the item list (not scheduled unless the owner asks): launching the installed game with a bare --debug flag exits silently; only "-- --debug" works.
- Current helper: none (Round 14 complete)
- Current step: Round 14 complete; awaiting owner (playthrough, re-audit and Round 15 timing)
- Continuations used (current helper): 0 of 2

### Round 14 log
- Setup: audit/v3 (independent re-audit, READY TO PLAY) and audit/ROUND14_PLAN.md committed as baseline; owner save backed up read-only with hashes.
- 14a: helper started (A1, A2, A6). Continuations used: 0 of 2.
- 14a: helper commits 73452ee (accepts lists, bin batch row, headers block), 50f880f (test:deductions real-UI pin solve), afe8f7e (Properties Tab cycle), e3bf382 (capture folder fix), b6a34a0 (report); 637 tests reported (was 624). A2 symptom not reproducible; made unmistakable plus regression check. Note: 50f880f and afe8f7e had one failing unit test, fixed in e3bf382. Commit messages spoiler-free; diff scan clean. Owner live save hashes match backup before verification. Manager verification of b6a34a0: unit 637/637 (43 files), build, shell, windows (drag fps 59.3), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; owner save hashes unchanged before and after. Continuations used: 0 of 2. PASS.
- 14a CI on e777d63: Windows builds, Tests, UI routes all success.
- 14b: helper started (A3, G1-G4). Continuations used: 0 of 2.
- 14b: helper commits 4d3da89 (must-do gates, extra triggers, load-time chat repair, tests), 9609b8b (real-UI gate check), 1bb042c (report); 670 tests reported. Finding: the owner Ch6 softlock was the optional small-talk reply (never asked), not the listener-tips line (present in her checkpoint; manager confirmed in backup copy). Commit messages spoiler-free; diff scan clean. Manager verification of 1bb042c: unit 670/670 (44 files), build, shell, windows (drag fps 59.7), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; owner save hashes unchanged. Continuations used: 0 of 2. PASS. Owner decision pending: prologue waits for the small-talk question.
- 14b CI on b1c8617: Windows builds, Tests, UI routes all success.
- 14c: helper started (A4, A5, N1-N3). Continuations used: 0 of 2.
- 14c: helper commits 66f4f31 (Send note and nudge, permanent chat button, chat toasts and unread counts, new-item dots, test:notify inside test:shell), 2ac415f (report); 694 tests reported. Commit messages spoiler-free; diff scan clean. Manager verification of 2ac415f: unit 694/694 (45 files), build, shell, windows (drag fps 59.7), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean; owner save hashes unchanged. Continuations used: 0 of 2. PASS.
- Owner decisions (2026-11-09):
  - D1. The west-coast line: Marcus volunteers it naturally in the prologue as a passing excuse (e.g. inbox still a mess from the trip), not out of nowhere. The prologue no longer waits for the small-talk question; the line stays required; the load-time repair still delivers it to old saves. Assigned to 14d.
  - D2. Rename the headers card to "Received headers · a tape from 2009" (approved protected-baseline update). Assigned to 14d.
  - D3. Keep the test:deductions CI job.
  - D4. Keep the tray ghost opening the chat.
  - D5. An app icon's dot clears when the app is opened; inside the app each new item keeps its own unread marker until opened; markers depend only on newness. Assigned to 14d.
- 14c CI on f80c8f5: Tests, Windows builds, UI routes all success.
- 14d: helper started (B1-B5 plus D1, D2, D5). Continuations used: 0 of 2.
- 14d: helper commits b4c5954 (D1+D2), c902814 (D5), 3f333fd (B1-B5), 073cebb and 375e687 (keyboard, text-size and check-script fixes), 5ac5851 (report); 716 tests reported. Protected baseline changed only for the two owner-approved fields (test proves scope). Commit messages spoiler-free; diff scan clean. Manager verification of 5ac5851: unit 716/716 (46 files), build, shell, windows (drag fps 59.3), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean; owner save hashes unchanged. Continuations used: 0 of 2. PASS. Owner to review new in-game wording (west-coast line, solved facts) on next play; queue-clear nudge is a toast (owner may prefer a Marcus line).
- 14d CI on 8c0197a: Windows builds, UI routes, Tests all success.
- 14e: helper started (P1). Continuations used: 0 of 2.
- 14e: helper commits 9553d52 (opt-in playtest log, test:playtest inside test:shell), 42e3841 (report); 732 tests reported. README/CHANGELOG additions spoiler-free. Manager verification of 42e3841: all checks pass (unit 732/732, ipc added to manager list) EXCEPT test:shell failed once (two windows .active at once; Ctrl+F missed Postbox search), then passed twice on rerun: intermittent. Sent back. Continuations used: 1 of 2.
- 14e continuation 1: root cause confirmed: exiting window frames under AnimatePresence kept stale active prop/focus. Fix 2e04bba (single live active id, exiting frames inert and never active, focus handed on) plus deterministic regression check; efdf5cd report. Manager verification of efdf5cd: unit 736/736 (48 files), build, ipc, shell (4 consecutive passes), windows (drag fps 59.7), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean; owner save hashes unchanged. test:offline deferred to H1 (needs packaged exe). Continuations used: 1 of 2. PASS. Owner decisions pending: 2-minute idle cutoff; queue-clear nudge toast vs Marcus line.
- 14e CI on 26c8e9c: UI routes, Windows builds, Tests all success.
- 14f: helper started (C1). Continuations used: 0 of 2.
- 14f: helper commits 3940705 (archive cut, task targets, old-save loading), 16411cc (bin by folder), 85f55f9 (proof tests, volume report), 76a9110 (report); 750 tests reported. Content 1,700 items / 61,360 words -> 252 / 18,678; all 117 required items byte-identical; removals-only proven. Owner checkpoint loads (1 removed pin and 652 removed opened entries dropped), still solves to Ch7. Manager verification of 76a9110: first unit run counted 11 failing files, all helper leftovers copied under git-ignored .scratch/final (moved to manager scratchpad); rerun unit 750/750 (49 files); build, ipc, shell, windows (drag fps 60.0), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean; owner save hashes unchanged. Continuations used: 0 of 2. PASS.
- Owner decisions (2026-11-09, second set):
  - D6. Accept about 2 h of play; no further cuts. Make episode listening optional (transcripts readable or listening skippable) so nothing forces a wait. Assigned to 14g.
  - D7. Keep the 8 Recycle Bin folders; the batch summary row must stay visible. 14g to confirm in a UI check.
  - D8. Chapter 1 tasks 10 photos / 3 bank statements approved.
  - D9. Playtest idle cutoff 3 minutes; audio playback and scrolling count as activity. Assigned to 14g.
  - D10. Queue-clear nudge: no system toast; Marcus says a line like "that's everything for today, take a breather :)", then the Notebook adds a handwritten line "...but what about the things that don't fit?". Assigned to 14g.
- 14g (owner follow-ups D6, D7, D9, D10): helper started. Continuations used: 0 of 2.
- 14f CI on 258f22d: Windows builds, Tests, UI routes all success.
- 14g: helper commits f263481, f741cf6 (D9), 5561386 (D7 check), 76f1d20 (D6 reading route), 6e98597, b2083d3 (D10), 590e889 (report); 783 tests reported. Commit messages spoiler-free; diff scan clean. Manager verification of 590e889: unit 783/783 (51 files), build, ipc, shell, windows (drag fps 60.0), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean; owner save hashes unchanged. Continuations used: 0 of 2. PASS.
- Owner (2026-11-10): queue-clear lines approved with two rewordings (Ch2 "queue's empty! go stretch, grab a snack, that's it for today :)", Ch6 "That's everything for today. Step away from the screen for a while."); others as written. The chapter-complete moment must visibly hold while a required line is still pending (e.g. the 35 s listener-tips wait), so it never looks stuck. Sent to the 14g helper as an owner follow-up (not a failure continuation).
- 14g owner follow-up: afa179f (two reworded lines), 3211bc5 (timer-only settle: visible "Just finishing my notes" status, wait capped at 4 s), b3169f9 (report). Manager verification: all pass except test:shell: clipboard checks failed (Windows clipboard broken machine-wide, confirmed in PowerShell/WinForms; environmental) and "Ctrl+F focuses the active app's search" failed once in 4 runs. Sent back. Continuations used: 1 of 2.
- 14g continuation 1: root cause: first open of an app shows its window before its lazily loaded code arrives; Ctrl+F looked for the search box once. Fix 7c7484b (Ctrl+F waits up to 5 s for the box in the same window, keeps typed text; cancels on other input), verify-shell now forces the slow load every run, diagnostics on failure; e59978c report. Manager verification of e59978c: unit 791/791 (51 files), build, ipc, windows (drag fps 56.8), environment, a11y, audio, probe, deductions, routes E0/A/B/C/D pass with zero renderer errors; git status clean. test:shell over 7 runs: 5 fully green (clipboard back), 1 clipboard-only failure while the clipboard was still broken, 1 failure of two playtest live checks (active seconds after restore 0) at 10:12 while the owner was using the desktop; the feature counts only focused time, so focus taken by another window explains it; not reproduced in 3 further runs (7/7 each). Owner's save: the live autosave changed at 09:51 when the owner quit her own debug game (PID 52800, no longer running); autosave.previous now equals the backed-up autosave; no test process used %APPDATA%. Read-only backup unchanged. Continuations used: 1 of 2. PASS.
- Housekeeping: stopped one orphaned Playwright Electron tree (temp profile, from an earlier helper run). Never touched the owner's game.
- H1 (manager): npm run dist:win built release/Afterword Setup 1.0.0.exe and Afterword-1.0.0-portable.exe from 3ee3a20 (code e59978c); release/SHA256SUMS.txt regenerated (7a1729e2..., 878df8f6...) and verified with sha256sum -c. test:offline on the rebuilt package: 628 samples, 624 active (needed 480), 0 outbound. First attempt pointed AFTERWORD_APP_EXE at the portable exe, which self-extracts and relaunches so the driver timed out; rerun on win-unpacked (the default) passed. 14g CI on 3ee3a20: UI routes, Windows builds, Tests all success.
- Round 14 complete. Round 14 section appended to SUMMARY.md.

## Round 13 (fix round from the Session 12 re-audit, audit/v2/)

- Scope: every remaining item in audit/v2/AFTERWORD_IMPROVEMENT_ROADMAP.md: AW-054, AW-014, AW-029, AW-053, AW-052, AW-055, AW-025, AW-056, AW-051, plus a full-length offline network check (480/480 samples).
- Helper plan (sequential, one helper at a time):
  - 13a: AW-054 (tool-unlock autosave; first because it touches saves)
  - 13b: AW-014, AW-029 (restored-file contents, canonical filesystem path)
  - 13c: AW-053 (app navigation controls)
  - 13d: AW-052, AW-055 (media playback, recording speaker dispatch)
  - 13e: AW-025, AW-056 (deletion across open app views, Reduce Motion)
  - 13f: AW-051 + 4.6 reader/menu accessibility + offline sampler root cause and full-length 480-sample run
- Baseline: six protected screenshots restored to committed versions; Session 12 audit committed as 5914e6a; git status clean. Unit tests at baseline: 452.
- Per-helper manager verification: npm test, npm run build, test:shell, test:windows, test:environment, test:a11y, test:probe, routes E0/A/B/C/D, drag fps >= 55, git status clean afterwards, diff scan (placeholders/TODO/emoji/story terms). Max 2 continuations per helper. Push after pass; all GitHub Actions workflows green.
- Current helper: 13f
- Current step: ROUND 13 COMPLETE. 13a-13f passed, pushed and CI green. Next, if wanted: repeat the independent re-audit (needs a new selector in remaining-runtime.ts).
- Continuations used (current helper): 0 of 2

### Round 13 log
- Setup: protected screenshots restored (git checkout); audit/v2, session-12.md and SUMMARY.md Session 12 note committed (5914e6a); git status clean.
- 13a: helper commit e5e18dc (store unlock checkpoint, debug unlock via action, 7 new tests; 459 tests reported). Manager verification of e5e18dc: unit 459/459 (30 files, was 452), build, shell, windows (drag fps 8 windows 58.7), environment, a11y, probe, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; diff scan clean; test names neutral. Continuations used: 0. PASS.
- 13a CI: 2f4f8a5 pushed; Tests, UI routes and Windows builds all success.
- 13b: helper started (AW-014, AW-029). Continuations used: 0 of 2.
- 13b: helper commits e518b7f (AW-014), 842bf9a (AW-029), 7fc370a (report); 471 tests reported. Manager content review of the new restored-file module: consistent with public premise, no early disclosure found in spot checks; helper avoidance list recorded in SPOILERS_DEV_NOTES. Note: auditor script remaining-runtime.ts selects its sample by a missing content reference and needs a new selector before the next re-audit.
- 13b manager verification of 7fc370a: unit 471/471 (32 files), build, shell, windows (drag fps 59.7), environment, a11y, probe, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; diff scan clean. Continuations used: 0. PASS.
- 13b CI: bbfdf17 pushed; Tests, UI routes and Windows builds all success.
- 13c: helper started (AW-053). Continuations used: 0 of 2.
- 13c: helper commits 27533fc (Calendar week view), 70cda82 (Corkboard pan), 91e9175 (System Log data + filter), 4ac71d8 (Driftwood tabs), 4bf8f8a (report); 506 tests reported. Manager review: System Log keeps original lines verbatim, added lines are ordinary housekeeping, gated with the viewer. Manager verification of 4bf8f8a: unit 506/506 (36 files), build, shell, windows (drag fps 59.7), environment, a11y, probe, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; diff scan clean. Continuations used: 0. PASS.
- 13c CI: 6216396 pushed; Tests, UI routes and Windows builds all success.
- 13d: helper started (AW-052, AW-055). Continuations used: 0 of 2.
- 13d: helper commits 56186e9 (AW-055), 9761527 (AW-052), b2fb442 (report); 531 tests reported. Manager review: new clip transcripts ordinary; voice bubbles used for ordinary memos too, so evidence stays visually neutral; Reel gated by current visibility. Manager verification of b2fb442: unit 531/531 (38 files), build, audio, shell, windows (drag fps 59.7), environment, a11y, probe, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file; diff scan clean. Continuations used: 0. PASS.
- 13d CI: 00a94f2 pushed; Tests, UI routes and Windows builds all success.
- 13e: helper started (AW-025, AW-056).
- 13e: helper commits d2396a0 (AW-025), daedbeb (AW-056), report; 556 tests reported. Manager review found story-bearing wording in the report (survivor list, finale specifics) and in three test names. Manager scrubbed the report and amended the report commit (now 297afad); manager verification run stopped. Continuation 1 of 2 sent: neutral test names and console labels.
- Incident: stopping the background manager verification did not stop its child processes; the orphaned shell/windows check steps were killed by process tree so they would not overlap the helper's own runs. Rule: before stopping a verification run, kill its whole process tree.
- 13e continuation 1: 3658308 neutral test names and console label. Manager verification of 3658308: unit 556/556 (40 files), build, audio, shell, windows (drag fps 59.7), environment (incl. new open-window deletion check), a11y (incl. new Reduce Motion check), probe, routes E0/A/B/C/D pass with zero renderer errors; git status clean apart from this file. Continuations used: 1 of 2. PASS.
- 13e CI: 7e1d9d3 pushed; Tests, UI routes and Windows builds all success.
- 13f: helper started (AW-051, reader/menu accessibility, offline sampler + 480-sample run). Continuations used: 0 of 2.
- 13f: first helper ended by the usage limit, not a failure, leaving uncommitted keyboard work (no commits). Owner ruled this does not count against the continuation limit. Recovery helper started to review that work, build on it or reset only those files, and do the full task. Continuations used: 0 of 2.
- 13f: helper built on the leftover work; commits c6f0946 (AW-051), 43b0b8f (keyboard and sweep checks), c4584fc (offline sampler), 601964c (report); 624 tests reported. Manager review: threshold unchanged at 480, sampler failure paths and address classification read through, diff scan clean (no placeholders, TODOs or emoji; story-term scan's only hit is a public sender label in a test fixture; report, commit messages and test names clean). Removing the deduction page remount does not stop the shake replaying, since the shake state resets after 650 ms. Manager verification of 601964c on a package rebuilt from it: unit 624/624 (42 files), build, audio, shell, windows (drag fps 59.7), environment, a11y (16,146 pairs, 0 contrast failures, 23 reader and 7 menu states at corruption 0-5; lowest normal 4.73:1, lowest large 3.81:1), keyboard inside a11y (34 surfaces, 31 pinned with the card confirmed, 3 menu only, 43/43), probe, routes E0/A/B/C/D pass with zero renderer errors; full offline run 630 samples, 627 active (needed 480), 2,506 socket lines, 0 outbound; git status clean apart from this file. Not independently repeated: the helper's removal of focus props to show the check catches the original defect. Continuations used: 0 of 2. PASS.
- 13f CI: 700fda5 pushed; Tests, UI routes (incl. new Keyboard pinning job) and Windows builds all success.
- Round 13 complete. Summary appended to audit/session-reports/SUMMARY.md.

## Earlier rounds (Sessions 8-11)

- Scope: run Sessions 8, 9, 10, 11 from audit/FIX_PLAN.md in order. Session 12 is skipped (run separately in Codex).
- Current session: 11
- Current step: RUN COMPLETE. Sessions 8-11 passed. Session 12 (independent re-audit) is to be run separately in Codex.
- Last verified commit: f9582aa (Session 11 final)
- Continuations used this session: 0 of 2
- Protected files (never stage, commit, revert or overwrite):
  - audit/screenshots/SPOILERS/routes/hearth-scrubbed.png
  - audit/screenshots/SPOILERS/routes/pulse-grey.png
  - audit/screenshots/SPOILERS/routes/pulse-replaying.png
  - audit/screenshots/SPOILERS/routes/spectrogram-playtest.png
  - audit/screenshots/desktop-ch0-1280x720.png
  - audit/screenshots/desktop-ch0-2560x1440.png
- Next: Session 9 helper, then manager verification, push, CI check.
- Manager check runs must set AFTERWORD_ROUTE_SCREENSHOTS, AFTERWORD_DESKTOP_SCREENSHOTS and AFTERWORD_ENVIRONMENT_SCREENSHOTS to a scratchpad folder so route and window checks never write the protected files; pass the same rule to every helper.
- Per-session verification also includes: npm run test:environment (keeps Session 7's photo, calendar and health work protected), a scan of the session diff for placeholders, TODOs and emoji, and a manager read-through of changed code and content for quality.

## Log
- Setup: plan saved to audit/FIX_PLAN.md; state confirmed (master, HEAD e5b0ae0 = origin/master, reports for sessions 4-7 present, none report unfinished work).
- Session 8: helper commit 78497ab passed all automated checks; manager content review found story-adjacent lines in ordinary content; continuation 1 (1105ca3, 2daf242) rewrote them and added a reserved-vocabulary test. Final verification of 2daf242: unit 353/353, build, shell, windows, environment, routes E0/A/B/C/D pass; protected files unchanged; scan clean. PASS.
- Session 8 CI: a08a9c0 pushed; Tests and Windows builds workflows both success.
- Session 9: PC restarted mid-helper. No commits after a08a9c0; 33 tracked source/script/test files modified and 10 new files uncommitted. A restart-recovery helper started to check that work and finish or reset it. Owner ruled the reboot (Windows Update) does not count toward the continuation limit; up to 2 continuations remain if checks fail.
- Session 9: restart-recovery helper found the leftover work sound and finished it (767b2c0 boot, 7a79eb9 set pieces/VFX/frame budget, 54f6407 report). Manager verification of 54f6407: unit 386/386 (was 353), build, shell, windows (drag fps with 8 windows 58.1), environment, routes E0/A/B/C/D pass with no renderer errors; protected files unchanged and never staged; diff scan clean; read-through of clock-tick and window memoization changes found no stale-display risk. Continuations used: 0. PASS. Noted for later: drip cursor idle cost at corruption 4+.
- Owner: added the high-corruption animated-cursor idle cost to Session 11 step 5 in FIX_PLAN.md (measure idle CPU and frame time vs corruption 0, fix if noticeably worse, report numbers). Manager verification of Session 11 must check those numbers are reported.
- Incident: the manager's own Session 9 check runs overwrote the six protected files (screenshot env vars not set). All six were restored from the earlier backup copy; full SHA-256 hashes match the values recorded at session start.
- Owner: added Session 11 step 9 in FIX_PLAN.md (screenshot-capturing scripts default to a git-ignored scratch folder, tracked folders need explicit opt-in; audit/session-reports/SUMMARY.md recommends restore vs commit for the six protected screenshots, paths only, owner decides). Until Session 11 lands, the protected-file rule and the env-var rule above still apply. Manager verification of Session 11 must confirm a default check run leaves git status clean and audit/session-reports/SUMMARY.md lists paths only.
- Owner: one summary file only, audit/session-reports/SUMMARY.md. Session 11 step 9 now points there; no root SUMMARY.md may be created.
- Session 9 CI: 23c9b11 pushed; Tests and Windows builds workflows both success.
- Session 10: helper started.
- Session 10: helper commits 5635238, b468694, fae4c0a, fec1bed. Manager verification of fec1bed (screenshots redirected to scratchpad): unit 418/418 (was 386), build, test:audio (new offline audio checks), shell, windows (drag fps with 8 windows 56.8), environment, routes E0/A/B/C/D pass with no renderer errors; protected files unchanged and never staged; diff scan clean; Sound Test labels neutral; session report free of story terms. Continuations used: 0. PASS. Owner action: listen through the Sound Test (subjective audio quality, E11).
- Session 11 helper must also run npm run test:audio as part of its checks.
- Session 10 CI: 82bf1c2 pushed; Tests and Windows builds workflows both success.
- Session 11: helper started. Continuations used: 0 of 2.
- Session 11: helper commits b1dcc1c..f9582aa (12 commits, pushed; CI Tests, Windows builds and new UI routes workflow all success on f9582aa). Manager verification of f9582aa with DEFAULT screenshot settings (no env vars): unit 452/452 (was 418), build, audio, shell, windows (drag fps 56.7), environment, a11y, probe, routes E0/A/B/C/D pass with no renderer errors; afterwards git status shows only the six protected files and all six hashes unchanged (step 9 proven). Owner additions confirmed: cursor idle numbers reported before/after (frame p95 at corruption 4 from 115.8 ms to 17.1 ms); audit/session-reports/SUMMARY.md lists paths only and recommends restore; no root SUMMARY.md. Diff scan clean; CHANGELOG and reports free of story terms. Continuations used: 0. PASS.
- Open owner items: restore-vs-commit decision for the six screenshots (SUMMARY.md recommends restore); Sound Test listening (E11); optional standard-account installer test; optional code signing.
