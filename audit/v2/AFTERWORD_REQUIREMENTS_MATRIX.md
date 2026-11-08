# AFTERWORD — Requirements traceability re-audit

Audit date: November 7, 2026 (America/New_York). Commit: `0459d9554ec5d49bd1baa95e0109ebd3de03cdb6`. Independent auditor: Codex. Game code unchanged.

All original row IDs are retained. A-L are spoiler-free. M uses neutral labels only and points to private captures. C = independently inspected source; T = freshly run test; R = fresh runtime; V = image visually inspected. No result is credited solely from Sessions 1-11 reports.

Coverage = (PASS + ACCEPTABLE DEVIATION + 0.5 × PARTIAL) / all rows. NOT VERIFIED scores zero. These numbers measure verified specification coverage, not quality or playtime. A partial row means at least one requirement remains unmet or unverified.

## A. Build/platform

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| A1 | Electron + Vite + React 18 + TS strict | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A2 | Electron 31+, Node 20 LTS | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A3 | Zustand with IPC persist adapter (not localStorage) | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A4 | Framer Motion; no UI kit | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A5 | Fonts bundled from @fontsource (5 families) | PASS | C,R | src/main.tsx local font imports; procedural art/audio modules; build assets; live app |
| A6 | `npm run dist:win` → NSIS + portable x64 | PASS | C,R | existing installer and portable EXEs independently launched; package hashes recorded; installer 79,113,960 bytes |
| A7 | `npm run dev` works | PASS | R | node scripts/dev-check.cjs: Vite and Electron start with temporary profile; .scratch/session12/dev.log |
| A8 | `build` = tsc + vite build | PASS | R | npm run build; .scratch/session12/build.log |
| A9 | `test` = vitest | PASS | R,T | npm test: 452/452, 29 files; private unit log |
| A10 | `predist` generates icon via `make-icon.ts` | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A11 | electron-builder config (appId, productName, nsis options, asar, files) | PASS | C,T | package.json; tsconfig.json; .nvmrc; fresh build and unit suite |
| A12 | GitHub Actions Windows workflow | PASS | C,R | three workflows inspected; GitHub Actions API confirms Tests, UI routes and Windows builds success at audited SHA |
| A13 | README: dev, build, saves, debug shortcut, spoiler-free blurb, SmartScreen note | PASS | C | README.md development/build/save/debug/SmartScreen sections inspected |
| A14 | Fully offline, no network at runtime | PASS | C,R | electron/navigation.ts; packaged 10-minute TCP/UDP socket sampling; .scratch/session12/offline.log; not a packet capture |
| A15 | No external art/audio files | PASS | C,R | src/main.tsx local font imports; procedural art/audio modules; build assets; live app |
| A16 | Installer < 150 MB | PASS | C,R | existing installer and portable EXEs independently launched; package hashes recorded; installer 79,113,960 bytes |
| A17 | Window 1600×900, min 1280×720, `#1a1424`, show on ready | PASS | C,R | electron/main.ts BrowserWindow options; live probe window-size record |
| A18 | contextIsolation, no nodeIntegration, sandbox, minimal preload API | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A19 | Atomic saves to userData/saves | PASS | C,T,R | electron/main.ts, preload.ts, atomicRename.ts; saves, crash-log, atomic-rename tests; test:ipc |
| A20 | F11 fullscreen; Alt+F4 → in-game confirm | PASS | C,R | electron/main.ts key/close handlers; test:shell fullscreen and quit checks |
| A21 | 1280×720 logical stage, uniform scale, letterboxed | PASS | C,R,V | App.tsx stage scaling; test:windows two display sizes; first-desktop capture |
| A22 | Packaged app launches on Win10/11 x64 | PARTIAL | R | installed build and portable launch on this Windows 11 host; clean Windows 10 and separate standard-user account not tested |

Coverage A: **97.73%**, 22 rows.

## B. Structure/data

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| B1 | All canon values in `content/canon.ts` | PARTIAL | C | Processes.tsx System Log, AppRouter.tsx, Tally.tsx retain story/data strings; canon scanner catches patterns but is not semantic proof |
| B2 | Engine separated from content | PARTIAL | C | Processes.tsx System Log, AppRouter.tsx, Tally.tsx retain story/data strings; canon scanner catches patterns but is not semantic proof |
| B3 | `content/chapters/ch0..ch7.ts` rule files | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B4 | `content/chat/chN.ts` supervisor scripts | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B5 | `filesystem.ts` virtual tree with `visibleWhen` | PARTIAL | C,T,R | content/filesystem.ts and visibility.ts; os-feel/reachability; live explorer; AW-029 remains |
| B6 | Trigger bus with declarative when/if/do rules and listed actions | PASS | C,T,R | content/chapters/ch0..ch7.ts, content/chat/ch0..ch7.ts; rules, chat, story-logic tests; live route progression |
| B7 | `engine/` folders (os, audio, vfx, state, systems, sprites, procedural) | PASS | C,T | engine/os shell components, systems/chatPacer.ts, hints.ts, clock.ts; shell-components tests |

