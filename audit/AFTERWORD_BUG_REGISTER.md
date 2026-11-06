# AFTERWORD — Bug Register

Audit date: 2026-11-06 · Audited commit: `a4a25cd` (milestone 9) · Auditor: independent review (Claude Code)

> **Spoiler policy.** Sections 1–4 describe defects without story specifics. Every defect whose *details* would reveal the mystery is listed in Sections 1–4 by ID and impact only, and fully described in **Section 5 — CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY**. Shreya: stop reading at Section 5.

## Verification status legend

| Status | Meaning |
|---|---|
| **CONFIRMED-RUNTIME** | Reproduced in the running Electron build by the audit probe (`audit/scripts/probe.ts`); output in `audit/test-results/runtime-probe.json` |
| **CONFIRMED-CODE** | The code path is unambiguous; not exercised at runtime |
| **SUSPECTED** | Likely from code reading; depends on environment or behavior not exercised |

Difficulty: **S** (< 1 h), **M** (1–4 h), **L** (> 4 h).

---

## 1. P0 — Blockers

None found. The game launches, and the automated normal-UI route reached Ending C with zero renderer errors during this audit (`audit/test-results/ui-playthrough-C.log`). Caveat: that script knows every answer and is not a player.

---

## 2. P1 — Critical

### AW-001 · Story information shown in the Notebook **People** tab from the first minute
- **Component:** `src/apps/Notebook/Notebook.tsx:89-122`
- **Expected:** People cards appear and update as the player meets characters and learns facts (spec §7).
- **Actual:** The tab lists a fixed roster from `canon.names` filtered only by chapter; several cards carry relationship descriptions that the mystery is meant to make the player discover several chapters later.
- **Repro (verified):** New assignment → open Notebook → People. See `runtime-probe.json` → `peopleTabCh0`.
- **Fix:** Drive People cards from evidence/flags (a `revealWhen` condition per card and per description line). Never read `canon.names` directly in UI.
- **Difficulty:** M · **Status:** CONFIRMED-RUNTIME · Details: §5 S-1

### AW-002 · Endgame filenames visible on a page that is available from Chapter 0
- **Component:** `src/apps/Driftwood/Driftwood.tsx:129-173`; `src/content/library.ts` item `web_tips` (chapter 0)
- **Expected:** The cached press-tip page shows no knowledge of files that do not exist yet.
- **Actual:** The tip form lists three named attachments (disabled) from Chapter 0.
- **Repro (verified):** Ch 0 → Driftwood → bookmark *portlandtribune.com/tips*. See `tipsPageCh0`.
- **Fix:** Render attachment choices from the mounted drive's actual contents only when it is mounted; otherwise show a generic "Attach files…" button that opens an empty picker.
- **Difficulty:** S · **Status:** CONFIRMED-RUNTIME · Details: §5 S-2

### AW-003 · A draft email in Chapter 1 names a future file and implies a later revelation
- **Component:** `src/apps/Postbox/Postbox.tsx:105-140`; draft body in `src/content/evidence.ts` (`E_OWEN_DRAFT`)
- **Expected:** The draft is visible from Chapter 1 but only "becomes meaningful" later (spec §9 Ch 5).
- **Actual:** The composer shows a labelled attach button with the future file's name, and the draft body states something the player is meant to infer much later. A toolbar "Drafts" button also jumps straight to this exact message.
- **Repro (verified):** Debug jump to Ch 1 → Postbox → Drafts → open the only draft. See `owenDraftCh1`.
- **Fix:** Generic attach button + file picker; rewrite draft body to be neutral; make the toolbar button open the Drafts folder, not a specific message.
- **Difficulty:** S · **Status:** CONFIRMED-RUNTIME · Details: §5 S-3

### AW-004 · Incident Report person list includes names the player has not learned yet
- **Component:** `src/apps/AppRouter.tsx:484-503`
- **Expected:** "Dropdown of all known people" (spec §8).
- **Actual:** Lists every name in `canon.names`, including identities only revealed in later chapters.
- **Repro (verified):** Ch 5 → Console → Incident Report → open the dropdown. See `incidentReportPeopleCh5`.
- **Fix:** Build the list from People cards the player has unlocked (shares the fix for AW-001).
- **Difficulty:** S · **Status:** CONFIRMED-RUNTIME · Details: §5 S-4

