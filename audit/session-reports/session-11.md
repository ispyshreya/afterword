# Session 11: release QA

## 1. Roadmap/bug IDs completed

- **4.1 CI**: new workflow `.github/workflows/ui-routes.yml` builds the game
  on `windows-latest` on every push and plays all five route scripts (one
  job each) plus the audit probe (`npm run test:probe`). The probe was
  updated for the current interface and now asserts the defects it first
  found stay fixed; it prints PASS/FAIL by name only and keeps what it reads
  out of the console. CI found one real bug on its first run (see 4.3 save
  fix below); all workflows are green since.
- **4.2 canon regression**: `tests/canon-regression.test.ts` scans every
  string exported by every content module plus every line of the other
  source files (over 9,000 entries) for conflicts with `canon.ts`: times on
  the key night, event dates in prose, episode titles and dates, name pairs
  and near-miss spellings, and the fixed identifiers. Proven three ways: a
  mutation test shifts every canonical night time in real content and
  requires a conflict for each; data-derived fixtures for dates, names,
  episodes and identifiers; and a live demonstration (a wrong time was put
  into a real content file, the test failed with two conflicts, and the file
  was restored byte-identical). `canon.ts` is only read. The story-specific
  keyword tables live in `src/content/canonChecks.ts`, not in `tests/`.
- **4.3 packaging**: version 1.0.0 in `package.json`, the About & credits
  page, the portal footer (now read from the app, no longer hard-coded) and
  the installer names. Rebuilt with `npm run dist:win`. Installed silently
  per-user (no elevation), checked, played via the route script, uninstalled;
  portable exe launched. Details in the numbers section.
- **Save robustness (found by CI)**: the atomic save's rename now retries
  EPERM/EACCES/EBUSY for up to about 2.5 s (`electron/atomicRename.ts`),
  so a file briefly held by antivirus no longer drops an autosave.
- **4.4 offline**: `npm run test:offline` drives a packaged build through
  chapters 0, 2, 4, 5 and 7 for ten minutes, sampling every second every TCP
  connection and UDP endpoint owned by any Afterword process. Log:
  `audit/test-results/offline.log`.
- **4.5 performance**: `npm run measure:perf` (cold start, idle CPU and
  frame times per corruption level, 2-hour memory). The animated cursor at
  corruption 4+ was fixed (it restyled every open window four times a
  second); it now animates only the element under the pointer.
- **4.6 accessibility**: `npm run test:a11y` checks WCAG 2.1 contrast of
  every visible text element at corruption 0-5 in all 23 apps and tools,
  keyboard reachability, names and visible focus of every control, and
  clipping at 115% and 130% text. All failures found were fixed.
- **Step 7**: About & credits page on the contractor portal; local-only error
  log in `userData/logs` (rotated at 256 KB, 3 files, home folder scrubbed,
  page entries validated and rate-limited) with a Copy log button in
  Settings. No network code.
- **Step 8**: `CHANGELOG.md` for 1.0.0, spoiler-free.
- **Step 9**: every capturing script (route scripts, probe, shell, windows,
  environment, layout, portable, smoke, set-piece recorder, portrait sheets)
  writes to the git-ignored `.scratch/` by default; tracked folders need
  `AFTERWORD_CAPTURE_TRACKED=1` or `--capture-tracked`. The old per-script
  variables still work. `tests/capture-dirs.test.ts` proves the defaults
  are ignored by git and that no capturing script hard-codes a tracked
  folder. `scripts/smoke.cjs` became `scripts/smoke.ts` to share the helper.
  The restore-or-commit recommendation for the six protected screenshots is
  in `audit/session-reports/SUMMARY.md` (paths only).

### Measured numbers

**Performance (roadmap 4.5)**

| Measure | Result |
|---|---|
| Cold start to the portal, packaged build | 1,816 ms on the very first launch; 592 and 644 ms after (median 644 ms) |
| Cold start to the portal, built sources | median 1,123 to 1,155 ms over four runs of three |
| Drag frame rate, 8 windows (`npm run test:windows`) | 58.7 fps on an idle machine (55.8 fps while a 2-hour run shared the CPU); target 55 |
| Memory, 2-hour scripted session, packaged build | 330 loops of opening 8 apps, dragging, scrolling and closing. Working set of all app processes 1,357 MB (minutes 5-15) to 1,363 MB (last 10 minutes): **+0.4%**. Live JS heap after forced GC 10.0 MB to 11.0 MB: **+9.4%**, levelling off (10.9 MB at 90 minutes). Target under 20%: met |

The first 2-hour run read `performance.memory`, which Chromium buckets and
refreshes only every few minutes (a flat value, then a jump), so its heap
figure was unusable (its working set fell 5.9%). The script now reads the
live heap over the DevTools protocol after a forced GC; the numbers above
are from that rerun.

**Idle CPU and frame time, 9 windows open, pointer resting on the desktop
(20 s windows; CPU is the sum over all app processes, % of one core)**

