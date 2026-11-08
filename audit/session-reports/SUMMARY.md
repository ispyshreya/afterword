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
