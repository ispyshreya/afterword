# AFTERWORD — Improvement Roadmap

Audit date: 2026-11-06 · Commit `a4a25cd` · Bug IDs refer to `AFTERWORD_BUG_REGISTER.md`.

> Spoiler-free. Where a task concerns story content, it says *what kind* of change is needed and points to the confidential section of the bug register for specifics. Anyone implementing these tasks (human or AI) will need to read those spoiler sections. **Shreya shouldn't.**

Complexity: **S** < 1 h · **M** 1–4 h · **L** 0.5–2 days · **XL** > 2 days.

---

## Phase 1 — Make the game reliably playable and spoiler-safe

*Goal: a first-time player can't learn the story from the UI, and nothing loses progress.* **Do all of Phase 1 before Shreya's first playthrough.**

| # | Task | Bugs | Priority | Benefit | Complexity | Dependencies | Files | Acceptance criteria | Verification |
|---|---|---|---|---|---|---|---|---|---|
| 1.1 | **Introduce a `knownPeople` / reveal model.** Each person card and each card description line declares a reveal condition (flag, solved deduction, or opened evidence). The People tab and Incident Report dropdown read only from it. Remove all UI reads of `canon.names`. | AW-001, AW-004 | P1 | Removes two leaks | M | — | `src/content/people.ts` (new), `Notebook.tsx`, `AppRouter.tsx` IncidentReport | At a fresh Ch 0, People shows only characters introduced on the Case File/desktop, with neutral descriptions. Incident Report in each chapter lists only revealed people. | New Vitest: for each chapter start state (debug-jump seeds), assert that the revealed people set is a subset of a per-chapter allowlist. |
| 1.2 | **Make attachment UIs content-driven.** The tips form and the draft composer show a generic "Attach…" button that opens a picker listing files actually present in mounted drives. No hard-coded filenames. | AW-002, AW-003 | P1 | Removes two leaks | S | — | `Driftwood.tsx`, `Postbox.tsx` | No filename from the encrypted drive appears in any UI string before it is mounted. | Vitest + a grep test: render the forms with `mounted=false` and assert none of the drive filenames appear. Add a probe check. |
| 1.3 | **Neutralize early story text.** Review every item visible in Ch 0–1 (draft bodies, corkboard cards, web pages) against the reveal schedule. Rewrite the lines listed in Bug Register §5 S-3/S-6. Gate Corkboard cards by chapter as the spec intends. | AW-003, S-6 | P1 | Restores fair-play order | S–M | 1.1 | `evidence.ts`, `Corkboard.tsx`, `library.ts` | A written "leak review" checklist per chapter, signed off. | Spoiler-aware reviewer (Claude Desktop) reads the Ch 0–1 accessible text dump. |
| 1.4 | **Remove the "Review pinnable messages" view.** Make every real chat bubble right-clickable → Pin, using the same context menu as documents. Send delayed messages on reliable triggers (during playback, or on opening the file) instead of only at playback end. | AW-005 | P1 | Restores the subtlest clues | M | — | `Chat.tsx`, `Waveline.tsx`, `store.ts` | Chat evidence is pinnable only from a bubble that exists in `chatLog`. | Vitest: the pin action for a chat-evidence ID fails unless a matching `chatLog` entry exists. |
| 1.5 | **Stop flagging clues in the UI.** Remove inline "+ Pin to Notebook" buttons and the Tally "Pin Day …" button. Pinning happens only via right-click or drag onto the Notebook tab. Render evidence messages in Relay identically to ordinary ones. Option (recommended): allow pinning *any* item, with deductions accepting only correct ones. | AW-006 | P1 | Restores investigation | M | 1.4 | `AppRouter.tsx`, `Relay.tsx`, `Snapshots.tsx`, `Tally.tsx`, `MyFiles.tsx`, `ContextMenu.tsx` | No visual difference between evidence and non-evidence items until pinned. | Probe screenshot diff; manual check. |
| 1.6 | **Fix Chapter Select and gallery replay.** One `startAtChapter(i)` used by both debug and Chapter Select, seeding evidence, solved deductions, chat history, flags and tools. Confirmation before overwriting a run. Gallery replay renders the ending sequence without touching game state. | AW-007, AW-012, AW-041 | P1 | No data loss | M | — | `App.tsx`, `store.ts` | Starting a chapter from Chapter Select leaves the previous autosave untouched until the player confirms. Gallery replay never changes `chapter` or saves. | Vitest on `startAtChapter`; probe test. |
| 1.7 | **Timezone-proof dates + error boundary.** Replace the `new Date(local noon).toISOString().slice(0,10)` pattern with UTC arithmetic or a string date helper. Add a per-window and a top-level error boundary with a friendly recovery card. | AW-008, AW-013 | P1 | Removes a crash path | S | — | `content/health.ts`, `emails.ts`, `messages.ts`, `calendar.ts`, `Tally.tsx`, `smarthome.ts`, `main.tsx`, `WindowManager.tsx` | Content snapshots identical under every TZ offset from −12 to +14. | Vitest that recomputes content under mocked offsets (inject a date helper), or run tests in CI under `TZ=Pacific/Auckland` and `TZ=America/Los_Angeles` on Linux. |
| 1.8 | **Block navigation away from the game.** Allow only the app's own `index.html` file URL. Add global `dragover`/`drop` `preventDefault`. | AW-011 | P2 | Prevents a lost session | S | — | `electron/main.ts`, `App.tsx` | Dropping a file from Explorer onto the window does nothing. | Manual test on Windows. |
| 1.9 | **Add a reachability test** (spec §12): for every deduction, each card's evidence must be visible in its app at or before its chapter, with only the tools available then (and with lockdown tools disabled for Ch 6–7). Use the real visibility functions, not `store.pin`. | L2 | P1 | Protects against regressions from 1.1–1.5 | M | 1.1–1.5 | `tests/reachability.test.ts` | Test passes; it fails if a clue is made invisible. | CI. |

