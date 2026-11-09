# AFTERWORD — Requirements traceability re-audit v3

November 8, 2026 (America/New_York). Independent auditor: Codex. Commit `3b951c68ecbcbe2728cfad6a235c4e7d647808e6`. Game code unchanged.

All 160 A-L and 23 M row IDs are retained. C = inspected current source; T = fresh tests; R = fresh runtime; V = inspected fresh image. Every row was reassessed using current source and fresh verification. Rows with unchanged evidence wording refer to checks rerun in v3, not copied report outcomes.

HUMAN VALIDATION rows are excluded from machine-verifiable coverage and are not build failures. The current-host portion of A22 passes; its clean second-machine portion remains human validation. PARTIAL marks maintenance coverage in B1/B2. ACCEPTABLE DEVIATION marks intentional contrast, wallpaper-pause or content-density choices.

Machine coverage = (PASS + ACCEPTABLE DEVIATION + 0.5 × PARTIAL) / machine-assessable rows. A-L mean **98.81%**; row-weighted **99.36%**. For comparison with v2's formula, retaining human rows in the denominator and A22's half-credit gives **97.03%**, versus v2 **89.32%**. Human validation is never added to the build-failure list.

## A. Build/platform

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| A1 | Electron + Vite + React 18 + TS strict | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A2 | Electron 31+, Node 20 LTS | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A3 | Zustand with IPC persist adapter (not localStorage) | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A4 | Framer Motion; no UI kit | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A5 | Fonts bundled from @fontsource (5 families) | PASS | C,R | src/main.tsx local font imports; procedural art/audio modules; build assets; live app |
| A6 | `npm run dist:win` → NSIS + portable x64 | PASS | C,T,R | Installer installed and launched with a temporary profile; installed route C and portable launcher pass; all 38 archive production files match fresh build. Separate checksum-manifest issue AW-057. |
| A7 | `npm run dev` works | PASS | C,T,R | Fresh dev-check with temporary profile; Vite and Electron launch; production output rebuilt afterwards. |
| A8 | `build` = tsc + vite build | PASS | R | npm run build; .scratch/session-v3/build-final.log |
| A9 | `test` = vitest | PASS | C,T,R | Fresh full suite: 624/624 passing, 42 files; no project test changed by this audit. |
| A10 | `predist` generates icon via `make-icon.ts` | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A11 | electron-builder config (appId, productName, nsis options, asar, files) | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A12 | GitHub Actions Windows workflow | PASS | C,T,R | Read-only Actions API at exact audited SHA: Tests, Windows builds, UI routes green; all seven route/probe/keyboard jobs successful. |
| A13 | README: dev, build, saves, debug shortcut, spoiler-free blurb, SmartScreen note | PASS | C | README.md development/build/save/debug/SmartScreen sections inspected |
| A14 | Fully offline, no network at runtime | PASS | C,T,R | Fresh isolated 10-minute installed-build socket inventory passes; raw log independently parsed; zero outbound endpoints. Package freshness established by full byte comparison before timestamp-only guard override. |
| A15 | No external art/audio files | PASS | C,R | src/main.tsx local font imports; procedural art/audio modules; build assets; live app |
| A16 | Installer < 150 MB | PASS | C,T,R | Current installer 79,141,089 bytes; portable 78,933,424 bytes; hashes independently computed. |
| A17 | Window 1600×900, min 1280×720, `#1a1424`, show on ready | PASS | C,R | electron/main.ts BrowserWindow options; live probe window-size record |
| A18 | contextIsolation, no nodeIntegration, sandbox, minimal preload API | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A19 | Atomic saves to userData/saves | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A20 | F11 fullscreen; Alt+F4 → in-game confirm | PASS | C,R | electron/main.ts key/close handlers; test:shell fullscreen and quit checks |
| A21 | 1280×720 logical stage, uniform scale, letterboxed | PASS | C,R,V | App.tsx stage scaling; test:windows two display sizes; first-desktop capture |
| A22 | Packaged app launches on Win10/11 x64 | HUMAN VALIDATION | R; human follow-up | Installed and portable builds launch on this Windows 11 host. Clean second machine, Windows 10 and separate standard account remain human environment validation; no build defect inferred. |

