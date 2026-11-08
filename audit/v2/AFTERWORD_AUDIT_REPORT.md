# AFTERWORD — Independent re-audit (Session 12)

Audit date: November 7, 2026 (America/New_York). Commit: `0459d9554ec5d49bd1baa95e0109ebd3de03cdb6`. Independent auditor: Codex. Game code unchanged.

Sections 1-15 are spoiler-free. Section 16 is a confidential evidence index. Do not open the private captures if playing blind.

## 1. Scope and independence

Re-audit of BUILD_SPEC.md and every original AW defect, roadmap item and requirements-matrix row. Sessions 1-11 reports were treated as claims. Findings below use inspected current source, fresh test runs, runtime reproductions or freshly inspected images. No game code, canon, existing test, existing capture script or protected screenshot was changed. Generated builds, temporary profiles and new audit artifacts were used.

## 2. Readiness

**PLAYABLE WITH ISSUES. Overall implementation score: 7/10.**

The game is substantially improved and all five mouse-driven routes complete. The original early disclosure and progress-loss defects were not reproduced. This is not a READY TO PLAY sign-off against the commercial/specification bar: keyboard investigation, restored-file contents, media routing, deletion behavior and Reduce Motion still have confirmed gaps.

## 3. Verification results

- Unit suite: **452 before / 452 after**, 29 files, all passing. No game or project test changed.
- Fresh `npm run build`: passing.
- Routes E0/A/B/C/D: all reached and verified their epilogues; zero reported renderer errors. E0 checkpoint return also passed.
- Original runtime probe: all checks pass; fresh idle sample about 1.2% of one core.
- Installed release: silent per-user installation returned 0; installed executable completed route C with no renderer errors. Portable EXE also extracted/launched, version 1.0.0, debug hidden. The temporary installation was then uninstalled successfully (exit 0); its executable was removed. Every game run used a temporary profile.
- Additional existing checks: shell, IPC, audio, environment, accessibility and window checks run during this audit. **Overall validation is not all passing:** the offline sampler failed its coverage threshold (473 active samples versus 480 required), despite zero outbound sockets observed. Exact measured results and exits are indexed in `test-results/verification.json`.
- GitHub Actions: Tests, UI routes and Windows builds all independently confirmed successful at the exact audited commit. The connected GitHub workflow tool filters to pull-request events, so push-run status was verified using the read-only GitHub Actions API through `gh api`.

## 4. Findings

**47/50 original AW defects fixed; AW-014, AW-025 and AW-029 partially fixed.** Additional findings: AW-051 keyboard pinning; AW-052 media routing/playback; AW-053 app navigation controls; AW-054 tool-unlock autosave; AW-055 recording speaker dispatch; AW-056 Reduce Motion.

See the bug register for source locations, reproductions and scope. Passing automated checks are not evidence that unvisited interactions work.

## 5. Player-visible-string and reveal review

Independent `content-crawl.ts` wrote **16 chapter-state inventories** (eight seeded starts plus eight exploration variants). These include real app-visible content, filesystem and restored-file text, metadata as rendered with current permissions, people lines, board cards, chat and initial app markup. `runtime-crawl.ts` captured **263 live initial/tab surfaces** over all eight chapter starts, including titles, accessible names, placeholders and option labels. Settings cannot be rendered in the Node-only crawl because it accesses the document; its real UI is included in the runtime crawl.

Critical future-identity and mounted-filename negative checks found zero early occurrences in the starting-state dumps. Every collected evidence reader produced identical markup when its evidence flag was removed; the project also tests message/chat layout parity. The original People, report-list, draft, attachment and chat-history leaks are closed in this scope. Fresh screenshots show no inline evidence-only pin controls.

This inventory combines data traversal with live UI sampling. It is **not a proof of every possible interactive history**: arbitrary chat-choice combinations, password failures, all hover/tooltips, every selected reader at every text size, all ending variants and every intermediate timer state are not exhaustively enumerated. No broader exhaustive-string claim is made. Private dumps must remain private.

## 6. Desktop and application depth

