# AFTERWORD — Independent bug register v3

November 8, 2026 (America/New_York). Independent auditor: Codex. Commit `3b951c68ecbcbe2728cfad6a235c4e7d647808e6`. Game code unchanged.

Sections 1-4 are spoiler-free. Section 5 is a private evidence index. “Fixed” refers to the reported defect; remaining human validation and architecture maintenance are listed separately.

## 1. Disposition

**AW-001 through AW-056: 56 fixed, 0 partial, 0 unfixed.** All nine remaining v2 findings are closed by inspected current code and fresh checks. No new gameplay blocker or early story disclosure was reproduced.

## 2. Every prior defect

| ID | Disposition | Component/mechanic | Current evidence |
|---|---|---|---|
| AW-001 | FIXED | Notebook reveal model | `src/content/people.ts`; leaks; live chapter-start crawl. |
| AW-002 | FIXED | Browser attachment picker | `src/engine/os/AttachPicker.tsx`; leaks; unmounted-drive negative scan. |
| AW-003 | FIXED | Mail draft reveal and attachments | `src/apps/Postbox/Postbox.tsx`; leaks; chapter-start content dumps. |
| AW-004 | FIXED | Incident Report known-person list | `src/apps/AppRouter.tsx`; leaks; probe chapter 5. |
| AW-005 | FIXED | Delivered chat evidence only | `src/engine/state/store.ts`; pinning; live Chat; route runs. |
| AW-006 | FIXED | Evidence and ordinary markup | `src/apps/Relay/Relay.tsx`; evidence-markup; independent 16-state reader comparison. |
| AW-007 | FIXED | Chapter Select state and save isolation | `src/engine/state/startAtChapter.ts`; start-at-chapter; live shell checks. |
| AW-008 | FIXED | Timezone-independent dates | `src/content/dates.ts`; timezone; Linux TZ jobs green at audited commit. |
| AW-009 | FIXED | Persistent window geometry | `src/engine/os/WindowManager.tsx`; window probe; test:windows. |
| AW-010 | FIXED | Window placement and edge resize | `src/engine/os/windowGeometry.ts`; os-feel; test:windows. |
| AW-011 | FIXED | External navigation and file-drop guards | `electron/navigation.ts`; navigation; live shell checks. |
| AW-012 | FIXED | Isolated gallery replay | `src/apps/Endings/EndingSequence.tsx`; live shell replay/save checks. |
| AW-013 | FIXED | Window and root error boundaries | `src/engine/os/ErrorBoundary.tsx`; error-boundary; source wiring in main and WindowManager. |
| AW-014 | FIXED | Recycle Bin restoration and readable contents | src/content/recycle.ts, seasonTwo.ts; recycle-content suite; independent 312/312 references and real text-reader capture; restored rows leave bin. |
| AW-015 | FIXED | Unique photo captions and EXIF | `src/content/photoCollection.ts`; repetition; environment; inspected contact sheets. |
| AW-016 | FIXED | Authored message threads and timing | `src/content/relayThreads.ts`; repetition; content inventory; live Relay. |
| AW-017 | FIXED | Mail variety, folders and voice | `src/content/mailThreads.ts`; repetition; content inventory; live Postbox. |
| AW-018 | FIXED | Calendar event variety | `src/content/calendarCollection.ts`; repetition; environment calendar interaction. |
| AW-019 | FIXED | Health charts and replay | `src/apps/Pulse/Pulse.tsx`; fidelity; route C replay and title checks. |
| AW-020 | FIXED | Smart-home scrubber and chronological data | `src/apps/HearthHome/HearthHome.tsx`; fidelity; route C fast-crossing check. |
| AW-021 | FIXED | Live task completion counters | `src/content/chapters/taskLists.ts`; fidelity; rule tests; five live routes. |
| AW-022 | FIXED | Contextual one-time chat and pacing | `src/engine/systems/chatPacer.ts`; chat; rules; live chapter-start Chat. |
| AW-023 | FIXED | Declarative story engine | `src/engine/systems/rules.ts`; rules; story-logic; chapter tables inspected. |
| AW-024 | FIXED | Boot, onboarding and generated portrait | `src/engine/os/BootSequence.tsx`; boot; live probe; first-desktop capture. |
| AW-025 | FIXED | Set pieces and deletion across app views | src/content/index.ts/visibility.ts; wipe-views suite and fresh environment 44 samples; independent audio rows 2 actual / 2 expected at 60 seconds remaining. |
| AW-026 | FIXED | Per-file waveform and transcript highlight | `src/apps/Waveline/Waveline.tsx`; fidelity; live Waveline; route C. |
| AW-027 | FIXED | Exact cached-address matching | `src/content/media.ts`; fidelity; negative browser probe. |
| AW-028 | FIXED | Unique filenames | `src/content/audio.ts`; fidelity duplicate-name check; content inventory. |
| AW-029 | FIXED | Canonical filesystem paths and content | src/content/filesystem.ts; filesystem-paths suite; independent canonical research filename lookup found=true. |
| AW-030 | FIXED | Hidden-files permission gate | `src/content/visibility.ts`; reachability; os-feel; source gate. |
| AW-031 | FIXED | Runtime clock substitution | `src/content/chat/ch6.ts`; fidelity; shared routine and clock source. |
| AW-032 | FIXED | Shared permission-change routine | `src/content/chapters/ch6.ts`; fidelity; rules; tool-lock events. |
| AW-033 | FIXED | Portal shortcut/window isolation | `src/engine/os/shortcuts.ts`; shortcuts; live shell checks. |
| AW-034 | FIXED | Focused input and per-app search shortcuts | `src/engine/os/shortcuts.ts`; shortcuts; live shell checks. |
| AW-035 | FIXED | Oldest unfocused window eviction and toast | `src/engine/os/windowGeometry.ts`; os-feel; test:windows. |
| AW-036 | FIXED | Tray icons and weekday | `src/engine/os/Taskbar.tsx`; shell-components; inspected first desktop. |
| AW-037 | FIXED | Custom calendar month picker | `src/apps/Calendar/Calendar.tsx`; environment month navigation; live Calendar. |
| AW-038 | FIXED | Consistent sheet day convention | `src/apps/Tally/Tally.tsx`; fidelity; sheet/evidence comparison against canon. |
| AW-039 | FIXED | Dynamic saved-frame counter | `src/apps/HearthHome/HearthHome.tsx`; fidelity; live smart-home view. |
| AW-040 | FIXED | Completed-run Continue behavior | `src/engine/state/store.ts`; investigation; live shell/endings. |
| AW-041 | FIXED | New-assignment overwrite confirmation | `src/App.tsx`; live shell confirmation/save checks. |
| AW-042 | FIXED | Previously dead filesystem and device data | `src/content/filesystem.ts`; source imports; environment/filesystem runtime. |
| AW-043 | FIXED | Persistent hint tiers | `src/engine/systems/hints.ts`; shell-components; saves and hint source. |
| AW-044 | FIXED | Persistent no-hint badges | `src/engine/state/store.ts`; fidelity; migration/save source. |
| AW-045 | FIXED | Application code splitting | `src/apps/AppRouter.tsx`; fresh production build; separate application chunks. |
| AW-046 | FIXED | Desktop icon allocation | `src/engine/os/iconGrid.ts`; os-feel; test:windows desktop layout. |
| AW-047 | FIXED | Initial window clear of desktop icons | `src/engine/os/windowGeometry.ts`; test:windows two display sizes; first desktop inspected. |
| AW-048 | FIXED | Photo composition variety | `src/engine/procedural/photoPainter.ts`; repetition rendered-pixel checks; environment contact sheets. |
| AW-049 | FIXED | Custom cursors | `src/engine/os/cursors.ts`; vfx; packaged high-corruption frame measurements. |
| AW-050 | FIXED | Minimize, close and drag animations | `src/engine/os/WindowManager.tsx`; test:windows; source motion variants. |
| AW-051 | FIXED | Keyboard pinning | ContextMenu.tsx / keyboard.ts; fresh real-key suite: 34 surfaces, 31 confirmed pins, 3 menu-only, 43/43 checks; one roving stop per message list. |
| AW-052 | FIXED | Video and voicemail playback | media.ts, Reel, Relay VoiceMessage and Driftwood; environment playback checks; independent cached clip opens/scrubs in Reel with a visually inspected frame. |
| AW-053 | FIXED | Application controls | Calendar week view, Corkboard pan, System Log filter and Driftwood tabs independently inspected; fresh environment, route and unit checks pass. |
| AW-054 | FIXED | Tool-unlock autosave | store.ts checkpointUnlock; independent IPC spy records one immediate unlock save; seven autosave tests pass; save isolation checks rerun. |
| AW-055 | FIXED | Recording speaker selection | media.ts transcriptVoices / TypedTranscript; independent 1,133 label selections and 24,256 silent-character checks pass; audio renders pass. |
| AW-056 | FIXED | Reduce Motion | Glitch.tsx / effects.ts / global.css / WindowManager; real reduced-motion variants and finite <=80-ms animation checks pass. |