| Build | Corruption | CPU | Frame p95 | Frame max | Long tasks |
|---|---|---|---|---|---|
| Before fix | 0 | 4.85% | 17.1 ms | 83 ms | 0 |
| Before fix | 4 | 5.77% | 115.8 ms | 134 ms | 77 (8.5 s total) |
| Before fix | 5 | 5.80% | 100.0 ms | 133 ms | 77 (8.3 s total) |
| After fix | 0 | 4.81% | 17.1 ms | 100 ms | 0 |
| After fix | 4 (drip animating) | 5.20% | 17.1 ms | 100 ms | 0 |
| After fix | 5 (drip animating) | 4.76% | 17.0 ms | 83 ms | 0 |
| After fix, packaged | 0 | 2.05% | 16.8 ms | 33 ms | 0 |
| After fix, packaged | 4 (drip animating) | 2.43% | 16.8 ms | 33 ms | 0 |

**Offline (roadmap 4.4)**, installed 1.0.0 build, 10 minutes over chapters
0, 2, 4, 5 and 7: 503 one-second samples with the game running; 1,891
socket lines, every one loopback (the test driver's local debugging port:
one listener and one connection); **0 connections or endpoints to anything
but this computer**; no UDP endpoints. An earlier run on the pre-fix build
gave 516 samples and the same zero.

**Accessibility (roadmap 4.6)**, final run, corruption 0-5, 23 apps and
tools: 853 text/background pairs per level, 0 below AA; lowest ratio 4.68:1
for normal text and 3.81:1 for large text at every level; 1,012 controls,
0 keyboard issues; 0 clipped text at 115% or 130%. Fixes made:

| Pair | Before | After |
|---|---|---|
| Secondary text token on the lilac selection (sidebars, folder tree) | 3.91:1 | 4.92:1 |
| Portal heading mark (large text) | 2.5:1 | 3.81:1 |
| Tally sheet last column on its header | 3.0:1 | 5.13:1 |
| Tally sheet last column on cream | 3.97:1 | 6.78:1 |
| Title bar text on the high-corruption gradient end (levels 4-5) | 4.49:1 | 4.73:1 |

Also: the folder tree dropped unfocusable tree roles for disclosure
buttons (aria-expanded, aria-current); long file names in icon view clamp
to two lines with an ellipsis and a full-name tooltip instead of being cut
off at 115% and 130%.

**Packaging (roadmap 4.3)**

- `release/Afterword Setup 1.0.0.exe` (79,113,960 bytes)
  SHA-256 `408f0903e937c959a90f0fb437ad9b539186f8f98bb751d3b00b14d4754aeaef`
- `release/Afterword-1.0.0-portable.exe` (78,906,440 bytes)
  SHA-256 `c70fe6fbb586abd58cd3bc957e3d3092b02eea52f84188223389054536778d01`
- `release/SHA256SUMS.txt` regenerated and verified.
- Silent per-user install in 6.3 s without elevation. Uninstall entry
  "Afterword 1.0.0", version 1.0.0, publisher Afterword, display icon and
  quiet uninstall string present. Exe file version 1.0.0. Desktop and
  Start-menu shortcuts point at the installed exe. The exe icon matches
  `build/icon.ico`.
- The route script played the installed build (Ending C route) to its
  verified ending in 90 seconds with no renderer errors, inside the
  5-minute budget.
- Silent uninstall removed the files, the uninstall entry and both
  shortcuts, and kept the player's save folder. An empty install folder was
  left behind (minor; removed by hand after the test).
- Portable exe launched and reported version 1.0.0 with debug hidden.
  Packaged layout check (both display sizes, 8 windows, 130% text) passed.
- The owner's own save file was untouched by all of this (hash unchanged);
  every packaged run used a temporary profile.

**Non-admin launch**: this machine has no second standard account with
credentials. The account is in the Administrators group, but every launch
here ran with a UAC-filtered, non-elevated token (verified: elevated
token = False). The install, play, uninstall and portable launch all
worked that way. Not verified: a launch from a separate standard-user
account, a clean Windows 10 machine, and SmartScreen (the build is not
code-signed).

## 2. Tests

- Unit tests: **418 before, 452 after** (24 files before, 29 after), all
  passing. New: `capture-dirs`, `canon-regression`, `crash-log`,
  `contrast`, `atomic-rename`; `vfx` gained the cursor checks.
- `npm run build`: passing.
- `npm run test:audio`: all checks pass.
- `npm run test:shell`: all checks pass (now also the error log, Copy log
  and both version displays).
- `npm run test:windows`: all checks pass; drag 58.7 fps with 8 windows.
- `npm run test:environment`: all checks pass, no renderer errors.
- `npm run test:ui` with E0, A, B, C and D: all five reached and verified
  their ending and epilogue, no renderer errors.
- `npm run test:a11y`, `npm run test:probe`, `npm run test:offline`: pass.
- CI: Tests, Windows builds and UI routes (5 routes + probe on Windows) all
  green on the last pushed code commit.
- All final check runs used the default output folders; `git status`
  afterwards shows only the six protected screenshots, whose SHA-256
  hashes are unchanged from the start of the session.
- All passing: **yes**.

## 3. Anything not finished, by ID

- 4.3: standard-user account, clean Windows 10 and SmartScreen not
  verifiable on this machine (see above). Minor: silent uninstall leaves an
  empty install folder.
- 4.7 (human playthrough) is outside this session.

## 4. Anything Shreya needs to do

- Decide on the six screenshots: see `audit/session-reports/SUMMARY.md`
  (recommendation: restore them to their committed versions).
- Optional, before a public release: try the installer once from a
  standard (non-admin) Windows account, and consider a code-signing
  certificate so Windows does not show its "protected your PC" warning.
