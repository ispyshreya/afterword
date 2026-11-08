# Session 13e report (fix round 13, helper e)

Scope: v2 roadmap item 3 only: AW-025 (deletion across open app views;
matrix rows D16 and the confidential deletion-scope row) and AW-056 (Reduce
Motion variants; matrix rows D19 and J1).

What changed (by component and mechanic):
- Wipe deletion model (AW-025): one per-item rule decides when the remote
  wipe removes an item, and every data-backed surface now applies it, so an
  item leaves every open window at the same second it leaves the file
  explorer. The existing exemptions are unchanged and now live in one
  shared list (details in audit/SPOILERS_DEV_NOTES.md).
- A written per-app deletion policy (`WIPE_POLICY` in
  src/content/visibility.ts) covers every browsable app plus the research
  board, the video player and file viewer windows. Removed in batches: My
  Files, Recycle Bin (its deleted-batch entries too), Notes, Snapshots,
  Waveline, Reel, Postbox, Relay, Driftwood (pages and
  history; uncached visits go with their own batch), Calendar (both
  layers), Corkboard (cards and photo), Hearth Home (log and saved frames),
  Pulse (each day's record), MedDrop (order card) and Tally (the sheet).
  Kept, because they are not device data: Notebook pinned cards (pins stay
  readable), Chat (the console channel) and Processes / System Log (the
  live process table).
- Open views: Waveline's list now comes from the shared model (at one
  minute left it shows the 2 rows the model expects, not 22); a recording
  window whose file is removed says so and stops playing instead of
  jumping to another file. File viewer windows close over a removed file.
  Pulse, MedDrop and Tally show a styled "no longer here" state when their
  record goes; Hearth Home notes an empty log; the board drops cards and
  returns from a removed card's reader. Route behaviour is unchanged.
- Reduce Motion (AW-056): glitch bursts now have a real variant. The glitch
  layer reads Reduce Motion and Reduce Flashing: Reduce Motion (alone or
  with Reduce Flashing) shows a still colour tint for 80 ms with no strips,
  offsets or colour split (a softer tint when Reduce Flashing is also on);
  Reduce Flashing alone keeps its gentle colour shift, unchanged. The
  sound still plays.
- Other moving effects: windows fade in and out in 80 ms where they stand
  (no spring, arc, scale; the close puff and settle bounce were already
  skipped); the Start menu and its entries fade in together in 80 ms;
  vanishing files during the wipe fade in 80 ms without jitter or shrink;
  set-piece jitter becomes a still tint; wallpaper changes take 80 ms;
  the busy cursor holds its first frame. The stylesheet's Reduce Motion rule now also covers
  ::after, removes delays and plays repeating animations as one instant
  cycle (before, endless animations cycled every frame, which could strobe).
- Effect catalogue: every entry (20 existing plus 5 new: windows, Start
  menu, restore flight, cursors, notifications) records what is left of
  its movement under Reduce Motion (0 px travel, 0-80 ms); the glitch entry
  no longer says "unchanged".
- Tests: tests/wipe-views.test.ts (13) checks the policy table covers every
  app, rendered list counts during the wipe match the model at every batch
  edge (recordings, photos, notes, board, recycle bin, health, orders,
  sheet, smart-home log, browser history), that an item leaves every app
  together with the explorer, that the exempt items survive to the end,
  and two already-open views (a recording window and a file viewer).
  tests/reduce-motion.test.ts (12) holds every catalogue entry to the rule
  and checks the glitch variants for all setting combinations, the still
  tint's styles, the stylesheet rule, windows, menu, cursor and wallpaper.
- Runtime: test:environment now loads a run with the wipe under way, keeps
  the recordings and photo windows open across two batch edges and checks
  44 live samples against the model (recordings 6 -> 2). test:a11y now
  runs Reduce Motion alone, both settings, and Reduce Flashing alone in the
  built app: the burst variant and its duration, and that every running
  animation while a window and the Start menu open is 80 ms or shorter and
  finite.
- Story-specific notes for the wipe policy are in audit/SPOILERS_DEV_NOTES.md
  (Session 13e).

Commits: d2396a0 (AW-025), daedbeb (AW-056), then this report.

1. Roadmap/bug IDs completed
   - v2 roadmap item 3: AW-025 (D16, deletion-scope row) and AW-056 (D19, J1)

2. Tests: counts before and after, all passing yes/no
   - npm test before: 531 tests in 38 files, all passing
   - npm test after: 556 tests in 40 files, all passing (yes)
   - npm run build: passing
   - npm run test:shell, test:windows (drag 59.7 fps with eight windows),
     test:environment, test:a11y (including the new Reduce Motion checks):
     all pass
   - npm run test:ui with AFTERWORD_ENDING=E0, A, B, C, D: all five endings
     and epilogues verified, zero renderer errors
   - Tracked screenshots under audit/screenshots/ untouched

3. Anything not finished, by ID
   - None.

4. Anything Shreya needs to do (decisions, installs), in plain words
   - Nothing. If you play with Reduce Motion on, the glitch effects in the
     game are now a brief colour tint instead of moving strips.