**Phase 1 exit check:** re-run all five route scripts (they will need updating for the new pinning UI), the probe and the new tests. Then have a *spoiler-aware* reviewer read every UI string reachable in Ch 0–2.

---

## Phase 2 — Complete the intended experience

| # | Task | Bugs | Priority | Complexity | Files | Acceptance criteria |
|---|---|---|---|---|---|---|
| 2.1 | **Window manager geometry in state:** x/y/w/h per window, cascade from the opening icon, edge and corner resize (min 360×240), position kept across focus/close/minimize/maximize, oldest-*unfocused* eviction with a toast. | AW-009, AW-010, AW-035 | P2 | L | `WindowManager.tsx`, `App.tsx` | Probe: a dragged window keeps its position after other windows close, after minimize/restore and after maximize/restore. |
| 2.2 | **Real virtual filesystem:** wire `content/filesystem.ts` with canonical nested paths, `visibleWhen`, Back/Forward/Up, an expandable tree and a correct address bar. Gate "Show hidden" by `toolAvailable`. | AW-029, AW-030 | P2 | L | `filesystem.ts`, `MyFiles.tsx` | Every spec path in §11 "File system (key paths)" is navigable. |
| 2.3 | **Real Recycle Bin:** an authored manifest of the deleted season folder (real filenames, original paths, deletion time), per-item restore state, restored files appearing in their folders, an "Original Location" column. | AW-014 | P2 | M | `content/recycle.ts` (new), `MyFiles.tsx`, `store.ts` | No "· copy N" entries; restore changes both views. |
| 2.4 | **Data-driven triggers and chat:** create `content/chapters/chN.ts` rule tables and `content/chat/chN.ts` scripts with 2–3 contextual choices, flags (incl. `toldMarcusTruth`), 35 ms/char typing and typing-indicator beats. Migrate the hard-coded `id === …` story beats. | AW-022, AW-023, AW-031, AW-032 | P2 | XL | `engine/systems/triggers.ts`, `store.ts`, `Chat.tsx`, all apps with story checks | No component references a specific evidence ID except through content data. All specified chat beats exist. |
| 2.5 | **Objectives that track:** per-task completion predicates for every chapter (e.g. "Catalog 40 photos 12/40"). | AW-021 | P2 | M | `chapters.ts`, `ExecutorConsole.tsx` | Every listed task can be checked off. |
| 2.6 | **Pulse & Hearth Home use their data:** chart `record.heartRate` and `sleepStages`; animate the final-night chart during replay with slowing beeps and a grey title bar. Scrubber animates device states and fires its beat when the slider *crosses* the trigger time. Log sorted, driven from `lockEvents`. | AW-019, AW-020, AW-039, AW-042 | P2 | M | `Pulse.tsx`, `HearthHome.tsx`, `smarthome.ts` | Charts differ per day; the scrubber beat fires on a fast drag. |
| 2.7 | **Waveline per-file waveform + line highlight; Driftwood exact URL matching; unique filenames.** | AW-026, AW-027, AW-028 | P2 | M | `Waveline.tsx`, `Driftwood.tsx`, `audio.ts` | Typing an uncached URL shows the "lost at sea" page. |
| 2.8 | **Deduction pages revealed by discovery:** a deduction page appears once the player has pinned at least one of its cards. Card slots accept drag (keep the dropdown as an accessibility fallback, filtered to the chapter's evidence pool). | Bug Reg. S-6, S-7 | P2 | M | `Notebook.tsx`, `deductions.ts` | Starting a chapter shows "open questions" prompts, not answer menus. |

---

## Phase 3 — Polish and immersion

| # | Task | Bugs | Complexity | Notes / acceptance |
|---|---|---|---|---|
| 3.1 | **Author unique filler content.** Photos: ≥80 unique captions, new scene templates (outdoor, karaoke, street, group), a Screenshots album, varied EXIF. Calendar: ~45 distinct events. Relay: replace template closers with authored lines; realistic timestamps. Emails: vary thread lengths, times and sender types (receipts, newsletters, spam); rewrite Wren's emails in her casual voice. | AW-015–AW-018, AW-048 | XL | Measure: unique-caption ratio ≥ 0.6; no message body repeated more than 3×. Add a Vitest "repetition budget" test. |
| 3.2 | **Boot sequence and onboarding video** per spec (skippable after first). Real Wren portrait from the generator. | AW-024 | M | Visual review. |
| 3.3 | **Choreograph the key set pieces:** the two identity reveals (animated, with silence), console lockdown (per-tile padlock + toast), new-file appearance, live wipe deletions in open windows, the ending dawn transition. | AW-025 | L | Watch each with Reduce Motion on and off. |
| 3.4 | **OS feel:** minimize flight, close puff, drag settle, tray icons, start-menu Documents/Search, context menu on file icons, a custom month picker, busy/drag/drip cursors, icon grid allocator, a less crowded first desktop. | AW-033, AW-034, AW-036, AW-037, AW-046, AW-047, AW-049, AW-050 | L | Probe screenshots at 1280×720 and 2560×1440. |
| 3.5 | **Audio pass:** richer tracks (pad + bass + melody layers per spec), ambience (fan, birds, foghorn), balance levels. | E5–E7 | L | Human listening on laptop speakers and headphones. |
| 3.6 | **Small correctness fixes:** Day-count convention, the continuity slip in one email, lockdown time string, hint tier persistence, badges stored with endings, post-ending "Continue" behavior. | AW-031, AW-038, AW-040, AW-043, AW-044 | S each | Unit tests where possible. |

---

## Phase 4 — Prepare for release

| # | Task | Complexity | Acceptance criteria |
|---|---|---|---|
| 4.1 | Update and re-run all 5 UI route scripts plus the audit probe; keep them in CI (Windows runner) | M | All green on CI |
| 4.2 | Regression: canon-consistency test that scans *all* content strings for canonical times and flags conflicts | M | Test fails on a deliberately wrong time |
| 4.3 | Rebuild `dist:win`; install/uninstall cycle on clean Windows 10 and 11; SmartScreen; portable launch from a non-admin account | M | Checklist signed |
| 4.4 | Offline verification: run the packaged build with network disabled and with a packet capture; confirm zero outbound connections | S | Capture log saved |
| 4.5 | Performance: measure drag fps with 8 windows, cold start, 2-hour session memory | M | ≥ 55 fps p95; no memory growth > 20% |
| 4.6 | Accessibility: WCAG AA contrast at corruption 0–5; keyboard-only pass; text sizes 115/130 on every app | M | Report with measured ratios |
| 4.7 | **Human first playthrough** by someone without the spec (ideally Shreya, *after* Phases 1–2); log time per chapter and every stuck point | — | Session notes; 4–5 h target assessed |

---

## Recommended order of execution

1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 1.9 → 1.6 → 1.7 → 1.8 → *(Shreya can start a first playthrough here if she wants)* → 2.1 → 2.3 → 2.8 → 2.5 → 2.6 → 2.7 → 2.2 → 2.4 → 3.x → 4.x.

2.4 (the rule engine) is the biggest refactor. Doing it before 3.3 makes the set-piece work much easier, but it isn't required for a playable, spoiler-safe build.