Machine coverage: **100.00%**.

## B. Structure/data

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| B1 | All canon values in `content/canon.ts` | PARTIAL | C,T,R | PARTIAL maintenance coverage: System Log now derives canonical values from content, but AppRouter case copy and Tally still contain some inline canonical display strings. |
| B2 | Engine separated from content | PARTIAL | C,T,R | PARTIAL maintenance coverage: chapter logic and new media/log data are separate; existing case/sheet display prose remains in components. No runtime regression reproduced. |
| B3 | `content/chapters/ch0..ch7.ts` rule files | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B4 | `content/chat/chN.ts` supervisor scripts | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B5 | `filesystem.ts` virtual tree with `visibleWhen` | PASS | C,T,R | Filesystem node now exists at the missing canonical research path; independent lookup and filesystem-paths tests pass; every restored manifest entry resolves to authored content. |
| B6 | Trigger bus with declarative when/if/do rules and listed actions | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B7 | `engine/` folders (os, audio, vfx, state, systems, sprites, procedural) | PASS | C,T | engine/os shell components, systems/chatPacer.ts, hints.ts, clock.ts; shell-components tests |

Machine coverage: **85.71%**.

## C. Art direction

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| C1 | Palette tokens as specified | ACCEPTABLE DEVIATION | C,T,R,V | tokens.css and window chrome; intentional contrast-driven token/title-text changes; contrast suite and live sweep |
| C2 | Bramble OS look: rounded chrome, ink outlines, pastel gradients | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C3 | Title bar 26 px gradient blush→lilac, inactive flat; 3 buttons | ACCEPTABLE DEVIATION | C,T,R,V | tokens.css and window chrome; intentional contrast-driven token/title-text changes; contrast suite and live sweep |
| C4 | Custom scrollbars, selection color, focus ring | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C5 | Typography roles (Pixelify, M PLUS, VT323, Silkscreen, Caveat) | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C6 | Text size setting 100/115/130 | PASS | C,T,R | Settings.tsx; live text-size sweep 115/130 in 23 initial app/tool views; deeper reader states not exhaustive |
| C7 | Explorer windows: Back/Forward/Up, address bar, folder tree w/ expand, Icons/Details, status bar | PASS | C,T,R | MyFiles.tsx; fsView; environment explorer checks and live app inventories |
| C8 | Procedural beach wallpaper, animated waves/sparkles/clouds | PASS | C,R,V | Wallpaper.tsx procedural painter; level-0/5 live captures; environment check |
| C9 | Wallpaper tide/time-of-day vary by corruption | PASS | C,R,V | Wallpaper.tsx procedural painter; level-0/5 live captures; environment check |
| C10 | Desktop icons 32×32 sprites, captions, dotted selection, double-click | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C11 | Taskbar: start shell, tabs, tray (wifi, volume, battery, Aftie, clock) | PASS | C,T,R,V | Taskbar.tsx; clock tests; first-desktop capture |
| C12 | Desktop sticky note in Caveat | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C13 | Executor Console design language, 380 px panel, collapsible | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C14 | Aftie mascot sprites incl. corrupted variants | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C15 | supervisor chat 320×420 docked bottom-right, bubbles, typing dots, avatar change in Ch 6 | PASS | C,T,R | windowGeometry.ts Chat 320x420 and placement; Chat.tsx typing pacer/persona; live chapters |
| C16 | PixelSprite string-array system with cached data URLs | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C17 | Full icon set 32×32 + 16×16; folder-tree icons | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C18 | Custom cursors (arrow, hand, I-beam, busy, drag; drip at level 4) | PASS | C,T,R | cursors.ts, vfx tests; packaged high-corruption cursor frames measured |
| C19 | 48×48 portrait generator for cast | PASS | C,T,R,V | portrait.ts, portraits.ts; fidelity/owner-portrait tests; freshly rendered portrait sheet visually inspected |
| C20 | ~140 procedural 160×120 photos, varied scene types, Polaroid + Caveat captions, EXIF | PASS | C,T,R,V | photos.ts/photoCollection.ts/photoPainter.ts; repetition pixel/caption checks; fresh environment contact sheets |
| C21 | Corruption levels 0–5 via `data-corruption` | PASS | C,R,V | global.css, PixelSprite.tsx, Desktop.tsx, ExecutorConsole.tsx; inspected first desktop and chapter-start screenshots |
| C22 | Text meets WCAG AA at every corruption level | PASS | C,T,R | Fresh expanded a11y sweep: 16,146 text pairs, zero contrast failures, 23 reader states and 7 menu states over levels 0-5; missing-state checks enabled. |

