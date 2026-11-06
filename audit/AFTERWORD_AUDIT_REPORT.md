# AFTERWORD — Independent Game Audit

**Audit date:** 2026-11-06 · **Commit audited:** `a4a25cd` ("milestone 9") on branch `master` · **Auditor:** Claude Code, independent review
**Companion documents:** `AFTERWORD_REQUIREMENTS_MATRIX.md`, `AFTERWORD_BUG_REGISTER.md`, `AFTERWORD_IMPROVEMENT_ROADMAP.md`, `AFTERWORD_CLAUDE_DESKTOP_HANDOFF.md`

> **Spoiler policy.** Sections 1–15 are spoiler-free. Section 16 is **CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY**. Shreya: stop at Section 16.

---

## 1. Audit scope and methodology

**In scope:** the full repository, the design specification (`BUILD_SPEC.md` / *AFTERWORD — Codex Build Prompt*, 50 pages), the build, the test suite, the Electron runtime, and the prebuilt Windows artifacts in `release/`.

**What was done, by verification type:**

| Type | What was actually done |
|---|---|
| Code inspection | Read every source file under `src/` and `electron/`, all four test files, and the automation scripts. Re-derived requirement-by-requirement status (≈170 rows). |
| Automated verification | `npm test` → **39/39 pass**. `npm run build` → **passes** (tsc strict + vite; one >500 kB chunk warning). Logs: `audit/test-results/npm-test.log`, `npm-build.log`. Measured content repetition with a throwaway script (results in §7). |
| Runtime verification | Re-ran the project's own normal-UI route script to **Ending C** in Electron with an isolated save profile: all 16 deductions solved, the ending reached and the epilogue verified, **0 renderer errors** (`ui-playthrough-C.log`). Wrote and ran an audit probe (`audit/scripts/probe.ts`) that launched the built app and checked 10 specific suspected defects plus idle CPU. Output: `audit/test-results/runtime-probe.json`. |
| Visual verification | Inspected screenshots captured by the probe: main menu, content warning, boot card, first desktop, multi-window desktop, Recycle Bin, Snapshots, late-chapter desktops (`audit/screenshots/`). Spoiler-bearing captures are isolated in `audit/screenshots/SPOILERS/`. |
| Playtesting | **None by a human.** The only end-to-end runs are scripts that know every answer. **No claim is made about how the game feels to play, its pacing, or its audio.** |

**Not done:** listening to audio; human playthrough; rebuilding or launching the packaged installer/portable EXE (the existing artifacts were inspected only); network-capture verification of offline behavior; Windows 10 testing; frame-rate measurement; contrast measurement; re-running Endings A, B, D, E0 routes (the developer reports they pass; the unit tests cover their logic).

**Project files modified by the audit:** none. Running the route script overwrote the tracked `build/spectrogram-playtest.png` and wrote untracked, git-ignored reports under `build/`. The tracked file was restored with `git checkout`. `npm run build` regenerated the git-ignored `dist/` and `dist-electron/` folders. All audit output lives in `audit/`.

**Context worth knowing:** the git history shows all nine milestones were committed between ~14:48 and 16:19 on 2026-11-06, about 90 minutes in total. That pace explains the pattern found throughout: broad coverage of the specification with shallow depth in many places.

---

## 2. Project overview

AFTERWORD is a single-player desktop-simulator mystery set on a fake pastel "Bramble OS" laptop. The player works as a contractor whose job is to wipe a dead woman's laptop, and gradually discovers that her death wasn't what it seemed. The specification asks for a 4–5 hour, fair-play, cutesy-horror experience delivered as an offline Windows executable, with all art and sound generated in code.

The implementation is an Electron 31 / React 18 / TypeScript / Zustand app of about **10,800 lines of TypeScript and 2,900 lines of CSS**. It has 16 desktop apps, an Executor Console overlay, a Notebook with 16 deductions across 7 chapters, five endings, procedural art and synthesized audio. There are **977 content records (~33k words)**.

---

## 3. Executive findings (spoiler-free)

