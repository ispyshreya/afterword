# AFTERWORD — Independent re-audit bug register

Audit date: November 7, 2026 (America/New_York). Commit: `0459d9554ec5d49bd1baa95e0109ebd3de03cdb6`. Independent auditor: Codex. Game code unchanged.

Sections 1-4 are spoiler-free. Section 5 points to confidential evidence without quoting it. “Fixed” applies to the original defect, not every requirement of that app. Passing project tests do not close findings outside their coverage.

## 1. Release assessment

**PLAYABLE WITH ISSUES.** No new launch failure or mouse-driven route softlock reproduced. Three original bugs remain partly fixed. Six additional gaps are recorded below.

## 2. Every original AW defect

| ID | Status | Component/mechanic | Independent evidence |
|---|---|---|---|
| AW-001 | FIXED | Notebook reveal model | `src/content/people.ts:313`; leaks; live chapter-start crawl. |
| AW-002 | FIXED | Browser attachment picker | `src/engine/os/AttachPicker.tsx`; leaks; unmounted-drive negative scan. |
| AW-003 | FIXED | Mail draft reveal and attachments | `src/apps/Postbox/Postbox.tsx:117`; leaks; chapter-start content dumps. |
| AW-004 | FIXED | Incident Report known-person list | `src/apps/AppRouter.tsx:635`; leaks; probe chapter 5. |
| AW-005 | FIXED | Delivered chat evidence only | `src/engine/state/store.ts:524`; pinning; live Chat; route runs. |
| AW-006 | FIXED | Evidence and ordinary markup | `src/apps/Relay/Relay.tsx:9`; evidence-markup; independent 16-state reader comparison. |
| AW-007 | FIXED | Chapter Select state and save isolation | `src/engine/state/startAtChapter.ts:47`; start-at-chapter; live shell checks. |
| AW-008 | FIXED | Timezone-independent dates | `src/content/dates.ts`; timezone; Linux TZ jobs green at audited commit. |
| AW-009 | FIXED | Persistent window geometry | `src/engine/os/WindowManager.tsx:85`; window probe; test:windows. |
| AW-010 | FIXED | Window placement and edge resize | `src/engine/os/windowGeometry.ts:104`; os-feel; test:windows. |
| AW-011 | FIXED | External navigation and file-drop guards | `electron/navigation.ts`; navigation; live shell checks. |
| AW-012 | FIXED | Isolated gallery replay | `src/apps/Endings/EndingSequence.tsx:68`; live shell replay/save checks. |
| AW-013 | FIXED | Window and root error boundaries | `src/engine/os/ErrorBoundary.tsx:53`; error-boundary; source wiring in main and WindowManager. |
| AW-014 | PARTIALLY FIXED | Recycle Bin restoration and readable contents | `src/content/recycle.ts:229`; independent manifest count; remaining-runtime restored-file reproduction. |
| AW-015 | FIXED | Unique photo captions and EXIF | `src/content/photoCollection.ts`; repetition; environment; inspected contact sheets. |
| AW-016 | FIXED | Authored message threads and timing | `src/content/relayThreads.ts`; repetition; content inventory; live Relay. |
| AW-017 | FIXED | Mail variety, folders and voice | `src/content/mailThreads.ts`; repetition; content inventory; live Postbox. |
| AW-018 | FIXED | Calendar event variety | `src/content/calendarCollection.ts`; repetition; environment calendar interaction. |
| AW-019 | FIXED | Health charts and replay | `src/apps/Pulse/Pulse.tsx:37`; fidelity; route C replay and title checks. |
| AW-020 | FIXED | Smart-home scrubber and chronological data | `src/apps/HearthHome/HearthHome.tsx:61`; fidelity; route C fast-crossing check. |
| AW-021 | FIXED | Live task completion counters | `src/content/chapters/taskLists.ts`; fidelity; rule tests; five live routes. |
| AW-022 | FIXED | Contextual one-time chat and pacing | `src/engine/systems/chatPacer.ts:49`; chat; rules; live chapter-start Chat. |
| AW-023 | FIXED | Declarative story engine | `src/engine/systems/rules.ts`; rules; story-logic; chapter tables inspected. |
| AW-024 | FIXED | Boot, onboarding and generated portrait | `src/engine/os/BootSequence.tsx:19`; boot; live probe; first-desktop capture. |
| AW-025 | PARTIALLY FIXED | Set pieces and deletion across app views | `src/apps/Waveline/Waveline.tsx:19`; vfx; five routes; independent wipe reproduction exposes remaining gap. |
| AW-026 | FIXED | Per-file waveform and transcript highlight | `src/apps/Waveline/Waveline.tsx:14`; fidelity; live Waveline; route C. |
| AW-027 | FIXED | Exact cached-address matching | `src/content/media.ts:97`; fidelity; negative browser probe. |
| AW-028 | FIXED | Unique filenames | `src/content/audio.ts:141`; fidelity duplicate-name check; content inventory. |
| AW-029 | PARTIALLY FIXED | Canonical filesystem paths and content | `src/content/filesystem.ts:75`; os-feel; source and filesystem inventory; missing canonical research-file entry. |
| AW-030 | FIXED | Hidden-files permission gate | `src/content/visibility.ts:48`; reachability; os-feel; source gate. |
| AW-031 | FIXED | Runtime clock substitution | `src/content/chat/ch6.ts`; fidelity; shared routine and clock source. |
| AW-032 | FIXED | Shared permission-change routine | `src/content/chapters/ch6.ts`; fidelity; rules; tool-lock events. |
| AW-033 | FIXED | Portal shortcut/window isolation | `src/engine/os/shortcuts.ts:33`; shortcuts; live shell checks. |
| AW-034 | FIXED | Focused input and per-app search shortcuts | `src/engine/os/shortcuts.ts:69`; shortcuts; live shell checks. |
| AW-035 | FIXED | Oldest unfocused window eviction and toast | `src/engine/os/windowGeometry.ts:131`; os-feel; test:windows. |
| AW-036 | FIXED | Tray icons and weekday | `src/engine/os/Taskbar.tsx:8`; shell-components; inspected first desktop. |
| AW-037 | FIXED | Custom calendar month picker | `src/apps/Calendar/Calendar.tsx:29`; environment month navigation; live Calendar. |
| AW-038 | FIXED | Consistent sheet day convention | `src/apps/Tally/Tally.tsx:1`; fidelity; sheet/evidence comparison against canon. |
| AW-039 | FIXED | Dynamic saved-frame counter | `src/apps/HearthHome/HearthHome.tsx:73`; fidelity; live smart-home view. |
| AW-040 | FIXED | Completed-run Continue behavior | `src/engine/state/store.ts:151`; investigation; live shell/endings. |
| AW-041 | FIXED | New-assignment overwrite confirmation | `src/App.tsx`; live shell confirmation/save checks. |
| AW-042 | FIXED | Previously dead filesystem and device data | `src/content/filesystem.ts:377`; source imports; environment/filesystem runtime. |
| AW-043 | FIXED | Persistent hint tiers | `src/engine/systems/hints.ts`; shell-components; saves and hint source. |
| AW-044 | FIXED | Persistent no-hint badges | `src/engine/state/store.ts:123`; fidelity; migration/save source. |
| AW-045 | FIXED | Application code splitting | `src/apps/AppRouter.tsx:25`; fresh production build; separate application chunks. |
| AW-046 | FIXED | Desktop icon allocation | `src/engine/os/iconGrid.ts:25`; os-feel; test:windows desktop layout. |
| AW-047 | FIXED | Initial window clear of desktop icons | `src/engine/os/windowGeometry.ts:63`; test:windows two display sizes; first desktop inspected. |
| AW-048 | FIXED | Photo composition variety | `src/engine/procedural/photoPainter.ts`; repetition rendered-pixel checks; environment contact sheets. |
| AW-049 | FIXED | Custom cursors | `src/engine/os/cursors.ts`; vfx; packaged high-corruption frame measurements. |
| AW-050 | FIXED | Minimize, close and drag animations | `src/engine/os/WindowManager.tsx:108`; test:windows; source motion variants. |