Machine coverage: **100.00%**.

## D. Animation/VFX

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| D1 | Window open spring from icon position | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| D2 | Close: scale/fade + pixel puff | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| D3 | Minimize flies to taskbar | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| D4 | Maximize animate bounds | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| D5 | Drag 1:1, settle bounce, keep 40 px visible | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| D6 | Icon hover/double-click squash; button hover/press | PASS | C,T,R | global.css/effects.css; StoryEffects.tsx, Pieces.tsx, ExecutorConsole.tsx; vfx suite; route captures |
| D7 | Start menu stagger; toast slide+wobble; chat bubble pop | PASS | C,T,R | global.css/effects.css; StoryEffects.tsx, Pieces.tsx, ExecutorConsole.tsx; vfx suite; route captures |
| D8 | Evidence-pinned flight, SOLVED stamp + confetti, wrong shake, tool tile flip | PASS | C,T,R | global.css/effects.css; StoryEffects.tsx, Pieces.tsx, ExecutorConsole.tsx; vfx suite; route captures |
| D9 | Wallpaper paused when covered >85% | ACCEPTABLE DEVIATION | C,R | App.tsx pauses wallpaper on maximize instead of geometric >85% coverage; packaged idle remains low |
| D10 | Rain at level 3+, lighthouse beam 4–5 | PASS | C,R,V | Wallpaper.tsx procedural painter; level-0/5 live captures; environment check |
| D11 | Vignette, grain, scanlines, flicker, chromatic aberration by level | PASS | C,T,R | Layers.tsx, Glitch.tsx, schedule.ts, StoryEffects.tsx; vfx timing/shape tests; route and chapter captures |
| D12 | Glitch bursts: sliced strips, RGB split, static | PASS | C,T,R | Layers.tsx, Glitch.tsx, schedule.ts, StoryEffects.tsx; vfx timing/shape tests; route and chapter captures |
| D13 | Icon drift at level 4+ | PASS | C,T,R | Layers.tsx, Glitch.tsx, schedule.ts, StoryEffects.tsx; vfx timing/shape tests; route and chapter captures |
| D14 | Webcam LED in bezel blinking at story beats | PASS | C,T,R | Layers.tsx, Glitch.tsx, schedule.ts, StoryEffects.tsx; vfx timing/shape tests; route and chapter captures |
| D15 | Set piece 1: boot sequence | PASS | C,T,R,V | BootSequence.tsx; boot suite; probe first boot; onboarding screenshot |
| D16 | Set pieces 2-8 | PASS | C,T,R | Fresh routes exercise progression and set pieces; independent wipe probe shows 2 expected audio rows at one minute remaining; environment checks 44 live batch-edge samples against shared visibility. |
| D17 | Set piece 9: wipe stops 97%, windows close, tide/dawn 20 s | PASS | C,T,R | endingSteps.ts, EndingSequence.tsx, DawnWallpaper; fidelity/vfx tests; all five epilogues verified |
| D18 | Credits on bruise with Aftie lantern color by ending | PASS | C,T,R | endingSteps.ts, EndingSequence.tsx, DawnWallpaper; fidelity/vfx tests; all five epilogues verified |
| D19 | Reduce Motion & Reduce Flashing variants | PASS | C,T,R | Fresh reduced-motion runtime checks: settings combinations select the right variant; menu/window animations <=80 ms and finite; source inspected for stationary variants. |

