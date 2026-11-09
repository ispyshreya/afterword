# AFTERWORD — Independent re-audit v3

November 8, 2026 (America/New_York). Independent auditor: Codex. Commit `3b951c68ecbcbe2728cfad6a235c4e7d647808e6`. Game code unchanged.

Sections 1-15 are spoiler-free. Stop at Section 16 if playing blind. Companion documents mirror audit/v2/.

## 1. Scope and independence

Re-audited BUILD_SPEC, all AW-001 through AW-056, all 30 original roadmap items and all 183 requirements rows. Round 13a-13f reports were treated as claims. Evidence consists of current-source inspection, fresh test and runtime runs, independent probes, actual release-byte/hash comparisons and fresh visual inspection. No result below is credited solely from a helper's report. Game code, canon, project tests, existing audit scripts and original screenshots were unchanged.

## 2. Readiness and interpretation

**READY TO PLAY** for a local blind playthrough using the verified installer. Overall implementation score **8/10**, up from v2's 7/10.

All nine unresolved v2 gameplay/code findings are closed. No new progression blocker, early story disclosure or save-loss path was reproduced. A new **P3 release-publication issue, AW-057**, remains: the checksum manifest is stale. The installed game itself matches the freshly built production files and completes its route. Regenerate the checksum manifest before distributing or validating downloads against it.

This classification assesses local-play readiness. Human listening, blind pacing, clean second-machine and standard-account checks are listed as human validation, not failures of the build. Independent long-soak and stronger network verification remain technical follow-up, with no pass claimed.

## 3. Fresh verification

- **624/624 unit tests**, 42 files; before and after count unchanged. Production build passes.
- **E0/A/B/C/D:** all five normal-UI routes reach and verify their epilogues; zero renderer errors. Checkpoint return passes.
- Runtime probe, shell, IPC, environment, real offline audio render, window and development-launch checks pass.
- Expanded accessibility, reduced-motion variants and **43 real-key checks** pass. Keyboard coverage: **34 surfaces, 31 confirmed pins, 3 menu-only**.
- Installer install returns 0; installed route C passes; portable launch passes, version 1.0.0 and debug hidden. All launches use temporary profiles. Temporary installation is removed after verification.
- Exact audited-SHA CI: Tests, Windows builds, UI routes green; all seven route/probe/keyboard jobs successful.
- Passing gameplay/build checks do not conceal the separate release-manifest failure: **0/2 published checksums match current EXEs**.

Exact metrics, package hashes, scope and exits are in `test-results/verification.json`.

## 4. Every prior bug

**56 prior IDs fixed, none partially fixed or wholly unfixed.** This includes the original three partials AW-014/025/029 and the six v2 additions AW-051 through AW-056. The companion bug register gives each ID its own disposition and current evidence.

## 5. Round 13 direct checks

The independent manifest walk resolves **312/312** restored files to typed authored bodies. A formerly unavailable text file opens its actual reader. The canonical research filename is present. A live one-minute-remaining audio list shows **2 actual / 2 expected** rows, rather than 22. Environment checks confirm **44 live samples** across deletion batch edges. A direct tool-unlock IPC spy records **one immediate save**, without altering project code.

Calendar week navigation, board pan, System Log filtering, browser tab histories and media transports run successfully. An independent cached clip opens in Reel and its comparison frame was inspected. Corpus-wide voice checks cover **1,133 speaker boundaries** and **24,256 silent stage-direction character positions**, with zero mismatches. The real audio graph passes its objective level/mix checks.

## 6. Reveal and presentation audit

Wrote **16 data/render inventories**: eight true seeded chapter starts and eight exploration variants with obtainable flags. They include available content readers and metadata, actual filesystem files, restored-file bodies, people/board/chat surfaces, visible video profiles, current choices, browser history and System Log. Fresh live traversal captures **263 initial/tab surfaces**, including accessible labels, placeholders, options and titles. Settings' document-dependent render is covered by live capture rather than Node SSR.