### AW-005 · Chat "Review pinnable messages" exposes key clues regardless of whether they were ever sent
- **Component:** `src/apps/Chat/Chat.tsx:52-70, 142-144`
- **Expected:** Certain chat lines are easy to miss, and they are only pinnable from the actual chat log.
- **Actual:** A permanent button opens a "History" view listing exactly the chat messages that are evidence, labelled by chapter, each with a Pin button. One of them shows even if the trigger that sends it never fired (it is only sent if a 5-minute recording is played to the very end; `Waveline.tsx:64-72`).
- **Impact:** Turns two of the subtlest clues into a menu item; also lets the player pin a message that never appeared in the conversation.
- **Fix:** Remove the History filter view. Make each real chat bubble right-clickable → Pin. Send the delayed message on a reliable trigger (spec: during playback of a specific episode), not only on full playback completion.
- **Difficulty:** M · **Status:** CONFIRMED-CODE (button visible in `audit/screenshots/04-first-desktop-ch0.png`) · Details: §5 S-5

### AW-006 · Evidence is visually flagged everywhere, so investigation rarely requires judgment
- **Component:** `src/apps/AppRouter.tsx:30-110` (`EvidenceReader` pin button), `Relay.tsx:79-86`, `Snapshots.tsx:73-77`, `Tally.tsx:17`
- **Expected:** "Never put a clue in a file that exists only for that clue"; important material hides in plain sight (spec §11). Only Notebook menu greys out non-evidence.
- **Actual:** Every evidence item renders a prominent **+ Pin to Notebook** button that ordinary items do not have. In Relay, evidence messages render as full documents with headings while ordinary messages are plain bubbles. Tally has a toolbar button that pins the clue directly.
- **Impact:** The core "find what matters" loop is reduced to "open things until a Pin button appears."
- **Fix:** Remove inline pin buttons; pinning only via right-click/drag (as spec). Render evidence messages identically to ordinary ones. Consider allowing *any* item to be pinned (cards for non-evidence are simply not accepted by deductions) to remove the meta-signal entirely.
- **Difficulty:** M · **Status:** CONFIRMED-CODE + visible in screenshots

### AW-007 · Chapter Select destroys current progress and starts chapters in an inconsistent state
- **Component:** `src/App.tsx:506-540`
- **Expected:** Chapter Select (after any ending) starts a chapter with all prerequisite state set (spec §7, §7 debug).
- **Actual:** Calls `newGame()` immediately (no confirmation), so the in-memory run is replaced and the next autosave overwrites the player's real autosave. It sets tools/flags but **not** prior evidence, solved deductions, chat history or Marcus's chapter greeting (unlike the debug jump at `App.tsx:132-158`). It does not call `advance()`, so no autosave or chapter toast fires.
- **Impact:** Data loss; later chapters start with empty Notebook and a chat log missing earlier conversation.
- **Fix:** Confirmation dialog; share one `startAtChapter(i)` function with the debug jump that seeds evidence, deductions, chat log, flags and tools; write to a separate slot.
- **Difficulty:** M · **Status:** CONFIRMED-CODE

### AW-008 · Pulse app can crash the whole game in UTC+13/+14 time zones
- **Component:** `src/content/health.ts:11-15`, `src/apps/Pulse/Pulse.tsx:12`, no error boundary in `src/main.tsx`
- **Expected:** Content dates are timezone-independent.
- **Actual:** Health records are keyed by `new Date("…T12:00:00").toISOString().slice(0,10)`. When local noon is earlier than 00:00 UTC (New Zealand daylight time, Tonga, Samoa, Kiribati), every key shifts back one day, the default `"2026-02-07"` lookup returns `undefined`, and `record.resting` throws. With no React error boundary, the entire stage unmounts.
- **Same pattern elsewhere (date shift, no crash):** `emails.ts:399-408`, `messages.ts:471-505`, `calendar.ts:5-9,37-47`, `Tally.tsx:37-43`, `smarthome.ts:10-13` (dead code, but would shift dates in US Pacific time).
- **Fix:** Generate dates with pure string/UTC arithmetic (`Date.UTC`) or a tiny date helper; add a top-level error boundary.
- **Difficulty:** S · **Status:** SUSPECTED (logic-confirmed; Node on this host ignores `TZ`, so not reproduced)