Machine coverage: **100.00%**.

## E. Audio

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| E1 | One AudioContext started on first click; 5 buses → compressor → master | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E2 | Volume sliders persisted | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E3 | `duck()` and tension parameter | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E4 | All SFX recipes | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E5 | 7 procedural music tracks with specified feel | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E6 | Track crossfade, silences at specified beats | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E7 | Ambience: room tone, fan, birds, rain, foghorn | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E8 | Character voice blips per syllable while transcripts type | PASS | C,T,R | Independent corpus check: 1,133 speaker-boundary selections and 24,256 silent stage-direction character positions, zero mismatches. TypedTranscript/Waveline/Reel/Relay wiring inspected; real offline mix renders pass. |
| E9 | Lantern Night field recording incl. 4:11 laugh | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E10 | Real spectrogram puzzle (48 kHz, STFT 2048/Hann/512) | PASS | C,T,R | spectrogram.ts STFT constants and energy test; five routes exercise the view |
| E11 | Subjective audio quality and balance | HUMAN VALIDATION | R; human follow-up | Human listening on speakers/headphones remains unassessed. Objective synthesis, dispatch and level checks pass; no subjective audio failure recorded. |

Machine coverage: **100.00%**.

## F. Core systems

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| F1 | Main menu: Continue/New/Load(3)/Settings/Endings/Chapter Select/Quit | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F2 | Load slots show chapter, playtime, date, wallpaper thumbnail | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F3 | Content warning on first New Game | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F4 | Window manager: open/focus/drag/resize/min/max/close, dbl-click max | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| F5 | Max 12 windows with toast; app reuse; file viewers max 6 | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| F6 | Start menu: programs, documents, search, settings, shut down | PASS | C,T,R | StartMenu.tsx recent Documents and search; live chapter inventories; shell/os-feel tests |
| F7 | Context menu everywhere (Open, Pin, Properties, Tag, Copy) | PASS | C,T,R | Shared ContextMenu keyboard/mouse paths inspected; fresh keyboard check pins from all 31 pinnable surfaces and checks three menu-only surfaces. |
| F8 | Keyboard: Tab, Enter, Esc, Ctrl+F, Ctrl+N | PASS | C,T,R | Real key-driven window focus, menu, reader, pin/unpin and deduction interactions pass; physical keyboard and screen-reader review remain human validation. |
| F9 | Virtual filesystem with gating and Recycle Bin restore | PASS | C,T,R | 312/312 manifest records resolve to typed authored content; restored rows leave bin; real reader sampled independently; canonical tree and save/reload tests pass. |
| F10 | Game state fields incl. `choices` | PASS | C,T | store.ts GameData and chapter rules; choice flags and persisted fields in investigation/start-at-chapter tests |
| F11 | Autosave on chapter change, deduction, tool unlock, every 120 s | PASS | C,T,R | Independent actual IPC spy: 1 write on tool unlock, 2 including later explicit save; seven autosave tests cover batching/re-grants/solve/select-slot isolation. |
| F12 | Objectives panel tracking supervisor's tasks | PASS | C,T,R | chapter tasks and currentObjectives/counter code; fidelity/rules/chat tests; five routes; per-chapter 360-second nudges |
| F13 | Search in Postbox, Relay, Files, Snapshots; logged to bus | PASS | C,T,R | useSearchReport.ts; app search inputs; rules tests; live route search interactions |
| F14 | Notebook: pinning, deductions, People, Timeline | PASS | C,T,R | Notebook.tsx, people.ts, pins.ts, hints.ts; leaks/pinning/investigation/fidelity tests; live routes and Notebook tabs |
| F15 | Deductions: all blanks, Solve, wrong shake + buzz, hint pulse after 3 | PASS | C,T,R | Notebook.tsx, people.ts, pins.ts, hints.ts; leaks/pinning/investigation/fidelity tests; live routes and Notebook tabs |
| F16 | Hints: 3 tiers per deduction, "without hints" badge | PASS | C,T,R | Notebook.tsx, people.ts, pins.ts, hints.ts; leaks/pinning/investigation/fidelity tests; live routes and Notebook tabs |
| F17 | Chat: typing delay 35 ms/char, choices 2–3 that set flags, style shift | PASS | C,T,R | chat/chN.ts, chatPacer.ts; chat/rules tests and chapter-start runtime log |
| F18 | supervisor 6-minute surface-task nudge Ch 0–4 | PASS | C,T,R | chapter tasks and currentObjectives/counter code; fidelity/rules/chat tests; five routes; per-chapter 360-second nudges |
| F19 | Settings (volumes, text size, transcript speed, motion, flashing, CRT, fullscreen, reset) persisted | PASS | C,T,R | Settings.tsx, TypedTranscript.tsx; settings persistence, effects CSS; shell/environment and live a11y checks |
| F20 | Debug menu (dev, or `--debug` in prod) with chapter jump, flags, corruption, tools, solve, endings, timers, trigger log | PASS | C,T,R | DebugPanel.tsx and production debug gate; probe debug jumps; portable reports debug=false |
| F21 | Saves: 3 slots, corrupted save falls back to previous | PASS | C,T,R | saves.ts, electron/main.ts; corrupt-save/atomic rename tests; live shell and IPC checks |