Critical future-identity and mounted-filename checks find **zero early matches**. Evidence readers render identically when their evidence flag is removed; the project's expanded markup suite also verifies ordinary/evidence voice bubbles. No evidence-only inline pin control or clip styling was found. Three ordinary cached pages also have playable clips, so clip presence does not uniquely mark evidence.

This is broad source/data traversal plus real UI checks, not a proof over every arbitrary sequence of choices, timers, hover and input. Raw captures remain private; no plot prose or solution is reproduced here.

## 7. Content

The corpus contains **1,700 authored records**, including the 296 newly readable production files. All 312 deleted-manifest records now have references and bodies; the first 16 retain their prior content and schedule. Fresh repetition, preservation, canon and filesystem tests pass. Ordinary photo, calendar and health checks also pass. The exact semantic 70/30 split is treated as an acceptable density deviation; first-play length and emotional response require a human.

## 8. Packaging and new finding AW-057

Current installer: **79,141,089 bytes**; portable: **78,933,424 bytes**. They install/launch successfully. An independent archive walk compares every production file against a fresh build: **38 compared, 0 mismatches, 0 missing locally, 0 missing from the archive**.

Both SHA256SUMS lines still contain old hashes. They reject these otherwise verified artifacts. **AW-057 is P3 and nonblocking for local play**, but must be corrected before release publication. Re-run **Session 11 step 3 / 4.3 checksum portion only**; no game-code repair or wholesale session rerun is needed.

## 9. Offline, saves and security

Fresh isolated 10-minute installed-build run: **625 active samples** (minimum 480), **2498 socket rows**, **0 outbound**. Raw samples and addresses were independently parsed with Python ipaddress; first sample has no game process, unique slots and all five stages. Mean interval **1000.0 ms**, maximum **1026.3 ms**. This is 1 Hz socket sampling, not packet capture or a disconnected-machine test; UDP peers are outside its visibility.

The first v3 run overlapped briefly with the prior installed-route process exiting, and its already-running guard correctly rejected it. That run is retained but excluded from the passing result; the isolated rerun is authoritative. The package-mtime guard was overridden only after independently proving complete byte identity to the fresh build. No older code was substituted.

IPC, atomic saves/retry, corrupt-save fallback, navigation/drop guards, gallery isolation and Chapter Select isolation pass. Electron main/preload, canonical values, deduction answers, password and ending logic are unchanged from the previously audited code. The owner's real save profile was never loaded or inspected.

## 10. Accessibility and performance

Expanded sweep: **16,146 text/background pairs**, zero failures; **23 reader states**, **7 menu states**, zero missing states, clipping or text-size issues. Normal minimum **4.73:1**, large minimum **3.81:1**. Real keyboard pinning verifies the resulting Notebook card and focus return, rather than only programmatic focus. Reduced-motion checks exercise settings combinations and finite animations at <=80 ms. Physical keyboard/screen-reader experience remains human validation.

Fresh built-source median cold start **517 ms**. Nine-window CPU at corruption 0/4/5 is **2.37% / 2.36% / 2.68%** of one core, each with **16.8 ms p95** frame interval and zero long tasks. Window check: **59.0 mean fps**. Independent eight-window drag: **59.52 fps from p95 frame interval** (303 intervals). These measurements pass the 55-fps target. No independent two-hour memory-soak result is claimed.

## 11. Requirements coverage

All **160 public rows + 23 confidential-index rows** reassessed. Human validation is excluded from machine-coverage scoring and build-failure counts. Machine A-L unweighted mean **98.81%**, row-weighted **99.36%**. The unchanged v2-style formula gives **97.03%** versus v2 **89.32%**. The machine denominator excludes A22's second-machine remainder, E11 and H10. These percentages describe verified specification coverage, not enjoyment or completion of all release QA.