---

## 3. P2 — Major

| ID | Component | Description | Expected | Actual / evidence | Fix | Diff. | Status |
|---|---|---|---|---|---|---|---|
| AW-009 | `src/engine/os/WindowManager.tsx:60-73, 105-112` | Dragged windows snap back to their default position | Windows stay where dropped | Position is written straight to the DOM; any re-render that changes the computed `left/top` (closing another window, minimize/restore, maximize/restore) resets it. Runtime: dragged to (479,242), jumped to (161,75) after another window closed. | Store `x,y,w,h` in window state | M | CONFIRMED-RUNTIME |
| AW-010 | `WindowManager.tsx:66-72` | All windows open in only 3 cascade positions at a fixed 760×552 | Spec: open from icon position, resize from edges (min 360×240) | Every 3rd window opens exactly on top of another. Resizing is only the browser-native CSS `resize: both` corner; no edge handles, no min size, size not persisted. | Window geometry in state; edge handles | M | CONFIRMED-RUNTIME |
| AW-011 | `electron/main.ts:8-18, 75-77` | Dropping a real file from Windows Explorer onto the game window probably navigates the app away from the game | Drops ignored except on game targets | `allowResource` permits every `file:` URL, and no global `dragover/drop` `preventDefault` exists, so Chromium's default "open dropped file" navigation is allowed. The menu bar is removed, so there is no way back except restarting. | Allow only the app's own `dist/index.html` origin path; add a global drop guard | S | SUSPECTED |
| AW-012 | `src/App.tsx:493-501, 593-602` | Endings gallery "Remember" on the false ending can discard the current run | Replay from the gallery is non-destructive | The replay sets `ending` on the live state. At the end, "Return to Chapter 5" loads the Chapter 5 checkpoint over the current run. "Remember" for other endings writes an autosave of the current state with ending cleared. | Gallery replay renders the ending sequence in isolation, without touching game state | S | CONFIRMED-CODE |
| AW-013 | `src/main.tsx` | No React error boundary | One faulty app should not black out the game | Any render exception in any app unmounts the whole stage | Error boundary per window + top-level fallback that offers "Return to portal (progress saved)" | S | CONFIRMED-CODE |
| AW-014 | `src/apps/MyFiles/MyFiles.tsx:55-64, 103-112, 162-173` | Recycle Bin padding and fake restore | 312 believable deleted items; Restore moves files back | 310 of 312 entries are duplicates of visible files titled "… · copy N". Restore/Restore All only set one global flag; nothing moves; bin contents never change. No "Original Location" column. Runtime: `recycleBinSample`. | Author a deleted-file manifest (real filenames/paths of the deleted season folder); per-item restore state | M | CONFIRMED-RUNTIME |
| AW-015 | `src/content/photos.ts:4-60` | Photos repeat the same 10 captions ~14 times each | ~140 varied photos with captions/EXIF | 137 generated photos share 10 captions; dates are algorithmic; the "Screenshots" album is missing; GPS is identical for all beach photos. Runtime: `snapshotsCaptionCounts`. | Author ~60–80 unique captions minimum; vary scenes/seeds; add Screenshots album | L | CONFIRMED-RUNTIME |
| AW-016 | `src/content/messages.ts:463-505` | Relay threads padded with canned closers | ~400 believable messages | Each 6-message block is 4 authored lines + 2 template lines ("Sounds good. Take care of yourself.", "Putting the kettle on. Talk later."). Every message timestamp is HH:14 with hours increasing by one per message. 312 unique bodies of 400. | Author more scenes; vary timestamps realistically | L | CONFIRMED-CODE (counts in `npm-test`-adjacent measurement, see report §7) |
| AW-017 | `src/content/emails.ts:396-412` | All 180 emails are 30 threads × exactly 6 messages, alternating, each ~2 sentences, sent at 12:00, two per day | Varied inbox | Structural uniformity is obvious in the list view. Wren's emails are written in a formal register with few contractions ("I am", "I do not"), unlike the chaotic, funny voice the spec asks for and unlike her own notes. Zero ordinary Junk or Drafts mail. Newsletters/receipts/spam absent. | Vary thread length, time, sender types; revise Wren's email voice | L | CONFIRMED-CODE |
| AW-018 | `src/content/calendar.ts:31-50` | 48 errand events are 6 items repeated 8 times every 5 days | ~120 varied events | Only 7 distinct titles in 120 events | Author distinct events (appointments, birthdays, recording sessions, travel) | M | CONFIRMED-RUNTIME (count) |
| AW-019 | `src/apps/Pulse/Pulse.tsx:202-210, 292-307` | Pulse ignores most of its own data | Charts show each day's data | The heart-rate line is the same sine curve for every day, and the x-axis always reads 01:20–01:40. The sleep-stage bars are static, not `record.sleepStages`. The final-night chart already shows the flatline before the "replay" is pressed. The beeps don't slow, and the title bar doesn't grey (spec set piece 3). | Plot `record.heartRate`; animate the line during replay; slow beeps | M | CONFIRMED-CODE |
| AW-020 | `src/apps/HearthHome/HearthHome.tsx:55-77, 117-165` | Timeline scrubber is cosmetic and fragile | Scrubbing animates device states; set piece at 1:12 | Device states never change. The set piece fires only if the slider value lands exactly on 72, which a fast mouse drag can skip. The log is out of chronological order, and canonical lines are hard-coded strings in the component instead of `canon.ts`. One later entry is hidden until a later chapter, although the spec says it "was always in the log". | Drive from `lockEvents`; trigger on crossing ≥72; sort log | M | CONFIRMED-CODE |
| AW-021 | `src/console/ExecutorConsole.tsx:256-274`, `src/content/chapters.ts:41-62` | Marcus's task checklist only tracks Chapter 0 | Each chapter's surface tasks check off (e.g. "Catalog 40 photos 0/40") | Chapter 1+ tasks are static text that never tick. Surface tasks such as tagging bank statements or closing accounts do nothing. | Per-task completion predicates in chapter data | M | CONFIRMED-CODE |
| AW-022 | `src/apps/Chat/Chat.tsx:92-145` | Chat choices are mostly generic, repeatable buttons | 2–3 contextual choices that set flags (`toldMarcusTruth`) | `toldMarcusTruth` is never set anywhere. The scripted Ch 4 choice is missing. Ch 0–4 always show the same two repeatable questions; asking repeatedly duplicates messages. Ch 5+ shows a single "Keep working" button. Typing delay is 10 ms/char (spec: 35). The Chapter 3 "9-second typing indicator" is only a silent delay. | Data-driven chat scripts per chapter (`content/chat/chN.ts` doesn't exist) | L | CONFIRMED-CODE |
| AW-023 | `src/engine/systems/triggers.ts`, `src/engine/state/store.ts` | Trigger system is an event log, not the data-driven rule engine specified | Chapter files declare `when/if/do` rules | Story logic is hard-coded in store actions and components (`id === "E_…"` checks in 6+ files). `src/content/chapters/ch0..ch7.ts` and `content/chat/` don't exist. | Introduce the rule table; migrate hard-coded story beats | L | CONFIRMED-CODE |
| AW-024 | `src/App.tsx:436-456` | Boot sequence and onboarding video are a single static card | Animated boot (Aftie fade, typed wordmark, heart progress, shell logo, login), Reel onboarding video, every launch, skippable | One card with a static quote and an "Enter" button; only on New Game; Reel is not used for onboarding. Wren's login tile and Case File portrait are the text "WC". | Implement sequence; use portrait generator | M | CONFIRMED-RUNTIME (screenshot 03) |
| AW-025 | `src/engine/vfx/StoryEffects.tsx`, `ExecutorConsole.tsx` | Several signature set pieces are simplified to static overlays | Spec §5 set pieces 4–8 | Reveal overlays are static cards with static text. The chat title bar doesn't change letter by letter. Console lockdown has no per-tile padlock animation; tools silently disable on a timer. The new-file set piece is a toast. Deletions don't visibly remove items from open windows in batches. Glitch bursts are a single CSS layer, not sliced strips. | Implement per spec | L | CONFIRMED-CODE |
| AW-026 | `src/apps/Waveline/Waveline.tsx:102-122` | Waveform is identical for every audio file; most "audio" is a timer | Waveform deterministic per file; transcript highlights current line | Same procedural squiggle for every file. Only one file has a real audio buffer; the rest advance a timer with a bed and typed captions. The full transcript is always visible below, so playback is optional. | Seed waveform from file id; highlight line | M | CONFIRMED-CODE |
| AW-027 | `src/apps/Driftwood/Driftwood.tsx:25-37` | Address bar navigates to any page whose *body* contains the typed text | Only exact cached URLs load; others show the offline page | Typing "the" opens lowtidepod.com (runtime `driftwoodAddressThe`). Any keyword effectively becomes search. | Match exact/normalized URL only | S | CONFIRMED-RUNTIME |
| AW-028 | `src/content/audio.ts` / `evidence.ts` | Two different files share one filename | Filenames unique per folder | The voice memo that is evidence and an ordinary memo carry the same filename in Waveline; one can be pinned, the other can't. A player who opens the wrong one gets "Doesn't seem important." | Merge into one item | S | CONFIRMED-CODE |
| AW-029 | `src/content/filesystem.ts`, `MyFiles.tsx:20-77` | Virtual filesystem is flat and derived, not the specified tree | Nested canonical paths (Documents\LOW TIDE\S2…\scripts, .cache\tp, Downloads…), Back/Forward/Up | `filesystem.ts` is unused dead code. My Files shows 8 hard-coded pseudo-folders. The address bar shows non-canonical paths (e.g. `C:\Users\wren\LOW TIDE\`). Up just deselects; no Forward; no expand tree; the "Afterword_Intake" folder is visible empty from Chapter 0. | Build the real tree from `filesystem.ts` with `visibleWhen` | L | CONFIRMED-CODE |
| AW-030 | `MyFiles.tsx:113-128` | "Show hidden" checkbox bypasses Console lockdown | Locked tools stay locked | The checkbox doesn't check `toolAvailable("Show Hidden")` | Gate the checkbox | S | CONFIRMED-CODE |

---

## 4. P3 — Minor / P4 — Cosmetic

| ID | Sev. | Component | Description | Fix | Status |
|---|---|---|---|---|---|
| AW-031 | P3 | `store.ts:185` | Lockdown chat message reports the time as the start-of-day clock (always 9:00 AM) instead of the in-game time at which the file was opened | Use `inGameClock` | CONFIRMED-CODE |
| AW-032 | P3 | `store.ts:205-210` | The alternate lockdown trigger sends a different, shorter message than the specified four-line speech and no toast | Share one lockdown routine | CONFIRMED-CODE |
| AW-033 | P3 | `App.tsx:579-583` | Windows (Settings, Notebook via Ctrl+N) can open over the main menu/portal | Gate window layer and shortcuts by screen | CONFIRMED-CODE |
| AW-034 | P3 | `App.tsx:78-87` | Esc closes the top window even while typing in a text field; Ctrl+F focuses the first text input of the window, not an app search | Ignore Esc when an input is focused; per-app search ref | CONFIRMED-CODE |
| AW-035 | P3 | `WindowManager.tsx:17-26` | 13th window silently drops the *oldest-opened* window (not oldest unfocused) with no toast | Per spec | CONFIRMED-CODE |
| AW-036 | P3 | `App.tsx:290-334` | Taskbar tray lacks wifi/battery/Aftie icons; clock day is hard-coded "MON" | Add tray sprites | CONFIRMED-RUNTIME (screenshots) |
| AW-037 | P3 | `Calendar.tsx` | Month picker is a native `<input type="month">` with the browser's own picker (spec: no unstyled browser defaults) | Custom month stepper | CONFIRMED-RUNTIME (screenshot 06) |
| AW-038 | P3 | `Tally.tsx` / `evidence.ts` E_DAY749 | The sheet counts from Day 0 while the evidence text says "Day 1 was January 19, 2024"; the two can't both be right | Pick one convention | CONFIRMED-CODE |
| AW-039 | P3 | `HearthHome.tsx:50` | Doorbell card says "3 saved frames" while only 2 are listed before a later chapter | Count dynamically | CONFIRMED-CODE |
| AW-040 | P3 | `EndingSequence.tsx` + `store.ts:319-344` | After finishing an ending, "Continue assignment" resumes the post-ending Chapter 7 state; the mount timer immediately restarts the wipe | Mark run complete; Continue → Chapter Select/portal | CONFIRMED-CODE |
| AW-041 | P3 | `App.tsx:440-456` | "New assignment" overwrites the existing autosave with no confirmation | Confirm when a started save exists | CONFIRMED-CODE |
| AW-042 | P3 | `content/smarthome.ts`, `content/filesystem.ts` | Dead content modules (`lockEvents`, `filesystem`) duplicate canon in parallel with hard-coded UI strings | Delete or wire up | CONFIRMED-CODE |
| AW-043 | P3 | `Notebook.tsx:198-216` | Hint tier resets when the window is closed; hint counter increments even after tier 3 | Persist hint tier per deduction | CONFIRMED-CODE |
| AW-044 | P3 | `App.tsx:490-492` | "Without Professor" badge uses run flags that `newGame()` clears, so badges vanish after a new run | Store badges with `endingsSeen` | CONFIRMED-CODE |
| AW-045 | P3 | `vite` build | Single 508 kB JS chunk (warning) | Lazy-load apps | CONFIRMED (build log) |
| AW-046 | P4 | `App.tsx:223-234` | Late-game desktop icons collide with existing labels in the second column | Grid allocator | CONFIRMED-RUNTIME (screenshot 10) |
| AW-047 | P4 | `App.tsx:196-235` | On first entry the Case File window covers the second icon column and clips its labels | Open Case File centered-right | CONFIRMED-RUNTIME (screenshot 04) |
| AW-048 | P4 | `Snapshots.tsx` / `Scene.tsx` | All photo scenes share one "room with a window" template, including outdoor-captioned photos | More scene templates | CONFIRMED-RUNTIME (screenshot 08) |
| AW-049 | P4 | `global.css` | No busy/drag cursors; I-beam is the system cursor; no drip cursor at corruption 4 | Add sprites | CONFIRMED-CODE |
| AW-050 | P4 | `WindowManager.tsx` | No minimize-to-taskbar flight, no close puff, no drag settle bounce | Add animations | CONFIRMED-CODE |

---

## 5. CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY

> **Shreya: stop here.** Everything below reveals the mystery's solution.

### S-1 (AW-001) People tab leaks
At Chapter 0 the People tab shows (runtime-verified): *Owen Brandt — "Deputy sheriff, Port Ellery. Callie's brother."* and *Daniel Kessler — "Founder of Afterword. Kessler Seafood family."* The Kessler Seafood ↔ Afterword link is the payload of deduction D5.2. Tomás Reyes and Eli Voss also appear from Ch 0. From Ch 5 Tess's card reads "Callie Brandt. She survived." (fine post-D4.2). From Ch 7 Marcus's card says "Marcus Dunleavy. The man at her door." (fine post-D6.3). The `callie` card unlocks at chapter ≥5 (fine).

### S-2 (AW-002) Tips form
From Chapter 0 the tips form lists `callie_testimony.wav`, `dossier.pdf`, `hi.mp4`. "callie_testimony" tells a first-time player that a missing 2009 teenager is alive and gave testimony — the setup for twist 4 (Tess = Callie) and the whole endgame.

### S-3 (AW-003) Owen draft
Draft body: *"Owen, Your sister has something to tell you. Listen before you do anything else. Please. — Wren"* plus the button **Attach → T: / callie_testimony.wav**. Visible from Chapter 1. The sister is Callie, so this tells a Ch 1 player Callie is alive and in contact with Wren.

### S-4 (AW-004) Incident report list
Runtime list in Ch 5 includes **"Marcus Dunleavy"** (the Ch 6 reveal, sharing a first name with the supervisor) plus "Callie Brandt" and "Priya Nand". Choosing "Marcus Dunleavy" isn't caught by the staff-bounce rule (only `Marcus Hale`/`Daniel Kessler` bounce) and gets "got it, forwarded :)". Spec: naming Devan/Owen → forwarded + Notebook line "…did that feel right?". Implementation shows that line as a toast, not a Notebook entry.

### S-5 (AW-005) Pinnable History
History lists `E_MARCUS_WESTCOAST` and `E_MARCUS_SLIP` whenever chapter ≥ their chapter. `E_MARCUS_SLIP` is only *sent* when `episode2` playback reaches its 300 s end (`Waveline.tsx:64-72`); a player who reads the transcript instead never receives it, yet History still lets them pin it. D6.3 then asks the player to recall a message Marcus might never have sent. The westcoast answer is also only "sent" if the player clicks the small-talk question; History lists it anyway. Neither leaks the answer outright, but together they turn the slip — the spec's most elegant fair-play clue — into a highlighted menu item. Additionally `E_MARCUS_AVATAR` can be pinned from Chapter 0 by clicking the avatar (it is titled harmlessly, "Marcus Hale, Afterword").

### S-6 Other early-hint / fair-play observations (design-level, not necessarily bugs)
- Corkboard is fully visible from Ch 0 (spec: opens fully in Ch 4), including a card *"Talk to Tess — Ask again. Ask gently. Don't make her a witness before she's ready."* That strongly signals Tess's secret from minute one.
- `note_24` ("Ep 9 — promise", Ch 3) says "Someone should get to tell her own story… I told her she could stop any time" — fair-play foreshadowing, acceptable.
- `E_AFTERGLOW_NET` adds "Last command: intake_batch_delete / Excluded paths: Mail/Drafts" — extra fair-play support for "they never check Drafts"; acceptable, arguably an improvement.
- `E_DEVAN_JUNK` says "I was cooking all night. Sam was there." Sam is Wren's neighbor/cat-sitter; this reads oddly (Sam at the restaurant?). Minor continuity.
- Deduction hint tier 3 text states answers outright (e.g. D6.3 "He knew because he sent it"). That matches the spec's "exact step" tier, but those strings sit in the bundle.
- The Notebook "Questions" page shows each chapter's deduction sentences with their answer choices as soon as the chapter starts (e.g. D4.2's "Tess Albright is [Callie's sister / Callie Brandt / Callie's killer]"). This is inherent to the spec's design but means Ch 4's twist is framed as a 1-in-3 multiple choice at chapter start. Recommend revealing each deduction page only after the player has pinned at least one of its cards.
- Chat header changes to "Marcus Dunleavy" and title bar to "Marcus D." from chapter ≥7 (post-reveal; fine).

### S-7 Brute-force exposure
Card slots are `<select>` dropdowns over pinned evidence (not drag-only), and word slots have 2–3 options. There's no lockout, and wrong attempts only add hint pulsing. A player with all evidence pinned can brute-force D2.2/D3.1/D6.1 (two-card pages) in a handful of tries. That's acceptable for accessibility but reduces puzzle weight. Consider limiting each card select to evidence from that chapter or earlier and requiring drag.

### S-8 Canon / continuity checks performed
- All `canon.dates` used by evidence match (unit test plus manual read). The lock log lines, 1:12/1:30/1:41/1:47/2:14/2:31/2:52, are consistent across Hearth Home, Pulse and the evidence text, but Hearth Home hard-codes them as strings (AW-020/AW-042).
- `smarthome.ts` `lockEvents` (unused) would, in US Pacific time (Wren's own zone), produce a "Feb 7 18:15 Locked — Keypad (Wren)" entry after her death if ever wired up as written.
- Ending rules (`chooseEnding`): timer/handover → A; press → B (testimony flag adds the disputed-audio card); owen without attachment → refused with Wren voice; owen+attachment → C, or D when `priyaNotes.length===3 && killedOwnAfterglow`. Matches spec. `accusedTess` → E0 only in Ch 5. Verified by unit tests and (per the project's own logs) the UI route script; this audit re-ran route C only.
- Priya note #2 (scratch) counts as "read" just by selecting it in the Recycle Bin; restoring isn't required. Note #3 (cell comment) requires Ch ≥3. Note #1 opening triggers lockdown.
- TIDEPOOL password checks: `REYES17LANTERN749` case-insensitive, ignoring spaces/hyphens. Mount refuses before Ch 7 ("locked by the device administrator"). Wipe starts 180 s after mount (`store.ts:339`) or when hi.mp4 finishes in Reel (`Reel.tsx:31,78`) — matches spec. Note: the Owen send and the press tip can both be completed after mounting *before* the wipe begins, so a player can reach C/B without ever seeing the wipe set piece. That's acceptable, but the climax can be skipped.
- Ending A order: implementation shows the LED blackout *first*, then news cards; spec places the LED shot last. Ending C: "Marcus's chat window shows typing… then closes on its own" isn't implemented (all windows close on a 160 ms stagger).