Machine coverage: **100.00%**.

## G. Applications

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| G1 | My Files | PASS | C,T,R | Fresh explorer/restore/media interactions; filesystem-paths and recycle-content suites; independent canonical-path lookup now true. |
| G2 | Recycle Bin | PASS | C,T,R | 312/312 authored bodies; no generic preview fallback; actual restored text reader captured; restored entries leave bin and state persists. |
| G3 | Postbox | PASS | C,T,R | src/apps/Postbox/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G4 | Relay | PASS | C,T,R | Fresh environment voice-message transport check; key-driven pinning; voice/ordinary evidence markup parity tests pass. |
| G5 | Snapshots | PASS | C,T,R | src/apps/Snapshots/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G6 | Waveline | PASS | C,T,R | Fresh wipe/model parity and restored-audio playback; transcript/waveform tests; corpus speaker dispatch checks; route spectrogram interactions. |
| G7 | Notes (+ locked note) | PASS | C,T,R | src/apps/Notes/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G8 | Driftwood | PASS | C,T,R | Fresh environment tab history/switch/close/limit checks; exact-address negative probe; cached clips open in Reel; independent clip frame captured. |
| G9 | Hearth Home | PASS | C,T,R | src/apps/HearthHome/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G10 | Pulse | PASS | C,T,R | src/apps/Pulse/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G11 | Corkboard | PASS | C,T,R | Fresh environment pans empty board and opens card; keyboard viewport and card pinning; zoom/pan source and tests inspected. |
| G12 | Calendar (+ shared layer) | PASS | C,T,R | Fresh environment week view, navigation, selection and shared calendar; month/week view tests and keyboard event pinning pass. |
| G13 | MedDrop | PASS | C,T,R | src/apps/MedDrop/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G14 | Lockbox | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G15 | Tally | PASS | C,T,R | src/apps/Tally/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G16 | Reel | PASS | C,T,R | Fresh ordinary video and cached clip play in Reel; video profiles and visibility gating inspected; independent cached-clip scrub/frame capture. |
| G17 | encrypted volume mount | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G18 | PDF viewer | PASS | C,T,R | src/apps/PDF/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G19 | Console tools (Catalog, Tag, Close Account, Vault Hint, Recovery, Metadata, Process & Log, Show Hidden, Decryptor, Incident Report, Console Settings, secret tab) | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G20 | Process & Log Viewer tabs (Processes, Network, System Log) | PASS | C,T,R | System Log content table now chapter/tool-gated and filterable; fresh route filter interaction and system-log tests pass. |