Geometry, edge resizing, focus, minimize/restore, maximize/restore, eviction, desktop layout and the canonical nested explorer now have real implementations and regression coverage. Restore changes the actual filesystem. However, only 16/312 batch manifest entries have authored content; the other 296 open fallback cards. The canonical research-file node and several specified app controls are still absent. The browser's cached video is text-supported rather than playable. These are concrete implementation gaps, not subjective pacing observations.

## 7. Content review

The content corpus contains **1,404 authored records** plus the **312-file** deleted manifest. Repetition tests verify 140 camera-roll records, at least 95% unique captions, distinct pixel compositions, at least ten scene templates, authored message/email timings and preservation of protected data. The environment run independently exercises photo albums/EXIF, folder navigation, calendar scheduling and distinct daily health plots. Current content counts are in the captured inventories. Independent counts: Postbox 326 total / 317 ordinary; Relay 637 / 633 ordinary; Snapshots 143 / 140 ordinary; Notes 41 / 40 ordinary; cached pages 33 / 28 ordinary; Calendar 135 total (120 personal, 14 ordinary shared, one evidence record). Counts use the evidence marker, not a semantic claim about prose. The exact 70/30 semantic split and 4-5-hour blind playtime are unverified.

## 8. Audio

The real offline audio graph passes the mix, clipping, voice/music-level and crossfade checks. Seven arranged procedural tracks, ambience layers and SFX recipes exist and are covered by the fresh suite. Waveline still uses a fixed recording profile voice instead of selecting speakers from each transcript line. **No subjective listening score is assigned.**

## 9. Packaging, offline and security

Existing release artifacts were tested, not rebuilt by the auditor. SHA-256 values match release/SHA256SUMS.txt; sizes are below 150 MB. All 38 compared production renderer/preload/main files in the installed archive match a fresh production build byte-for-byte. The installer-created executable and portable launcher both run. Context isolation, sandboxing, minimal IPC, save-key validation, atomic rename/retry and app-only navigation remain in place. Packaged network sampling is a socket inventory, not packet capture; the 10-minute run recorded 473 active samples and 2,466 loopback socket lines, with zero outbound endpoints. It failed the script's minimum of 480 active samples. This is insufficient cadence coverage, not an observed outbound connection. The sampler sleeps a full second after each query, so query time adds to the sampling period. Windows 10, a clean second machine and a separate standard-user account remain unverified.

## 10. Performance and accessibility

Packaged median cold start is **515 ms** from 661/515/453 ms runs. With nine windows, fresh corruption-0 CPU is **1.94%** of one core; p95 frame interval **16.8 ms**. At corruption 4, CPU **2.41%**, p95 **16.8 ms**, no long tasks. Further measurements are in verification.json. At corruption 5, CPU is **2.18%**, p95 frame interval **16.8 ms**, with no long tasks. The window check reports **59.7 mean fps**; the independent eight-window drag sample records **59.52 fps from the p95 frame interval** (303 frame intervals, 16.8 ms p95). The prior 120-minute memory result is **not credited as an independent measurement**.

The existing a11y script checks 23 initial app/tool surfaces, 5,118 text/background samples, 1,012 controls and 115/130% text sizes: zero reported failures. Minimum normal-text contrast is 4.68:1 and large-text 3.81:1. Independent review nevertheless finds non-focusable pinnable messages. The script focuses enumerated controls programmatically; it does not play an investigation keyboard-only or cover all selected readers/context menus. Its zero-failure result must not be described as a complete accessibility pass.

## 11. Requirement coverage

All **160 A-L rows**, plus **23 confidential-index rows**, were reassessed. A-L unweighted mean: **89.32%**, versus about 65% originally. Row-weighted A-L: **90.31%**. Group M: **95.65%**. Coverage includes source verification and does not mean every interaction was exercised.

| Group | Coverage |
|---|---|
| A Build/platform | 97.73% |
| B Structure/data | 78.57% |
| C Art direction | 97.73% |
| D Animation/VFX | 94.74% |
| E Audio | 86.36% |
| F Core systems | 90.48% |
| G Applications | 77.50% |
| H Progression/endings | 90.00% |
| I Content | 90.00% |
| J Accessibility | 75.00% |
| K Performance | 100.00% |
| L Tests | 93.75% |

## 12. Scorecard