**Original IDs: 47 fixed, 3 partially fixed, 0 wholly unfixed.**

## 3. Remaining portions of original defects

- **AW-014:** restoration changes filesystem state, but 296/312 manifest entries have no content reference. A restored text file opens a generic no-preview card. Restored entries also stay in the bin with a Restored marker instead of leaving it, contrary to the virtual-filesystem spec. The marker makes the behavior clear, so the more serious problem is unreadable content.
- **AW-025:** Explorer deletions and desktop effects work, but Waveline omits wipe state when querying its list. At 60 seconds remaining, runtime shows all 22 audio rows; the visibility model expects two. The current recording remains readable. Other data-backed apps also need an explicit deletion-policy review.
- **AW-029:** the real nested tree is wired and navigable, but a canonical research-file path from section 11 has no filesystem node. It remains represented on another app surface. The restoration/content gap also prevents signing off the “every file has real content” requirement.

Private reproductions: `audit/screenshots/SPOILERS/session12/remaining/results.json`, `remaining/wipe-results.json`, and the filesystem inventories in `content/`. Story-specific path details remain inside those private captures.

## 4. Additional findings

### AW-051 — Keyboard pinning (P2, NOT FIXED)

Required message bubbles have no tab stop or keyboard alternative. Relay uses non-focusable divs and Chat uses non-focusable articles. Independent runtime: 200 Relay messages, zero focusable. The existing accessibility script enumerates controls and programmatically focuses them, so these targets are missed.