Machine coverage: **100.00%**.

## H. Progression/endings

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| H1 | 8 chapters (0–7) reachable through normal play | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H2 | 2–4 deductions per chapter (1–6), exactly one solution each | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H3 | Tool unlock schedule per chapter | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H4 | Chapter transitions with corruption change and chapter card | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H5 | Five endings reachable with correct conditions | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H6 | Ending gallery + Chapter Select unlock | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H7 | Lockdown never blocks required evidence | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H8 | Reachability test (evidence visible & obtainable with available tools per chapter) | PASS | C,T,R | reachability.test.ts uses real app visibility/tool functions and negative mutations; UI routes confirm required card interactions |
| H9 | Fair-play: no reveal before it is discoverable / no early leaks | PASS | C,T,R | Expanded 16-state corpus captures actual rendered content, visible video profiles, current choices, history, System Log and attributes; 263 live surfaces; mounted-file/future-name negative checks and markup parity pass. Arbitrary interactive histories are not exhaustively proven. |
| H10 | 4–5 h first-play length | HUMAN VALIDATION | R; human follow-up | Blind first-play pacing, difficulty and 4-5-hour target remain human validation; not a failing build check. |

Machine coverage: **100.00%**.

## I. Content

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| I1 | ~180 emails | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I2 | ~400 messages, 7 threads | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I3 | ~140 photos | PASS | C,T,R,V | photos.ts/photoCollection.ts/photoPainter.ts; repetition pixel/caption checks; fresh environment contact sheets |
| I4 | Episodes 1–8 transcripts, 10 memos, 4 special recordings | PASS | C,T,R | audio.ts and library.ts transcript inventory; route playback; speaker dispatch tracked separately under E8 |
| I5 | ~25 notes | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I6 | ~20 cached pages + ~150 history | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I7 | ~120 calendar events | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I8 | Pulse data Dec 1–Feb 7 | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I9 | 70% ordinary life / 30% clues | ACCEPTABLE DEVIATION | C,T,R | Authored ordinary material dominates the corpus and no evidence-only visual controls remain; exact semantic 70/30 ratio is an acceptable content-density deviation, not a literal record-count target. |
| I10 | No placeholders/TODO in player-visible text | PASS | C,T,R | Placeholder tests pass; all 312 restored files resolve to real typed content; chapter-gated indexing remains an intentional temporary reader state. |

Machine coverage: **100.00%**.

## J. Accessibility

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| J1 | Reduce Motion shortens animations | PASS | C,T,R | Fresh reduced-motion runtime checks pass; all sampled moving effects <=80 ms and finite; still 80-ms glitch tint, no strips in reduced-motion variants. |
| J2 | Reduce Flashing removes flicker/CA/glitch | PASS | C,T,R | Settings.tsx, TypedTranscript.tsx; settings persistence, effects CSS; shell/environment and live a11y checks |
| J3 | Text size 3 levels affects reading text | PASS | C,T,R | Settings.tsx; live text-size sweep 115/130 in 23 initial app/tool views; deeper reader states not exhaustive |
| J4 | Transcript speed normal/fast/instant | PASS | C,T,R | Settings.tsx, TypedTranscript.tsx; settings persistence, effects CSS; shell/environment and live a11y checks |
| J5 | Keyboard operability | PASS | C,T,R | Fresh real key-driven suite: 34 surfaces, 31 pins confirmed in Notebook, 3 menu-only, 43 checks; focus growth/removal/restore and deduction flows checked. |
| J6 | Contrast AA at all corruption levels | PASS | C,T,R | 16,146 text/background pairs over all corruption levels; zero failures, clipping, missing states or text-size issues; physical screen-reader/listening work is human validation. |