| Group | Machine coverage |
|---|---|
| A Build/platform | 100.00% |
| B Structure/data | 85.71% |
| C Art direction | 100.00% |
| D Animation/VFX | 100.00% |
| E Audio | 100.00% |
| F Core systems | 100.00% |
| G Applications | 100.00% |
| H Progression/endings | 100.00% |
| I Content | 100.00% |
| J Accessibility | 100.00% |
| K Performance | 100.00% |
| L Tests | 100.00% |

The remaining partial matrix rows are **B1/B2**, residual source-centralization maintenance. Supplemental AW-057 and the unperformed long soak are visible outside the original matrix denominator.

## 12. Scorecard

Scores assess the implementation and inspected visuals/writing. Listening quality, blind enjoyment and pacing are ungraded human validation.

| Category | Score / 10 | Basis |
|---|---|---|
| Concept execution | 8 | All five normal-UI routes complete. |
| Visual design | 8 | Cohesive chrome; content and comparison images inspected. |
| UI polish | 8 | New navigation and keyboard focus behavior work. |
| Desktop simulation | 8 | Real geometry, restoration, file bodies and app navigation. |
| Gameplay mechanics | 8 | Pinning, deductions and replay safety pass. |
| Investigation depth | 8 | Clue-neutral presentation and richer ordinary material; difficulty is human validation. |
| Puzzle design | 8 | Real spectral and cross-app progression; no new softlock found. |
| Mystery delivery | 8 | No premature disclosure in audited starting states; human response ungraded. |
| Writing quality | 8 | Authored restored material and ordinary correspondence inspected. |
| Atmospheric horror | 8 | Deletion and accessibility variants now work; emotional effect is human validation. |
| Audio implementation | 8 | Synthesis, speaker dispatch and mixing pass objective checks; listening ungraded. |
| Technical architecture | 8 | Declarative rules/shared views; B1/B2 maintenance remains. |
| Performance | 8 | Startup/idle/drag targets pass; no new two-hour soak result. |
| Stability | 8 | Routes, installed run, probe, shell and IPC pass. |
| Content completeness | 8 | Every restored manifest entry has typed real contents. |
| Accessibility | 8 | Expanded contrast/text-size/keyboard/motion checks pass; screen-reader review remains human validation. |
| Replayability | 8 | Five routes, safe chapter seeds and gallery replay pass. |
| Overall player experience | 8 | Implementation-based provisional assessment; blind enjoyment/pacing ungraded. |

## 13. Exact remaining work

- **AW-057 / Session 11 step 3 / 4.3:** regenerate and verify the release checksum manifest before publication.
- **4.5 technical QA:** independently run the two-hour memory soak for release assurance. This audit does not infer a leak from an unperformed check.
- **4.4 stronger verification:** packet capture/disconnected testing remains unperformed.
- **B1/B2 optional maintenance:** move the remaining case/sheet display facts into content when maintaining those components.

## 14. Human validation

- **H10 / 4.7:** blind playthrough; chapter timing, stuck points and difficulty.
- **E11:** listen through Sound Test and gameplay on headphones and speakers.
- **A22 / 4.3:** clean second machine, Windows 10 and separate standard account.
- Optional screen-reader/physical-keyboard review.

None is recorded as a reproduced build failure or used to deny local-play readiness.

## 15. Preservation and limitations

No game code, existing test, package binary, checksum manifest or tracked screenshot changed. The six protected screenshots match their starting hashes. Ordinary audit output uses `.scratch/session-v3/`; existing scripts also retain neutral summaries at their ignored `.scratch/` defaults. All spoiler-bearing text and images use `audit/screenshots/SPOILERS/session-v3/`, locally ignored by git. Temporary profiles isolate every run. Install and uninstall both returned 0; the temporary installed executable is removed. No network setting was changed. Human validation and the technical checks above remain explicit limits.

## 16. CONFIDENTIAL — evidence index

Stop here if playing blind. Exact player text is in `audit/screenshots/SPOILERS/session-v3/content/`; live UI dumps in `runtime/`; targeted readers/deletion in `remaining/`; clip frames/voice details in `media/`; route/probe/accessibility captures alongside. Do not paste those files into chat or public documentation. This report includes no story appendix prose.