Coverage B: **78.57%**, 7 rows.

## C. Art direction

| ID | Requirement | Status | Method | Fresh evidence / limitation |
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
| C22 | Text meets WCAG AA at every corruption level | PARTIAL | T,R | test:a11y: 5,118 sampled text pairs, zero failures; normal minimum 4.68:1, large 3.81:1. Only initial views covered; no claim of every reader/menu state |

Coverage C: **97.73%**, 22 rows.

## D. Animation/VFX

| ID | Requirement | Status | Method | Fresh evidence / limitation |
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
| D16 | Set pieces 2-8 | PARTIAL | C,T,R | setpieces.ts, StoryEffects.tsx, Pieces.tsx; route C health/scrubber checks; AW-025 wipe exception independently reproduced |
| D17 | Set piece 9: wipe stops 97%, windows close, tide/dawn 20 s | PASS | C,T,R | endingSteps.ts, EndingSequence.tsx, DawnWallpaper; fidelity/vfx tests; all five epilogues verified |
| D18 | Credits on bruise with Aftie lantern color by ending | PASS | C,T,R | endingSteps.ts, EndingSequence.tsx, DawnWallpaper; fidelity/vfx tests; all five epilogues verified |
| D19 | Reduce Motion & Reduce Flashing variants | PARTIAL | C,T,R | effects.ts glitchBurst Reduce Motion variant explicitly unchanged; Glitch.tsx only consults reduceFlashing; AW-056 |

Coverage D: **94.74%**, 19 rows.

## E. Audio

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| E1 | One AudioContext started on first click; 5 buses → compressor → master | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E2 | Volume sliders persisted | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E3 | `duck()` and tension parameter | PASS | C,T,R | AudioEngine.ts/mix.ts; audio-mix tests; real offline graph render and settings checks |
| E4 | All SFX recipes | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E5 | 7 procedural music tracks with specified feel | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E6 | Track crossfade, silences at specified beats | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E7 | Ambience: room tone, fan, birds, rain, foghorn | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E8 | Character voice blips per syllable while transcripts type | PARTIAL | C,R | Waveline.tsx uses profile.voice for the whole line; media.ts defaults recordings to one voice; AW-055 |
| E9 | Lantern Night field recording incl. 4:11 laugh | PASS | C,T,R | sfx.ts/music.ts/ambience.ts/synth.ts; audio-mix suite; test:audio real OfflineAudioContext checks all pass |
| E10 | Real spectrogram puzzle (48 kHz, STFT 2048/Hann/512) | PASS | C,T,R | spectrogram.ts STFT constants and energy test; five routes exercise the view |
| E11 | Subjective audio quality and balance | NOT VERIFIED | — | No human listening; objective signal levels do not establish subjective sound quality |

Coverage E: **86.36%**, 11 rows.

## F. Core systems

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| F1 | Main menu: Continue/New/Load(3)/Settings/Endings/Chapter Select/Quit | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F2 | Load slots show chapter, playtime, date, wallpaper thumbnail | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F3 | Content warning on first New Game | PASS | C,R,V | App.tsx; live portal/probe; shell tests and load-slot source |
| F4 | Window manager: open/focus/drag/resize/min/max/close, dbl-click max | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| F5 | Max 12 windows with toast; app reuse; file viewers max 6 | PASS | C,T,R | WindowManager.tsx/windowGeometry.ts; test:windows geometry, resizing, lifecycle and eviction checks |
| F6 | Start menu: programs, documents, search, settings, shut down | PASS | C,T,R | StartMenu.tsx recent Documents and search; live chapter inventories; shell/os-feel tests |
| F7 | Context menu everywhere (Open, Pin, Properties, Tag, Copy) | PARTIAL | C,T,R | ContextMenu.tsx and shortcuts.ts; shell shortcuts pass; independent message focus audit finds no keyboard pin targets (AW-051) |
| F8 | Keyboard: Tab, Enter, Esc, Ctrl+F, Ctrl+N | PARTIAL | C,T,R | ContextMenu.tsx and shortcuts.ts; shell shortcuts pass; independent message focus audit finds no keyboard pin targets (AW-051) |
| F9 | Virtual filesystem with gating and Recycle Bin restore | PARTIAL | C,T,R | filesystem.ts, recycle.ts, MyFiles.tsx; real restore state works; 296 manifest entries have no readable contents (AW-014/029) |
| F10 | Game state fields incl. `choices` | PASS | C,T | store.ts GameData and chapter rules; choice flags and persisted fields in investigation/start-at-chapter tests |
| F11 | Autosave on chapter change, deduction, tool unlock, every 120 s | PARTIAL | C,R | store.ts unlockTool executor and no-op persist setItem; independent IPC spy: 0 saves on unlock, 1 on explicit save (AW-054) |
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

