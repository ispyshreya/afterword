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