Evidence: `src/apps/Relay/Relay.tsx:22`. Re-run: Session 11 / 4.6; also Session 2 pinning surfaces.

### AW-052 — Cached video and voicemail playback (P2, NOT FIXED)

The cached-video page renders a document only; no playable video is dispatched. Reel selects only onboarding or the one mounted-drive video. Relay renders voicemail content as an ordinary text bubble without playback. Ordinary video files also lack video kind metadata.

Evidence: `src/apps/Reel/Reel.tsx:11`. Re-run: Session 5 / G4, G8, G16, M13.

### AW-053 — App navigation controls (P3, NOT FIXED)

Calendar provides month view only; Corkboard provides zoom and scrollbars but no drag-to-pan; the System Log is five hard-coded lines without a filter; the browser has no multi-page tabs. These controls are explicitly requested in BUILD_SPEC sections 7-8.

Evidence: `src/apps/Corkboard/Corkboard.tsx:43`. Re-run: Session 6 / G8, G11, G12, G20.

### AW-054 — Tool-unlock autosave (P3, NOT FIXED)

The unlockTool action changes state without saving. The persistence adapter setItem is intentionally empty. Independent IPC spy: tool granted, zero writes on unlock; explicit autosave produces one write. The next periodic save or a later save-producing action can cover it, but the required immediate checkpoint is absent.

Evidence: `src/engine/state/store.ts:333`. Re-run: Session 3 / F11; Session 4 action executor.

### AW-055 — Recording speaker selection (P3, NOT FIXED)

Waveline passes one fixed profile voice to the entire current line. audioProfile defaults recordings to the same voice, including multi-speaker transcripts and the archive recording that has a separately specified voice recipe. The voice synthesizer recipes exist; dispatch does not select speakers line by line.

Evidence: `src/content/media.ts:139`. Re-run: Session 10 / E8.

### AW-056 — Reduce Motion behavior (P2, NOT FIXED)

The effect catalogue explicitly leaves moving glitch strips unchanged under Reduce Motion; GlitchLayer reads Reduce Flashing but never Reduce Motion. This disagrees with the spec rule to shorten motion to 0-80 ms and remove movement/bounces. The separate Reduce Flashing switch does offer a gentle alternative.

Evidence: `src/engine/vfx/effects.ts:63`. Re-run: Session 9 / D19, J1.

## 5. CONFIDENTIAL — evidence index

Stop here if playing blind. No story prose is duplicated in this register. Raw chapter text, attributes, inventories, screenshots and reproduction details are stored only under `audit/screenshots/SPOILERS/session12/`. Do not copy those captures into public reports, tests, commits or chat.
