# AFTERWORD — Requirements Traceability Matrix

Audit date: 2026-11-06 · Commit `a4a25cd` · Source of requirements: *AFTERWORD — Codex Build Prompt* (= `BUILD_SPEC.md`)

> **Spoiler policy.** Groups A–L are written without plot specifics. Requirements that cannot be described without revealing the story are in **Group M — CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY** at the end.

**Verification methods:** **C** = code inspection · **T** = automated test (project Vitest suite, 39/39 passing, re-run during audit) · **R** = runtime-observed by audit probe or re-run UI route script · **V** = visually inspected screenshot captured during this audit · **D** = developer's own report only (not independently reproduced).

**Statuses:** PASS · PARTIAL · FAIL · NOT VERIFIED · ACCEPTABLE DEVIATION

**Coverage percentage** = (PASS + ACCEPTABLE DEVIATION + ½·PARTIAL) ÷ (rows). NOT VERIFIED rows score 0. These percentages measure *verified specification coverage*, **not** overall game quality.

---

## A. Build, packaging, platform (§1, §2)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| A1 | Electron + Vite + React 18 + TS strict | Yes | C, T | PASS | `package.json`, `tsconfig.json`; `tsc --noEmit` passes in `npm run build` | High |
| A2 | Electron 31+, Node 20 LTS | Yes | C | PASS | electron 31.7.7; `.nvmrc` 20; host builds on Node 24 | Med |
| A3 | Zustand with IPC persist adapter (not localStorage) | Yes | C | PASS | `store.ts:470-488`, `saves.ts` | High |
| A4 | Framer Motion; no UI kit | Yes | C | PASS | deps list | Low |
| A5 | Fonts bundled from @fontsource (5 families) | Yes | C, R | PASS | `main.tsx`; build output lists woff2 files | Med |
| A6 | `npm run dist:win` → NSIS + portable x64 | Yes | C, D | NOT VERIFIED | `release/` contains both EXEs (79 MB each), built 16:15, 4 min before HEAD commit; audit didn't rebuild them | High |
| A7 | `npm run dev` works | Yes | D | NOT VERIFIED | Developer reports success | Med |
| A8 | `build` = tsc + vite build | Yes | R | PASS | `audit/test-results/npm-build.log` | High |
| A9 | `test` = vitest | Yes | R | PASS | 39/39 pass, `npm-test.log` | High |
| A10 | `predist` generates icon via `make-icon.ts` | Yes | C | PASS | `package.json` predist | Low |
| A11 | electron-builder config (appId, productName, nsis options, asar, files) | Yes | C | PASS | `package.json` build block | Med |
| A12 | GitHub Actions Windows workflow | Yes | C | PASS | `.github/workflows/build-windows.yml` (didn't run) | Med |
| A13 | README: dev, build, saves, debug shortcut, spoiler-free blurb, SmartScreen note | Yes | C | PASS | `README.md` | Low |
| A14 | Fully offline, no network at runtime | Yes | C | PARTIAL | `onBeforeRequest` cancels non-`file:` requests in production; no outbound capture was performed during audit | High |
| A15 | No external art/audio files | Yes | C | PASS | All art via canvas/SVG/sprites; audio via WebAudio | High |
| A16 | Installer < 150 MB | Yes | R | PASS | 79.0 MB / 78.8 MB | Low |
| A17 | Window 1600×900, min 1280×720, `#1a1424`, show on ready | Yes | C | PASS | `electron/main.ts:57-73` | Low |
| A18 | contextIsolation, no nodeIntegration, sandbox, minimal preload API | Yes | C | PASS | `main.ts:65-70`, `preload.ts` (5 methods) | High |
| A19 | Atomic saves to userData/saves | Yes | C, D | PASS | `main.ts:98-117` temp+rename, previous copy, per-key queue | High |
| A20 | F11 fullscreen; Alt+F4 → in-game confirm | Yes | C, D | PASS | `main.ts:83-97`, `App.tsx:617-634` | Med |
| A21 | 1280×720 logical stage, uniform scale, letterboxed | Yes | C, V | PASS | `App.tsx:40-43`; screenshots | High |
| A22 | Packaged app launches on Win10/11 x64 | — | D | NOT VERIFIED | Developer launched portable on this Win 11 host; Win 10 untested | High |

**Coverage A: 18 PASS + 1 PARTIAL of 22 → 84%** (3 NOT VERIFIED)

## B. Project structure and data-driven content (§2, §1.6, §1.8)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| B1 | All canon values in `content/canon.ts` | Mostly | C | PARTIAL | Canonical lock-log lines are hard-coded strings in `HearthHome.tsx:117-153`; chapter names duplicated in `store.ts:274`, `App.tsx:514` | High |
| B2 | Engine separated from content | Partly | C | PARTIAL | Story conditions hard-coded in store/components (`id === "E_…"` in 6+ files) | High |
| B3 | `content/chapters/ch0..ch7.ts` rule files | No | C | FAIL | Single `chapters.ts` with arrays; no rules | Med |
| B4 | `content/chat/chN.ts` Marcus scripts | No | C | FAIL | Chat lines spread through store, chapters.ts, Chat.tsx | Med |
| B5 | `filesystem.ts` virtual tree with `visibleWhen` | Exists, unused | C | FAIL | Dead code; My Files uses its own hard-coded folders | High |
| B6 | Trigger bus with declarative when/if/do rules and listed actions | Partly | C | PARTIAL | Bus exists (`triggers.ts`) for logging and a few listeners; no rule table | Med |
| B7 | `engine/` folders (os, audio, vfx, state, systems, sprites, procedural) | Mostly | C | PARTIAL | No `Desktop/Taskbar/StartMenu/Dialog/Notifications` components (inlined in 736-line `App.tsx`); no `chat.ts/deductions.ts/hints.ts/clock.ts` systems | Low |

**Coverage B: 0 PASS, 4 PARTIAL of 7 → 29%**

## C. Art direction and visual identity (§4)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| C1 | Palette tokens as specified | Yes | C | PASS | `styles/tokens.css` | Med |
| C2 | Bramble OS look: rounded chrome, ink outlines, pastel gradients | Yes | V | PASS | Screenshots 04, 06, 08 | High |
| C3 | Title bar 26 px gradient blush→lilac, inactive flat; 3 buttons | Yes | V | PASS | Screenshots | Med |
| C4 | Custom scrollbars, selection color, focus ring | Yes | C, V | PASS | `global.css:70-90` | Med |
| C5 | Typography roles (Pixelify, M PLUS, VT323, Silkscreen, Caveat) | Yes | V | PASS | Screenshots | Med |
| C6 | Text size setting 100/115/130 | Yes | C, D | PASS | `Settings.tsx`; validated in saves | Med |
| C7 | Explorer windows: Back/Forward/Up, address bar, folder tree w/ expand, Icons/Details, status bar | Partly | C | PARTIAL | No Forward, no tree expansion, Up = deselect, non-canonical address (AW-029) | Med |
| C8 | Procedural beach wallpaper, animated waves/sparkles/clouds | Yes | C, V | PASS | `Wallpaper.tsx`; screenshots | High |
| C9 | Wallpaper tide/time-of-day vary by corruption | Yes | V | PASS | Screenshot 05 vs 10 | Med |
| C10 | Desktop icons 32×32 sprites, captions, dotted selection, double-click | Yes | V | PASS | Screenshots | Med |
| C11 | Taskbar: start shell, tabs, tray (wifi, volume, battery, Aftie, clock) | Partly | V | PARTIAL | Tray has only a volume glyph and clock (AW-036) | Low |
| C12 | Desktop sticky note in Caveat | Yes | V | PASS | Screenshot 10 | Low |
| C13 | Executor Console design language, 380 px panel, collapsible | Yes | V | PASS | Screenshots | Med |
| C14 | Aftie mascot sprites incl. corrupted variants | Yes | V | PASS | Screenshots 01, 10 | Med |
| C15 | Marcus chat 320×420 docked bottom-right, bubbles, typing dots, avatar change in Ch 6 | Partly | C, V | PARTIAL | Chat opens mid-screen (left 580, top 245), not docked; typing shown by replacing last bubble | Low |
| C16 | PixelSprite string-array system with cached data URLs | Yes | C | PASS | `PixelSprite.tsx` | Low |
| C17 | Full icon set 32×32 + 16×16; folder-tree icons | Partly | C | PARTIAL | Icons drawn at varying sizes; folder tree uses one folder icon for all | Low |
| C18 | Custom cursors (arrow, hand, I-beam, busy, drag; drip at level 4) | Partly | C | PARTIAL | Arrow + hand only (AW-049) | Low |
| C19 | 48×48 portrait generator for cast | Partly | C, V | PARTIAL | Portrait painter exists; Wren's login/case portrait is text "WC" | Med |
| C20 | ~140 procedural 160×120 photos, varied scene types, Polaroid + Caveat captions, EXIF | Partly | R, V | PARTIAL | 140 exist; 10 captions repeated ~14×; one room template (AW-015, AW-048) | High |
| C21 | Corruption levels 0–5 via `data-corruption` | Yes | C, V | PASS | `App.tsx:184`, CSS | High |
| C22 | Text meets WCAG AA at every corruption level | — | — | NOT VERIFIED | No contrast measurement performed | Med |

**Coverage C: 13 PASS, 8 PARTIAL of 22 → 77%**

## D. Animation and VFX (§5)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| D1 | Window open spring from icon position | Partly | C | PARTIAL | Spring scale at fixed position, not from icon | Low |
| D2 | Close: scale/fade + pixel puff | Partly | C | PARTIAL | No puff | Low |
| D3 | Minimize flies to taskbar | No | C | FAIL | Window just unmounts | Low |
| D4 | Maximize animate bounds | Partly | C | PARTIAL | Instant style change | Low |
| D5 | Drag 1:1, settle bounce, keep 40 px visible | Partly | R | PARTIAL | Drag works, clamped; no bounce; position resets (AW-009) | High |
| D6 | Icon hover/double-click squash; button hover/press | Yes | C | PASS | CSS | Low |
| D7 | Start menu stagger; toast slide+wobble; chat bubble pop | Partly | C | PARTIAL | Present in CSS at varying fidelity | Low |
| D8 | Evidence-pinned flight, SOLVED stamp + confetti, wrong shake, tool tile flip | Partly | C | PARTIAL | Stamp present; flight/confetti/tile flip absent | Med |
| D9 | Wallpaper paused when covered >85% | Partly | C | ACCEPTABLE DEVIATION | Paused when any window maximized; idle CPU measured low (~0.5% renderer) | Low |
| D10 | Rain at level 3+, lighthouse beam 4–5 | Yes | V | PASS | Screenshot 10 | Med |
| D11 | Vignette, grain, scanlines, flicker, chromatic aberration by level | Mostly | C | PARTIAL | Vignette/scanlines/CA on chat present; grain not found | Med |
| D12 | Glitch bursts: sliced strips, RGB split, static | Partly | C | PARTIAL | Single CSS layer animation | Med |
| D13 | Icon drift at level 4+ | No | C | FAIL | Not found | Low |
| D14 | Webcam LED in bezel blinking at story beats | Yes | C, V | PASS | `StoryEffects.tsx`, bezel dot visible | High |
| D15 | Set piece 1: boot sequence | Minimal | V | FAIL | Static card (AW-024) | Med |
| D16 | Set pieces 2–8 (door, heart, two reveals, lockdown, new file, wipe) | Partly | C | PARTIAL | All exist in simplified form (AW-019, AW-020, AW-025) | High |
| D17 | Set piece 9: wipe stops 97%, windows close, tide/dawn 20 s | Partly | C | PARTIAL | 97% card + static dawn wallpaper; windows close stagger | Med |
| D18 | Credits on bruise with Aftie lantern color by ending | Yes | C | PASS | `EndingSequence.tsx` | Low |
| D19 | Reduce Motion & Reduce Flashing variants | Yes | C | PASS | `MotionConfig`, data attributes, flicker gated | High |

**Coverage D: 5 PASS, 1 AD, 10 PARTIAL of 19 → 58%**

## E. Audio (§6)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| E1 | One AudioContext started on first click; 5 buses → compressor → master | Yes | C | PASS | `AudioEngine.ts:60-80` | Med |
| E2 | Volume sliders persisted | Yes | C | PASS | `store.ts:403-417` | Med |
| E3 | `duck()` and tension parameter | Yes | C | PASS | `AudioEngine.ts` | Low |
| E4 | All SFX recipes | Partly | C | PARTIAL | Table of generic tone recipes; fidelity to each recipe not audited by ear | Med |
| E5 | 7 procedural music tracks with specified feel | Partly | C | PARTIAL | Each "track" is an 8-note loop at a tempo; no layered voices/pads per spec | Med |
| E6 | Track crossfade, silences at specified beats | Partly | C | PARTIAL | Ducking used for some beats | Med |
| E7 | Ambience: room tone, fan, birds, rain, foghorn | Partly | C | PARTIAL | Noise bed + rain; birds/foghorn/fan not found | Low |
| E8 | Character voice blips per syllable while transcripts type | Yes | C | PASS | `TypedTranscript.tsx`, `audio.voice()` | Med |
| E9 | Lantern Night field recording incl. 4:11 laugh | Partly | C | PARTIAL | Festival bed + 5 blips at 4:11 | Low |
| E10 | Real spectrogram puzzle (48 kHz, STFT 2048/Hann/512) | Yes | T, R | PASS | `audio.test.ts` passes; route script used it | High |
| E11 | Subjective audio quality and balance | — | — | NOT VERIFIED | Audit couldn't listen | High |

**Coverage E: 5 PASS, 5 PARTIAL of 11 → 68%**

## F. Core systems (§7)

| ID | Requirement | Impl.? | Method | Status | Evidence | Priority |
|---|---|---|---|---|---|---|
| F1 | Main menu: Continue/New/Load(3)/Settings/Endings/Chapter Select/Quit | Yes | V | PASS | Screenshot 01 | High |
| F2 | Load slots show chapter, playtime, date, wallpaper thumbnail | Yes | C | PASS | `App.tsx:542-575` | Low |
| F3 | Content warning on first New Game | Yes | V | PASS | Screenshot 02 | High |
| F4 | Window manager: open/focus/drag/resize/min/max/close, dbl-click max | Partly | R | PARTIAL | Resize only native corner; drag resets (AW-009/010) | High |
| F5 | Max 12 windows with toast; app reuse; file viewers max 6 | Partly | C | PARTIAL | AW-035 | Low |
| F6 | Start menu: programs, documents, search, settings, shut down | Partly | V | PARTIAL | Programs + Save & Quit + portal; no recent documents or search | Low |
| F7 | Context menu everywhere (Open, Pin, Properties, Tag, Copy) | Partly | C | PARTIAL | Only inside document readers; file icons pin directly on right-click | Med |
| F8 | Keyboard: Tab, Enter, Esc, Ctrl+F, Ctrl+N | Partly | C | PARTIAL | AW-034 | Low |
| F9 | Virtual filesystem with gating and Recycle Bin restore | Partly | R | PARTIAL | AW-014, AW-029 | High |
| F10 | Game state fields incl. `choices` | Mostly | C | PARTIAL | `toldMarcusTruth` absent | Low |
| F11 | Autosave on chapter change, deduction, tool unlock, every 120 s | Mostly | C | PASS | `store.ts`; tool-unlock autosave absent but chapter autosave covers it | Med |
| F12 | Objectives panel tracking Marcus's tasks | Partly | C | PARTIAL | Only Ch 0 tracked (AW-021) | Med |
| F13 | Search in Postbox, Relay, Files, Snapshots; logged to bus | Partly | C | PARTIAL | Search works; queries not emitted to the trigger bus | Med |
| F14 | Notebook: pinning, deductions, People, Timeline | Yes | R, T | PARTIAL | Works mechanically; People is a static roster (AW-001) | High |
| F15 | Deductions: all blanks, Solve, wrong shake + buzz, hint pulse after 3 | Yes | T, C | PASS | `investigation.test.ts`, `Notebook.tsx` | High |
| F16 | Hints: 3 tiers per deduction, "without Professor" badge | Yes | C | PARTIAL | Badge lost on new run (AW-044) | Low |
| F17 | Chat: typing delay 35 ms/char, choices 2–3 that set flags, style shift | Partly | C | PARTIAL | AW-022 | Med |
| F18 | Marcus 6-minute surface-task nudge Ch 0–4 | Partly | C | PARTIAL | One generic line at 360 s | Low |
| F19 | Settings (volumes, text size, transcript speed, motion, flashing, CRT, fullscreen, reset) persisted | Yes | C | PASS | `Settings.tsx`, `settings.json` | High |
| F20 | Debug menu (dev, or `--debug` in prod) with chapter jump, flags, corruption, tools, solve, endings, timers, trigger log | Yes | R | PASS | Used by audit probe | Med |
| F21 | Saves: 3 slots, corrupted save falls back to previous | Yes | T, D | PASS | Tests + `main.ts` read fallback | High |

**Coverage F: 7 PASS, 14 PARTIAL of 21 → 67%**

## G. Applications (§8) — see application matrix in the audit report §6

| ID | App | Exists | Launches | Real content | Controls work | Status |
|---|---|---|---|---|---|---|
| G1 | My Files | Yes | R | Yes | Partly | PARTIAL |
| G2 | Recycle Bin | Yes | R | Padded | Restore cosmetic | PARTIAL |
| G3 | Postbox | Yes | R | Yes (templated) | Yes | PARTIAL |
| G4 | Relay | Yes | C/R(route) | Yes (padded) | Yes | PARTIAL |
| G5 | Snapshots | Yes | R | Repetitive | Yes | PARTIAL |
| G6 | Waveline | Yes | R(route) | Yes | Mostly | PARTIAL |
| G7 | Notes (+ locked note) | Yes | R(route) | Yes, good | Yes | PASS |
| G8 | Driftwood | Yes | R | Yes | URL matching loose | PARTIAL |
| G9 | Hearth Home | Yes | R(route) | Yes | Scrubber cosmetic | PARTIAL |
| G10 | Pulse | Yes | R(route) | Data mostly unused | Partly | PARTIAL |
| G11 | Corkboard | Yes | R(route) | Yes, small | Zoom only (no pan) | PARTIAL |
| G12 | Calendar (+ shared layer) | Yes | R | Repetitive | Yes | PARTIAL |
| G13 | MedDrop | Yes | R(route) | Minimal (2 items) | Yes | PARTIAL |
| G14 | Lockbox | Yes | R(route) | Yes | Yes | PASS |
| G15 | Tally | Yes | R(route) | Yes | Yes | PASS |
| G16 | Reel | Yes | R(route) | Yes | Yes | PASS |
| G17 | TIDEPOOL mount | Yes | R(route) | Yes | Yes | PASS |
| G18 | PDF viewer | Yes | C | Yes | Yes | PASS |
| G19 | Console tools (Catalog, Tag, Close Account, Vault Hint, Recovery, Metadata, Process & Log, Show Hidden, Decryptor, Incident Report, Console Settings, secret tab) | Yes | R(route) | Yes | Mostly | PARTIAL |
| G20 | Process & Log Viewer tabs (Processes, Network, System Log) | Partly | C | System Log thin | Partly | PARTIAL |

**Coverage G: 6 PASS, 14 PARTIAL of 20 → 65%**

## H. Progression and endings (§9, §10) — spoiler-free view

| ID | Requirement | Method | Status | Evidence |
|---|---|---|---|---|
| H1 | 8 chapters (0–7) reachable through normal play | R (route C), T, D (other routes) | PASS | `ui-playthrough-C.log`; developer logs for A/B/D/E0 |
| H2 | 2–4 deductions per chapter (1–6), exactly one solution each | T | PASS | 16 deductions, unit-tested |
| H3 | Tool unlock schedule per chapter | C, T | PASS | `chapters.ts`, store |
| H4 | Chapter transitions with corruption change and chapter card | C | PARTIAL | Toast instead of chapter card |
| H5 | Five endings reachable with correct conditions | T, R(C only), D | PASS | Unit tests + route C rerun |
| H6 | Ending gallery + Chapter Select unlock | C | PARTIAL | Gallery works; Chapter Select defects (AW-007, AW-012) |
| H7 | Lockdown never blocks required evidence | T | PASS | `lockdown preserves surviving tools` test + store pin rules |
| H8 | Reachability test (evidence visible & obtainable with available tools per chapter) | C | FAIL | No such test; existing test pins IDs directly via store |
| H9 | Fair-play: no reveal before it is discoverable / no early leaks | R | **FAIL** | AW-001..AW-005 |
| H10 | 4–5 h first-play length | — | NOT VERIFIED | Audit estimate 2–3.5 h (report §5.2) |

**Coverage H: 5 PASS, 2 PARTIAL of 10 → 60%**

## I. Content volume (§11)

| ID | Target | Actual | Method | Status |
|---|---|---|---|---|
| I1 | ~180 emails | 180 (30 threads × 6, uniform) | T, C | PARTIAL |
| I2 | ~400 messages, 7 threads | 404; 312 unique bodies; 2 template lines per 6 | C | PARTIAL |
| I3 | ~140 photos | 140; 13 unique captions | R | PARTIAL |
| I4 | Episodes 1–8 transcripts, 10 memos, 4 special recordings | Present; authored prose | C | PASS |
| I5 | ~25 notes | 25, authored | C | PASS |
| I6 | ~20 cached pages + ~150 history | 25 pages; 150 history entries cycle those pages | C | PASS |
| I7 | ~120 calendar events | 120; 7 unique titles | R | PARTIAL |
| I8 | Pulse data Dec 1–Feb 7 | Present, formulaic | C | PARTIAL |
| I9 | 70% ordinary life / 30% clues | Ordinary material exists, but UI flags clues (AW-006) | C | PARTIAL |
| I10 | No placeholders/TODO in player-visible text | T | PASS | Content test passes; UI strings spot-checked |

**Coverage I: 4 PASS, 6 PARTIAL of 10 → 70%**

## J. Accessibility (§4, §7)

| ID | Requirement | Method | Status |
|---|---|---|---|
| J1 | Reduce Motion shortens animations | C | PASS |
| J2 | Reduce Flashing removes flicker/CA/glitch | C | PASS |
| J3 | Text size 3 levels affects reading text | C, D | PASS |
| J4 | Transcript speed normal/fast/instant | C | PASS |
| J5 | Keyboard operability | C | PARTIAL (desktop icons reachable; many custom controls lack roles) |
| J6 | Contrast AA at all corruption levels | — | NOT VERIFIED |

**Coverage J: 4 PASS, 1 PARTIAL of 6 → 75%**

## K. Performance (§12)

| ID | Target | Method | Status | Evidence |
|---|---|---|---|---|
| K1 | Cold start < 3 s | D | NOT VERIFIED | Dev reports ~0.9 s |
| K2 | Idle CPU < 5 % | R | PASS | Renderer 0.48–0.56 %, GPU 0.62–0.65 % of one core over 10–15 s samples (`runtime-probe.json`) |
| K3 | 60 fps dragging with 8 windows | — | NOT VERIFIED | Not measured |
| K4 | Installer < 150 MB | R | PASS | 79 MB |

**Coverage K: 2 PASS of 4 → 50%**

## L. Tests required by §12

| ID | Required test | Present? | Status |
|---|---|---|---|
| L1 | Canon consistency across all content | Evidence-only check | PARTIAL |
| L2 | Reachability with tools & lockdown | No (store-level pin bypasses visibility) | FAIL |
| L3 | Deductions unique & wrong answers rejected | Yes | PASS |
| L4 | Password variants & near-misses | Yes | PASS |
| L5 | Spectrogram energy ≥ 10× | Yes | PASS |
| L6 | Save round-trip and corruption fallback | Yes | PASS |
| L7 | Endings via store; D needs all conditions | Yes | PASS |
| L8 | No placeholders | Yes | PASS |

**Coverage L: 6 PASS, 1 PARTIAL of 8 → 81%**

---

## Coverage summary

| Group | Coverage | Biggest gap |
|---|---|---|
| A Build/platform | 84 % | Packaged EXEs not independently re-verified |
| B Structure/data-driven | 29 % | No rule engine, dead filesystem module |
| C Art direction | 77 % | Repetitive photo scenes, partial chrome details |
| D Animation/VFX | 58 % | Set pieces simplified |
| E Audio | 68 % | Music is minimal loops; not listened to |
| F Core systems | 67 % | Window manager, chat choices, objectives |
| G Apps | 65 % | Many apps are thin views over shared lists |
| H Progression/endings | 60 % | Early story leaks; no reachability test |
| I Content | 70 % | Counts met by templating |
| J Accessibility | 75 % | Contrast unmeasured |
| K Performance | 50 % | fps/cold start unmeasured |
| L Tests | 81 % | No reachability test |
| **Unweighted mean** | **≈ 65 %** | |

---

## M. CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY

> **Shreya: stop here.**

| ID | Spec requirement | Status | Evidence / note |
|---|---|---|---|
| M1 | Canon passwords `01192024` (+variants), `WharfRow2009`, `REYES17LANTERN749` | PASS | `passwords.ts`, tests |
| M2 | Four TIDEPOOL fragments reachable without locked tools: outro spectrogram (REYES), IMG_0917 GPS …17 via native Info, first letters of Ep 1–7 (LANTERN), days.xlsx 749 | PASS | Waveline spectrogram button gated only by Ch ≥2; Snapshots Info always available; episode titles in canon; Tally |
| M3 | Ch 0 small talk produces E_MARCUS_WESTCOAST | PARTIAL | Pinnable from History even without asking (S-5) |
| M4 | Ch 2 slip E_MARCUS_SLIP sent during Ep 2 playback, easy to miss | PARTIAL | Sent only on full 300 s playback end; always pinnable from History |
| M5 | Ch 3 "first crack" choice with 9 s typing indicator and 2-minute silence | PARTIAL | Choice button present only in Ch 3; delay only, no typing indicator, no silence enforcement |
| M6 | Ch 4 "flag every audio file to me" choice sets `toldMarcusTruth` | FAIL | Not implemented |
| M7 | Ch 5 incident report: Tess → E0; Devan/Owen → forwarded + Notebook line; Marcus/Kessler → bounced | PARTIAL | Notebook line is a toast; "Marcus Dunleavy" option leaks and is forwarded |
| M8 | Ch 6 lockdown trigger (open 0388 notes OR pin Bangor 2010), 4-line capitals speech, tool greying every 90 s, LED 3 s | PARTIAL | Timer greying works; Bangor branch uses a different 1-line message; time placeholder always 9:00 AM |
| M9 | Ch 6 Marcus title-bar set piece letter by letter | PARTIAL | Static overlay with h1 "Afterword Assist — Marcus D." |
| M10 | Ch 4 Tess=Callie split-screen with scar highlight and doodles drawing stroke by stroke | PARTIAL | Static overlay with two identical portraits (same seed) and two doodles |
| M11 | Tess & age-progressed Callie share face shape and 1 px #E8A0A8 scar | PASS (by construction) | Both rendered with seed "Tess" → identical images; arguably *too* identical for an age progression |
| M12 | Dunleavy 2010 vs Marcus avatar share face shape, older, grey mustache | NOT VERIFIED | Different seeds ("Dunleavy", "Marcus"); `PLAYTEST_NOTES` claims shared features; not visually checked |
| M13 | Doorbell 1:09 frame shows steel watch with mint dial; keynote page shows same watch | PARTIAL | Doorbell uses CSS `.watch-dial` over rain scene; keynote is text in Driftwood rather than a Reel video |
| M14 | READ_ME_LISTENER + tidepool shortcut appear 20 s into Ch 7 with chime and 10 s silence | PASS | `store.ts:345-349`, `StoryEffects.tsx:19-20` |
| M15 | Wipe 5:00 countdown; deletes everything except T: and Drafts; batches visible in Explorer | PARTIAL | Content filtered by hash batch every 20 s; icons removed; no visible per-window vanish animation |
| M16 | Owen send requires testimony attachment; Wren-voice refusal | PASS | `chooseEnding`, Postbox; refusal is a toast + blip, not a dialog |
| M17 | Ending D: priyaNotesFound===3 + killedOwnAfterglow + Owen with testimony; This Device via 5 Aftie clicks in Ch 7 | PASS | Code + tests; secret tab opens a window (not a console tab) |
| M18 | Priya notes counter "Priya: n/3" in Notebook | PASS | `Notebook.tsx:17` |
| M19 | E0 "Return to Chapter 5" reloads Ch 5 autosave | PASS (with AW-012 caveat) | `App.tsx:593-602` |
| M20 | Ending C: Marcus chat shows typing then closes itself; Episode 9 in Reel with Callie blips; music "The Lantern" | PARTIAL | Episode 9 is text cards with blips, not a Reel scene; chat-closing beat missing |
| M21 | Ending A: Marcus line + $500 toast, news cards, flaggedDevan line, final LED shot, red lantern credits | PARTIAL | LED shown first instead of last |
| M22 | dossier.pdf 6 pages incl. "they never check Drafts" | PASS (code) | `library.ts` dossier body uses `\f` page breaks |
| M23 | Hearth lock log exact six lines | PASS | Values correct; hard-coded in component |