Scores evaluate the implementation and inspected writing/visuals. They are provisional where human experience matters and are not inferred from the number of passing tests.

| Category | Score / 10 | Basis |
|---|---|---|
| Concept execution | 8 | Complete normal-UI routes; residual app-depth gaps |
| Visual design | 8 | Cohesive chrome, distinct generated portraits and authored photo compositions |
| UI polish | 7 | Window motion and custom chrome improved; missing app controls remain |
| Desktop simulation | 7 | Real geometry/tree/restore state; many restored files still unreadable |
| Gameplay mechanics | 8 | Pin/deduce/advance loop, discovery gating and safe replay |
| Investigation depth | 7 | No inline clue flags; richer ordinary material; human difficulty unmeasured |
| Puzzle design | 8 | Real spectral puzzle and multi-source progression; route checks are answer-aware |
| Mystery delivery | 8 | Original leak defects closed in inspected surfaces; no blind playtest |
| Writing quality | 8 | Ordinary correspondence expanded with distinct timings and voices; assessment is source review |
| Atmospheric horror | 8 | Choreography and corruption implemented; deletion/motion exceptions remain |
| Audio implementation | NOT SCORED | Objective render/mix checks pass; no listening-based score |
| Technical architecture | 8 | Declarative rules and shared visibility; residual in-component data and missing unlock checkpoint |
| Performance | 8 | Fresh packaged cold-start/idle metrics; independent long soak not repeated |
| Stability | 8 | Five routes plus installed route and probe pass; one OS/user environment |
| Content completeness | 7 | Authored ordinary content improved; 296 restored records lack real contents |
| Accessibility | 5 | Existing sweep passes; keyboard investigation targets remain unreachable |
| Replayability | 8 | Five endings, safe chapter seeds and non-destructive replay |
| Overall player experience | 7 | Implementation-based provisional score; not a blind-player enjoyment rating |

## 13. Defect disposition

The companion bug register gives all 50 original IDs a separate disposition with current evidence. No original defect is closed on a previous session report alone. Some broader app requirements remain partial even where the specific original defect is fixed; see G4, G8, G11, G12, G16 and G20.

## 14. Exact repair/reverification pass

1. **Session 6:** AW-014, AW-029, AW-053. Give restored files real content, complete the canonical research path, and finish the specified app navigation controls.
2. **Session 5:** AW-052. Connect the cached video and voicemail playback surfaces to their real authored media.
3. **Session 9:** AW-025, AW-056. Apply deletion consistently to open app views and implement the Reduce Motion variant for moving glitch effects.
4. **Session 10:** AW-055 / E8. Dispatch transcript voices by the current speaker; retain the existing synthesis and mix.
5. **Session 3/4 checkpoint only:** AW-054 / F11. Save immediately after a tool unlock.
6. **Session 11:** AW-051 / 4.6; finish keyboard pinning, include reader/menu states in accessibility verification, and verify 4.3-4.5 gaps (clean Windows 10/11, standard account, packet/disconnected check, independent 2-hour soak). Run targeted regression and all five routes after the repairs.
7. **Session 12:** repeat the independent audit against the resulting commit. **4.7 / H10 / E11:** a blind human playthrough and listening review remain human validation, after the repair pass.

## 15. Limits and preservation

No human blind playthrough or listening review; no clean Windows 10/second-account verification; no fresh independent two-hour memory soak; no packet capture or physical network disconnect. Source-backed checks are distinguished from live evidence in the matrix. No Windows/network setting was changed. The six pre-existing modified screenshots were hash-checked and preserved. All spoiler-bearing output is confined to `audit/screenshots/SPOILERS/session12/`; ordinary metrics/logs use `.scratch/session12/`. Existing audit documents and reports remain intact.

## 16. CONFIDENTIAL — private evidence index

Stop here if playing blind. This report intentionally contains no story appendix prose. The raw chapter dumps are in `audit/screenshots/SPOILERS/session12/content/`; live UI dumps in `runtime/`; route/probe captures, portrait sheets and targeted reproductions are alongside them. These contain story details and should only be reviewed by a spoiler-aware implementer. Never paste them into the owner's chat or a public report.