1. **It is a real, completable game.** All chapters, all 16 deductions and the ending logic exist and work mechanically. A scripted normal-UI run reached a good ending during this audit with no runtime errors. Saves are atomic and robust, and the Electron security setup is sound.
2. **The look is genuinely charming.** The pastel pixel desktop, the Aftie mascot, the beach wallpaper and the late-game palette shift are cohesive and attractive in the captured screenshots.
3. **The mystery currently leaks.** Five confirmed places show story information well before the player is meant to deduce it. Two of them are visible in the first ten minutes (AW-001…AW-005). **This is the single most important problem for a spoiler-free first playthrough.**
4. **Investigation is too easy to shortcut.** Every clue carries a bright **Pin to Notebook** button that ordinary files lack. Deduction blanks are dropdowns, and the clue messages from the supervisor are listed in a dedicated "pinnable messages" view. Players can progress by hunting for pin buttons rather than by noticing things (AW-005, AW-006).
5. **Content volume targets are met numerically, mostly by templating.** Photos reuse 10 captions about 14 times each. Calendar errands are 6 items repeated 8 times. The Recycle Bin's "312 deleted files" are mostly "· copy N" duplicates. Message threads are padded with canned closing lines. All 180 emails share one rigid six-message shape. The *hand-authored* material (podcast episodes, notes, many email and message exchanges, key documents) is good, and much better than the filler around it.
6. **Many specified "wow" moments are simplified.** The boot sequence, several story set pieces, window minimize/resize behavior, the console lockdown animation and chat choices are thinner than specified.
7. **Desktop-OS fidelity is moderate.** Windows can't be resized from their edges, and dragged windows jump back to their default spot (confirmed at runtime). The file tree is flat and partly fake. File-restore is cosmetic.
8. **Performance at idle is excellent** (about 0.5% CPU renderer, measured). Installers are 79 MB.

**Readiness classification: PLAYABLE WITH ISSUES.** It isn't ready for *Shreya's spoiler-free first playthrough* until the story leaks (Roadmap Phase 1) are fixed.

---

## 4. Architecture evaluation

**Strengths**
- Clear Electron boundary: `contextIsolation`, `sandbox`, no `nodeIntegration`, a 5-method preload API, slot names validated by regex, atomic temp-and-rename writes, a per-slot write queue, `.previous.json` fallback, and validation of save shape on both sides (`electron/main.ts`, `src/engine/state/saves.ts`).
- Typed content records (`ContentItem`, `Deduction`, `Evidence`) and a single `canon.ts` for dates, passwords and key texts. Evidence dates derive from canon events and are unit-tested.
- Deterministic, testable puzzle logic: `checkDeduction`, `chooseEnding`, `validatePassword`, and a real FFT/STFT with an energy test.
- TypeScript strict passes with no `any`-heavy code paths found. Components are small, apart from `App.tsx` (736 lines) and `AppRouter.tsx` (547 lines).

**Weaknesses**
- **The rule engine wasn't built.** The spec's `when / if / do` trigger tables, per-chapter content files and per-chapter chat scripts don't exist. Story beats are hard-coded as `if (id === "E_…")` checks across the store, Chat, Waveline, Hearth Home, MyFiles, Tally and AppRouter. Adding or changing a beat means touching engine code, and that is the main maintenance risk.
- **Dead or duplicate data modules:** `content/filesystem.ts` (the specified virtual tree) and `content/smarthome.ts#lockEvents` are unused. Hearth Home re-types canonical log lines as string literals, and chapter names are duplicated in three places.
- **UI derives visibility from raw canon** (`canon.names`), which is the root cause of two of the story leaks.
- **No React error boundary.** One faulty app takes down the whole stage (AW-013), and there is a real path to such a crash in some time zones (AW-008).
- **Date handling** uses `new Date(local noon).toISOString().slice(0,10)` in six content modules, so dates depend on the player's time zone (AW-008).
- Window geometry isn't held in state (AW-009/010), which blocks persistence, resize and restore animation.
- One 508 kB JS bundle; no lazy loading (minor).

**Electron & security (Part 8):** No unsafe Node exposure. The renderer can't touch the real filesystem except through the save IPC, which only writes `userData/saves/{autosave,chapter5,slot1-3,settings}.json`. All in-game "deletion", "process termination", "network" and "shutdown" actions are pure Zustand state with no IPC or OS side effects (verified by reading every call site of `window.afterword`). Production cancels all non-`file:` requests. One weakness: *all* `file:` URLs are allowed for navigation, so dropping a real file onto the window may navigate the game away (AW-011, suspected). **Offline operation wasn't verified by packet capture**, so this audit doesn't claim it is verified offline. The code path makes outbound requests impossible in a packaged build.