Coverage F: **90.48%**, 21 rows.

## G. Applications

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| G1 | My Files | PARTIAL | C,T,R | src/apps/MyFiles/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G2 | Recycle Bin | PARTIAL | C,T,R | src/apps/MyFiles/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G3 | Postbox | PASS | C,T,R | src/apps/Postbox/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G4 | Relay | PARTIAL | C,T,R | src/apps/Relay/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G5 | Snapshots | PASS | C,T,R | src/apps/Snapshots/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G6 | Waveline | PARTIAL | C,T,R | src/apps/Waveline/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G7 | Notes (+ locked note) | PASS | C,T,R | src/apps/Notes/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G8 | Driftwood | PARTIAL | C,T,R | src/apps/Driftwood/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G9 | Hearth Home | PASS | C,T,R | src/apps/HearthHome/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G10 | Pulse | PASS | C,T,R | src/apps/Pulse/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G11 | Corkboard | PARTIAL | C,T,R | src/apps/Corkboard/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G12 | Calendar (+ shared layer) | PARTIAL | C,T,R | src/apps/Calendar/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G13 | MedDrop | PASS | C,T,R | src/apps/MedDrop/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G14 | Lockbox | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G15 | Tally | PASS | C,T,R | src/apps/Tally/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G16 | Reel | PARTIAL | C,T,R | src/apps/Reel/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G17 | encrypted volume mount | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G18 | PDF viewer | PASS | C,T,R | src/apps/PDF/; relevant fidelity/environment tests; live chapter-start crawl; app exceptions cross-referenced in bug register |
| G19 | Console tools (Catalog, Tag, Close Account, Vault Hint, Recovery, Metadata, Process & Log, Show Hidden, Decryptor, Incident Report, Console Settings, secret tab) | PASS | C,T,R | AppRouter.tsx and ExecutorConsole.tsx tool dispatch; password/ending tests; all five routes exercise required controls |
| G20 | Process & Log Viewer tabs (Processes, Network, System Log) | PARTIAL | C,R | Processes.tsx: three tabs exist; System Log remains five static rows with no filter (AW-053) |

Coverage G: **77.50%**, 20 rows.

## H. Progression/endings

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| H1 | 8 chapters (0–7) reachable through normal play | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H2 | 2–4 deductions per chapter (1–6), exactly one solution each | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H3 | Tool unlock schedule per chapter | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H4 | Chapter transitions with corruption change and chapter card | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H5 | Five endings reachable with correct conditions | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H6 | Ending gallery + Chapter Select unlock | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H7 | Lockdown never blocks required evidence | PASS | C,T,R | investigation/fidelity/start-at-chapter/rules suites; all five freshly run UI routes and checkpoint/epilogue assertions; live shell replay isolation |
| H8 | Reachability test (evidence visible & obtainable with available tools per chapter) | PASS | C,T,R | reachability.test.ts uses real app visibility/tool functions and negative mutations; UI routes confirm required card interactions |
| H9 | Fair-play: no reveal before it is discoverable / no early leaks | PASS | C,T,R | leaks/evidence-markup suites; independent 16-state content crawl plus 8 live chapter starts; critical-token/mounted-file negative checks; no new early story disclosure found in this scope |
| H10 | 4–5 h first-play length | NOT VERIFIED | — | No blind human playthrough. Script duration cannot establish first-play length or difficulty |

Coverage H: **90.00%**, 10 rows.

## I. Content

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| I1 | ~180 emails | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I2 | ~400 messages, 7 threads | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I3 | ~140 photos | PASS | C,T,R,V | photos.ts/photoCollection.ts/photoPainter.ts; repetition pixel/caption checks; fresh environment contact sheets |
| I4 | Episodes 1–8 transcripts, 10 memos, 4 special recordings | PASS | C,T,R | audio.ts and library.ts transcript inventory; route playback; speaker dispatch tracked separately under E8 |
| I5 | ~25 notes | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I6 | ~20 cached pages + ~150 history | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I7 | ~120 calendar events | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I8 | Pulse data Dec 1–Feb 7 | PASS | C,T,R | content inventory; repetition.test.ts; authored mail/message/note/history/event tables; fresh environment checks; counts in audit report |
| I9 | 70% ordinary life / 30% clues | PARTIAL | C,T | Ordinary correspondence/captions are authored and no longer flagged as clues; no semantic word-by-word 70/30 classification was performed |
| I10 | No placeholders/TODO in player-visible text | PARTIAL | C,T,R | Literal placeholder/TODO tests pass, but generic unreadable restored-file cards remain (AW-014) |