## 3. New finding

### AW-057 — Stale release checksum manifest (P3; NOT FIXED)

`release/SHA256SUMS.txt:1` and `:2` still contain the previous artifact hashes. Both current EXEs fail comparison against that manifest. Current sizes are 79,141,089 and 78,933,424 bytes. Independent SHA-256 computation and complete installed-archive comparison are in `test-results/verification.json`.

The installed archive's 38 production files match the fresh production build exactly, with no missing or extra production files. Installer launch, installed route C and portable launch pass. This is a release-publication integrity problem; it does not obstruct a blind local playthrough of these verified files.

Re-run **Session 11 step 3 / roadmap 4.3 checksum publication only**: regenerate SHA256SUMS from the final two EXEs and verify both lines. No game code change is needed. Audit scope leaves the EXEs and manifest untouched.

## 4. Validation and maintenance, distinct from build failures

- **A22 / 4.3 human environment validation:** clean second Windows machine, Windows 10 and separate standard account.
- **E11 / 4.7 / H10 human validation:** listening, blind playtime, pacing and difficulty.
- **4.5 technical verification:** no fresh independent two-hour memory soak in v3; no memory-leak claim or pass is made.
- **4.4 stronger environment/network verification:** the passing test inventories socket tables at 1 Hz; no packet capture or physical disconnect, and UDP datagram peers are not observable there.
- **B1/B2 maintenance:** residual case/sheet display prose remains inline; the rule engine and new log/media data separation are functional. This is not a newly reproduced gameplay defect.

## 5. CONFIDENTIAL — evidence index

Stop here if playing blind. Captured text, metadata, profiles, current chat choices, video content, screenshots and reproduction details are confined to `audit/screenshots/SPOILERS/session-v3/`. This public register repeats no story details or solutions.