---

## 5. Gameplay system evaluation

### 5.1 Desktop OS
Opening apps, focus/z-order, the taskbar, the start menu, minimize/restore from the taskbar, maximize via the button or a title double-click, drag clamping, Esc to close, Ctrl+N and toasts all work. Weaknesses: no edge resize (only the browser's corner grip), drag positions reset (runtime-confirmed), every third window stacks exactly on another, no minimize/close animations, and a tray without status icons. The start menu has no Documents or Search. Context menus exist only inside document readers. The overall impression is *a well-styled web app wearing an OS costume* rather than a believable OS. It is still pleasant, and readable at 1280×720 scaling.

### 5.2 Pacing and length
The spec targets 4–5 hours. Progress is gated only by the Chapter 0 tasks, the 16 deductions, three passwords and one 20-second timer. Because clues are flagged by pin buttons and every document is readable instantly (recordings needn't be played), the **mandatory** reading load is modest. **Estimate (not playtested): 1.5–2 hours for a goal-directed player, 2.5–3.5 hours for a thorough reader.** Reaching 4–5 hours honestly requires removing the clue signposting and adding authored content, not padding.

### 5.3 Investigation mechanics
Evidence discovery, pinning, the Timeline tab, the deduction pages, three-tier hints and the Metadata Inspector all work and are connected. Search exists in Postbox, Relay, Files, Snapshots and Driftwood, but it is rarely *required*, because the relevant items are listed in visible folders. The Driftwood address bar matches any body text, so it acts as a search too (AW-027). Recycle Bin restore is cosmetic. The deduction format is faithful to the spec, but card blanks can be filled from a dropdown and word blanks offer two or three choices, so brute force is cheap. The People tab is static rather than earned.

### 5.4 Puzzles
The three password puzzles and the multi-source final key are logically sound and unit-tested. The spectrogram puzzle is genuinely implemented with a real STFT, which is a highlight. Wrong attempts aren't punished (per spec). Puzzle weight is reduced by the signposting described above.

### 5.5 Softlocks
None found on the normal path. The lockdown was designed so already-pinned evidence remains usable, and a test covers it. Risks: Chapter Select starts later chapters without prior evidence or chat history (AW-007), and the gallery replay can discard a run (AW-012). Neither blocks a normal first playthrough.

### 5.6 Chapter progression and endings
Chapter flow, tool unlocks, corruption changes, autosaves at chapter changes and solved deductions, and the false-ending checkpoint are implemented. Endings: the logic for all five is unit-tested, Ending C was re-verified through the UI in this audit, and the other four are verified only by the developer's logs. The gallery records endings, and Chapter Select unlocks after any ending (with the defects above). Specific ending notes are in §16.

---

## 6. Application-by-application audit

Legend: ✔ works · ◐ partial · ✖ missing. "Verified" = how the audit confirmed it.

| App | Exists/launches | Content | Controls | Investigation role | State persists | Main gaps | Verified |
|---|---|---|---|---|---|---|---|
| My Files | ✔ | ◐ flat folders | ◐ no Forward/real Up/tree | ✔ hidden files, file opening | tags ✔ | AW-029, AW-030 | runtime, code |
| Recycle Bin | ✔ | ✖ 310 padded copies | ◐ Restore is a flag | ✔ key timestamp | flag only | AW-014 | runtime |
| Postbox | ✔ | ◐ 180 uniform emails | ✔ folders/search/rules | ✔ central | n/a | AW-003, AW-017 | runtime |
| Relay | ✔ | ◐ padded | ✔ threads/search/tag | ✔ | tags ✔ | evidence rendered differently (AW-006) | route script, code |
| Snapshots | ✔ | ◐ 13 unique captions | ✔ albums/info/keep | ✔ | keeps ✔ | AW-015, no Screenshots album | runtime, visual |
| Waveline | ✔ | ✔ authored transcripts | ◐ timer-based playback | ✔ spectrogram is real | n/a | AW-026 | route script, code |
| Notes | ✔ | ✔ authored, good | ✔ locked note | ✔ | ✔ | — | code |
| Driftwood | ✔ | ✔ 25 pages | ◐ loose URL matching | ✔ | n/a | AW-002, AW-027 | runtime |
| Hearth Home | ✔ | ✔ | ◐ scrubber cosmetic | ✔ | n/a | AW-020 | code |
| Pulse | ✔ | ◐ data mostly unused | ◐ | ✔ | n/a | AW-019, AW-008 | code |
| Corkboard | ✔ | ◐ 8 cards | ◐ zoom, no pan | ✔ | n/a | small | code |
| Calendar | ✔ | ◐ repetitive | ✔ month + shared layer | ✔ | n/a | native month picker (AW-037) | visual |
| MedDrop | ✔ | ◐ minimal | ✔ | ✔ | n/a | thin app | code |
| Lockbox | ✔ | ✔ | ✔ | ✔ | ✔ | — | route script |
| Tally | ✔ | ✔ | ✔ | ✔ | ✔ | AW-038 | route script |
| Reel | ✔ | ✔ | ✔ | ✔ | n/a | onboarding not routed through it | route script |
| Notebook | ✔ | ✔ | ✔ | ✔ core | ✔ | AW-001, static People | runtime |
| Chat (Assist) | ✔ | ◐ | ◐ generic choices | ✔ | ✔ log | AW-005, AW-022 | runtime, visual |
| Executor Console + tools | ✔ | ✔ | ◐ objectives only Ch 0 | ✔ | ✔ | AW-021, AW-025 | runtime, visual |
| TIDEPOOL | ✔ | ✔ | ✔ | ✔ | ✔ | — | route script |
| PDF viewer | ✔ | ✔ paged | ✔ | ✔ | n/a | — | code |
| Settings | ✔ | ✔ | ✔ incl. save slots/reset | — | ✔ settings.json | — | code |

---

## 7. Content completeness

Measured with a script against the content modules (2026-11-06):

| Type | Target | Present | Unique / notes | Assessment |
|---|---|---|---|---|
| Emails | ~180 | 180 | 30 threads × exactly 6 replies; uniform length; formal Wren voice; no ordinary Junk/Drafts | **Authored but formulaic** |
| Relay messages | ~400 / 7 threads | 404 | 312 unique bodies; 2 canned lines per 6; timestamps all :14 | **Padded** |
| Photos | ~140 | 140 | **13 unique captions**; one scene template | **Templated** |
| Calendar | ~120 | 120 | 72 recurring meetings (appropriate) + 48 events from **6 templates** | **Templated** |
| Notes | ~25 | 25 | All distinct, in-character, warm | **Good** |
| Episodes / memos | 8 + 10 | 8 + 10 | Authored long-form transcripts; strong writing | **Good** |
| Cached web pages | ~20 | 25 (+150 history entries cycling them) | Distinct pages, believable | **Good** |
| Recycle Bin | 312 items | 312 | 310 are "· copy N" duplicates | **Fake** |
| Pulse | Dec 1–Feb 7 | 69 days | Formulaic values; charts don't use them | **Thin** |

**Authored vs accessible vs required:** all authored content is reachable in normal play. Two dead modules are never used. Required content (evidence plus the documents behind them) is a small fraction, which is correct for the design. But the UI makes required items stand out, so the "hide in plain sight" goal isn't achieved. One filename is duplicated between an evidence item and an ordinary item (AW-028).

**Writing quality:** the episode transcripts, notes and many message exchanges are thoughtful and humane, with distinct voices for the mother, the producer and the ex. Emails are well-written but stiff: Wren rarely uses contractions in email, unlike her playful notes. The template filler ("Sounds good. Take care of yourself.") is noticeable when scrolling a thread.

---

## 8. Visual and audio evaluation

**Visual (screenshot-verified):** strong first impression. The main menu (blurred beach, Aftie card) is polished. The desktop has cohesive pastel chrome, legible typography, a well-designed console panel and a convincing dusk/rain corruption state. Weak points: Wren's portrait is a "WC" text tile, photo scenes all share one indoor template, the first desktop is crowded (the Case File covers the second icon column), late icons overlap labels, and the calendar uses a native browser date picker.

**Horror arc:** wallpaper, palette, rain, vignette, scanlines, corrupted Aftie and the webcam LED are present. The big set pieces are static overlays rather than the choreographed moments specified. Restraint is good: glitches are rare, and Reduce Flashing disables them. Motion and timing weren't observed live.

**Audio:** *not listened to.* The code shows a correct bus architecture and real-time synthesis, but the "music tracks" are single eight-note loops at different tempos. Ambience lacks the birds, foghorn and fan. Voice blips per character are implemented. **NOT ENOUGH EVIDENCE to judge audio quality.**

---

## 9. Performance and stability

- **Idle CPU (measured):** renderer 0.48–0.56%, GPU process 0.62–0.65%, main 0.002–0.003% of one core over 10–15 s samples at corruption 0 and 3. Target < 5%: **met**.
- **Memory:** renderer ~135–160 MB working set, GPU 240–500 MB.
- **Renderer errors:** none in the full Ending C route or in the probe session.
- **Frame rate while dragging 8 windows:** not measured.
- **Cold start:** not measured by the audit (developer reports ~0.9 s).
- **Risks:** no error boundary (AW-013); time-zone-dependent crash path (AW-008); timers are cleaned up properly in the components reviewed; the AudioContext is created once and reused.
- **Long-session stability:** not tested beyond about 10 minutes of runtime.

---

## 10. Build and packaging results

| Step | Result |
|---|---|
| `npm test` | **39/39 passed** (≈1 s) |
| `npm run build` | **Passed** (tsc strict, vite; warning: 508 kB chunk) |
| `npm run test:ui` (route C) | **Passed**: ending C, epilogue verified, 0 errors (≈4–5 min) |
| `npm run dist:win` | **Not re-run.** Existing `release/Afterword Setup 1.0.0.exe` (79.0 MB) and `Afterword-1.0.0-portable.exe` (78.8 MB) with SHA256SUMS, built 4 minutes before the audited commit, so they very likely but not provably match it |
| Packaged launch | Not tested by the audit |
| CI workflow | Present and plausible; not executed |

---

## 11. Requirements traceability summary

Full matrix: `AFTERWORD_REQUIREMENTS_MATRIX.md`. Verified-coverage by subsystem (this is **specification coverage, not quality**): Build/platform 84% · Structure/data-driven 29% · Art direction 77% · Animation/VFX 58% · Audio 68% · Core systems 67% · Apps 65% · Progression/endings 60% · Content 70% · Accessibility 75% · Performance 50% · Required tests 81%. **Unweighted mean ≈ 65%.**

---

## 12. Evaluation scorecard

| # | Category | Score | Justification & evidence | Most important weakness | Most impactful improvement |
|---|---|---|---|---|---|
| 1 | Concept execution | **6/10** | Every pillar exists and the full loop works (route C run) | Shortcuts and leaks undermine the "you figure it out" core | Fix leaks + remove clue signposting |
| 2 | Visual design | **7/10** | Cohesive, charming pastel pixel identity (screenshots 01, 04, 10) | Repetitive photo scenes; text "WC" portrait | Scene variety; real portraits |
| 3 | UI polish | **6/10** | Clean chrome, custom scrollbars/focus/cursor | Missing animations, native date picker, overlaps | Window animations & geometry |
| 4 | Desktop simulation | **5/10** | Works as an OS shell | No edge resize, drag resets, flat/fake filesystem | Window state + real file tree |
| 5 | Gameplay mechanics | **6/10** | Pin → deduce → advance loop is solid and tested | Dropdown deductions, generic chat choices | Drag-only cards, contextual chat |
| 6 | Investigation depth | **4/10** | Cross-app evidence exists | Clues flagged by UI; search rarely needed | Make all items pinnable; hide signals |
| 7 | Puzzle design | **6/10** | Real spectrogram; fair multi-source key | Low brute-force cost | Gate deduction pages behind discovery |
| 8 | Mystery delivery | **4/10** | Good fair-play skeleton | 5 confirmed early leaks | Phase 1 leak fixes |
| 9 | Writing quality | **6/10** | Episodes/notes strong | Template filler; stiff email voice | Rewrite filler in Wren's voice |
| 10 | Atmospheric horror | **5/10** | Gradual corruption visibly works | Set pieces are static cards | Choreograph 3–4 key set pieces |
| 11 | Audio implementation | **NOT ENOUGH EVIDENCE TO SCORE** | Architecture correct; not listened to | Code suggests minimal music | Human listening pass |
| 12 | Technical architecture | **6/10** | Secure Electron, typed content, good tests | No rule engine; hard-coded beats | Data-driven triggers |
| 13 | Performance | **7/10** | Idle CPU measured ≈0.5% | fps and cold start unmeasured | Measure drag fps |
| 14 | Stability | **7/10** | 0 errors in full route | No error boundary; TZ crash path | Error boundary + date fix |
| 15 | Content completeness | **5/10** | Counts met | Met by templating | Author unique filler |
| 16 | Accessibility | **6/10** | Motion/flash/text/transcript settings | Contrast unmeasured; keyboard partial | AA audit + keyboard pass |
| 17 | Replayability | **5/10** | 5 endings, gallery, chapter select | Chapter Select defects | Fix AW-007/012 |
| 18 | Overall player experience | **5/10** | Attractive and completable | Mystery leaks + shortcutting | Phase 1 + Phase 2 of roadmap |

---

## 13. Detailed bug register

See `AFTERWORD_BUG_REGISTER.md`: **0 P0, 8 P1, 22 P2, 20 P3/P4**, each with file:line, fix and verification status. Top items:

- **AW-001…AW-005 (P1):** story leaks and over-exposed clues (runtime-confirmed).
- **AW-006 (P1):** clues visually flagged.
- **AW-007 (P1):** Chapter Select data loss and inconsistent state.
- **AW-008 (P1):** time-zone crash path plus no error boundary.
- **AW-009/010 (P2):** window drag reset (runtime-confirmed), no resize.
- **AW-014…AW-018 (P2):** templated and fake content.

---

## 14. Development recommendations

See `AFTERWORD_IMPROVEMENT_ROADMAP.md`. In order:
1. Close every story leak and remove clue signposting.
2. Fix Chapter Select, gallery replay, error boundary and dates.
3. Fix the window manager (geometry state, resize, persistence).
4. Replace templated filler with authored content.
5. Deepen the key set pieces and chat.
6. Then a human playtest.

---

## 15. Verification limitations

- No human played the game. Pacing, emotional impact, fairness *as experienced* and difficulty are unverified.
- Audio wasn't heard.
- Only the Ending C route was re-run through the UI. A, B, D and E0 rely on unit tests plus the developer's prior logs.
- The packaged EXEs weren't launched or rebuilt. Windows 10, installer install/uninstall and SmartScreen weren't tested.
- Offline behavior is code-inspected, not packet-verified.
- The time-zone defect couldn't be reproduced on this host (Node ignores `TZ` here). It is logic-confirmed only.
- Frame rate, cold start and WCAG contrast weren't measured.
- Screenshots show static states only; animations weren't observed.

### Final independent verdict

| Question | Answer |
|---|---|
| 1. Functioning game or technical prototype? | **A functioning game**: complete loop, all chapters and endings, no crashes observed. Many systems sit at "first-pass" depth. |
| 2. Can a new player complete it unaided? | **Very likely yes.** Three-tier hints give exact steps, and the UI signposts clues. Not human-verified. |
| 3. Are the promised systems genuinely interactive? | **Mostly.** Notebook, deductions, passwords, the spectrogram, endings and saves are real. Recycle Bin restore, the Hearth scrubber, Pulse charts and chat choices are largely cosmetic. |
| 4. Does it deliver the desktop-simulator experience? | **Partially.** Convincing look; shallow OS behavior. |
| 5. Is the cutesy-horror aesthetic realized? | **The cute half, yes. The horror half partially**: the progression is there, the set pieces are underpowered. |
| 6. Polished enough to be enjoyable? | **Enjoyable in places**, but repetition and signposting will show within the first hour. |
| 7. Biggest technical weakness | Story logic hard-coded across components instead of a data-driven rule system. This caused the leaks and makes fixes risky. |
| 8. Biggest gameplay weakness | The UI tells the player which items are clues, and it exposes story information early. |
| 9. Three most impactful improvements | (1) Remove leaks and clue signposting. (2) Author real filler and fix the fake Recycle Bin/photos. (3) Fix window geometry and deepen the key set pieces. |
| 10. Is the EXE ready for a spoiler-free first playthrough? | **No.** Several leaks appear within the first chapter. |

**Classification: PLAYABLE WITH ISSUES.**

---

## 16. CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY

> **Shreya: stop here.** This section names the killer, the twists and the solutions.

### 16.1 The leaks, concretely
Detailed in `AFTERWORD_BUG_REGISTER.md` §5 (S-1…S-8). In short:
- **Ch 0, Notebook People:** Owen = "Callie's brother", Kessler = "Founder of Afterword. Kessler Seafood family." That gives away the Kessler Seafood ↔ Afterword link (D5.2).
- **Ch 0, Driftwood tips form:** lists `callie_testimony.wav`. Implies Callie is alive and testified, which spoils twist 4 and the endgame.
- **Ch 1, Owen draft:** "Your sister has something to tell you" plus an attach button naming `callie_testimony.wav`. Same spoiler.
- **Ch 5, Incident Report:** the dropdown includes "Marcus Dunleavy", one chapter before the Marcus = Dunleavy reveal (twist 7/8).
- **Chat History:** the slip and west-coast messages are always pinnable, even if never sent.
- **Ch 0, Corkboard:** "Talk to Tess… Don't make her a witness before she's ready" signals Tess as the witness from minute one.

### 16.2 The nine twists against implementation (order and discoverability)
1. Files deleted after death (D1.2): fair, discoverable in Ch 1.
2. Devan framed from the laptop (D2.x): fair.
3. Spyware is on the laptop (D3.1) and the door was opened by the laptop (D3.2): fair; LED beats exist.
4. Tess is Callie (D4.2): **pre-leaked** by the Ch 0 tips form, the Ch 1 draft and the Ch 0 Corkboard card.
5. Tess found Wren already dead (D5.1): fair.
6. D.K. = Daniel Kessler, Afterword's founder (D5.2): **pre-leaked** by the Ch 0 People card.
7. The spyware is Afterword's (D5.3): fair.
8. Marcus Hale = Marcus Dunleavy (D6.1): **pre-leaked** by the Ch 5 Incident Report list.
9. Marcus killed Wren (D6.2/D6.3): fair, but the slip clue is over-exposed via History.

### 16.3 Ending-specific findings
- **E0:** naming Tess in Ch 5 → "Closed"; "Return to Chapter 5" reloads the `chapter5` checkpoint (AW-012 caveat from the gallery).
- **A:** the LED blackout plays *before* the news cards rather than as the final shot. The `flaggedDevan` line is appended correctly.
- **B:** the testimony-attached flag adds the "authenticity disputed" card. The wipe-to-100% visual isn't shown; the tip can be sent before the wipe even starts.
- **C:** the 97% freeze card and the 20 s dawn layer exist. Marcus's chat "typing… then closes itself" is missing. Episode 9 is text cards with blips, not a Reel scene.
- **D:** conditions are correct and tested. The secret tab is a separate window rather than a console tab. The post-credits Marcus bubble and the Priya email are full-screen cards rather than in-world UI.
- `toldMarcusTruth` is never set (the Ch 4 choice is missing). It isn't used by any ending, so there is no functional loss.

### 16.4 Story-consistency findings
- Canon dates used by evidence are consistent and centralized; the Hearth log is correct but hard-coded.
- Tally counts from Day 0, while the evidence text says "Day 1 was January 19, 2024". Pick one convention so that Day 749 = Feb 6, 2026 under both.
- Devan's junk email cites "Sam" as an alibi witness at the restaurant. Sam is Wren's neighbor, so this is probably a slip.
- Tess and age-progressed Callie use the identical portrait seed, so the images are identical rather than "same face shape + scar". That is arguably too on-the-nose for an age progression.
- The Marcus/Dunleavy portraits use different seeds. Whether they visibly share a face shape wasn't verified.
- The lockdown chat always says "You opened 0388_notes.txt at 9:00 AM" regardless of actual time.