Coverage I: **90.00%**, 10 rows.

## J. Accessibility

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| J1 | Reduce Motion shortens animations | PARTIAL | C,T,R | effects.ts glitchBurst Reduce Motion variant explicitly unchanged; Glitch.tsx only consults reduceFlashing; AW-056 |
| J2 | Reduce Flashing removes flicker/CA/glitch | PASS | C,T,R | Settings.tsx, TypedTranscript.tsx; settings persistence, effects CSS; shell/environment and live a11y checks |
| J3 | Text size 3 levels affects reading text | PASS | C,T,R | Settings.tsx; live text-size sweep 115/130 in 23 initial app/tool views; deeper reader states not exhaustive |
| J4 | Transcript speed normal/fast/instant | PASS | C,T,R | Settings.tsx, TypedTranscript.tsx; settings persistence, effects CSS; shell/environment and live a11y checks |
| J5 | Keyboard operability | PARTIAL | C,T,R | ContextMenu.tsx and shortcuts.ts; shell shortcuts pass; independent message focus audit finds no keyboard pin targets (AW-051) |
| J6 | Contrast AA at all corruption levels | PARTIAL | T,R | test:a11y: 5,118 sampled text pairs, zero failures; normal minimum 4.68:1, large 3.81:1. Only initial views covered; no claim of every reader/menu state |

Coverage J: **75.00%**, 6 rows.

## K. Performance

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| K1 | Cold start < 3 s | PASS | R | fresh packaged performance run: median cold start 515 ms; 9-window corruption-level CPU/frame results in .scratch/session12/perf/ |
| K2 | Idle CPU < 5 % | PASS | R | fresh packaged performance run: median cold start 515 ms; 9-window corruption-level CPU/frame results in .scratch/session12/perf/ |
| K3 | 60 fps dragging with 8 windows | PASS | R | test:windows mean FPS plus independent frame-interval drag sample; raw metrics in private audit captures. See performance results for p95 |
| K4 | Installer < 150 MB | PASS | C,R | existing installer and portable EXEs independently launched; package hashes recorded; installer 79,113,960 bytes |

Coverage K: **100.00%**, 4 rows.

## L. Tests

| ID | Requirement | Status | Method | Fresh evidence / limitation |
|---|---|---|---|---|
| L1 | Canon consistency across all content | PASS | C,T | canon-regression/canon-scan: scans exported content strings and UI lines; mutation tests detect wrong times; not a complete semantic theorem |
| L2 | Reachability with tools & lockdown | PASS | C,T,R | reachability.test.ts uses real app visibility/tool functions and negative mutations; UI routes confirm required card interactions |
| L3 | Deductions unique & wrong answers rejected | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L4 | Password variants & near-misses | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L5 | Spectrogram energy ≥ 10× | PASS | C,T,R | spectrogram.ts STFT constants and energy test; five routes exercise the view |
| L6 | Save round-trip and corruption fallback | PASS | C,T,R | saves.ts, electron/main.ts; corrupt-save/atomic rename tests; live shell and IPC checks |
| L7 | Endings via store; D needs all conditions | PASS | C,T,R | content, investigation, audio and fidelity suites; five fresh UI routes; correct/incorrect-answer and ending-condition checks |
| L8 | No placeholders | PARTIAL | C,T,R | Literal placeholder/TODO tests pass, but generic unreadable restored-file cards remain (AW-014) |

Coverage L: **93.75%**, 8 rows.

---

## M. CONFIDENTIAL — requirement index

Stop here if playing blind. Story-bearing evidence is stored only in the private capture folder. Labels below intentionally omit solutions and conditions.

| ID | Requirement | Status | Method | Fresh evidence / limitation |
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
| M13 | Cross-app visual-media comparison | PARTIAL | C,R | Driftwood renders text via EvidenceReader; no cached-video playback dispatch (AW-052); comparison remains text-supported |
| M14 | Set piece 7 timing | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M15 | Set piece 8 deletion scope | PARTIAL | C,T,R | Explorer and desktop deletion implemented; Waveline list retains 22/22 rows at 60 seconds remaining instead of 2 (AW-025) |
| M16 | Final send validation | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M17 | Additional ending prerequisites | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M18 | Notebook collection counter | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M19 | Checkpoint return | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M20 | Finale presentation | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M21 | Epilogue ordering | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M22 | Recovered multi-page document | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |
| M23 | Canonical device-log sequence | PASS | C,T,R | fidelity/chat/rules/investigation tests; corresponding chapter tables, media profiles or endingSteps.ts; five UI routes; private captures only |

Coverage M: **95.65%**, 23 rows.

A-L unweighted mean: **89.32%**. Row-weighted A-L: **90.31%**. M: **95.65%**. Original audit used the unweighted mean (about 65%).