Machine coverage: **100.00%**.

## K. Performance

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| K1 | Cold start < 3 s | PASS | C,T,R | Fresh built-source cold-start median 517 ms (563/493/517); installed build also launched independently. |
| K2 | Idle CPU < 5 % | PASS | C,T,R | Fresh 9-window levels 0/4/5 idle samples; 2.37/2.36/2.68% of one core, p95 16.8 ms each, zero long tasks. |
| K3 | 60 fps dragging with 8 windows | PASS | C,T,R | Fresh window script mean 59.0 fps; independent 8-window sample about 60 mean fps, p95 frame interval 16.8 ms (59.52 fps), above 55 target. |
| K4 | Installer < 150 MB | PASS | C,T,R | Current installer 79,141,089 bytes, below 150 MB. |

Machine coverage: **100.00%**.

## L. Tests

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| L1 | Canon consistency across all content | PASS | C,T | canon-regression/canon-scan: scans exported content strings and UI lines; mutation tests detect wrong times; not a complete semantic theorem |
| L2 | Reachability with tools & lockdown | PASS | C,T,R | reachability.test.ts uses real app visibility/tool functions and negative mutations; UI routes confirm required card interactions |
| L3 | Deductions unique & wrong answers rejected | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L4 | Password variants & near-misses | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L5 | Spectrogram energy ≥ 10× | PASS | C,T,R | spectrogram.ts STFT constants and energy test; five routes exercise the view |
| L6 | Save round-trip and corruption fallback | PASS | C,T,R | saves.ts, electron/main.ts; corrupt-save/atomic rename tests; live shell and IPC checks |
| L7 | Endings via store; D needs all conditions | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L8 | No placeholders | PASS | C,T,R | Fresh literal-placeholder tests plus restored-file reader/content checks; generic unreadable restored-file fallback closed. |

Machine coverage: **100.00%**.

## M. CONFIDENTIAL — neutral requirement index

Stop here if playing blind. Exact strings and visual evidence are only in the private capture folder; this index uses neutral labels.

| ID | Requirement | Status | Method | Current independent evidence |
|---|---|---|---|---|
| M1 | Password validation and variants | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M2 | Final-puzzle reachability | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M3 | Early optional chat delivery | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M4 | Timed reactive chat delivery | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M5 | Extended typing and enforced pause | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M6 | Mid-game contextual choice | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M7 | Incident-report routing | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M8 | Shared permission-change sequence | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M9 | Set piece 5 | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M10 | Set piece 4 | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M11 | Portrait comparison 1 | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M12 | Portrait comparison 2 | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M13 | Cross-app visual-media comparison | PASS | C,T,R | Independent cached-page clip dispatched to Reel, scrubbed to comparison frame and inspected visually; media-playback tests and environment run pass. Private evidence only. |
| M14 | Set piece 7 timing | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M15 | Set piece 8 deletion scope | PASS | C,T,R | Shared deletion policy inspected across every listed app; independent audio list count/model match; 44 live batch-edge samples pass; pinned/drive exceptions retained. |
| M16 | Final send validation | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M17 | Additional ending prerequisites | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M18 | Notebook collection counter | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M19 | Checkpoint return | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M20 | Finale presentation | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M21 | Epilogue ordering | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M22 | Recovered multi-page document | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M23 | Canonical device-log sequence | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |

Machine coverage: **100.00%**.

Supplemental release checks, outside the original matrix denominator: **AW-057 checksum manifest FAIL**; **4.5 independent two-hour soak NOT VERIFIED**. These are explicitly tracked in the report and roadmap.
