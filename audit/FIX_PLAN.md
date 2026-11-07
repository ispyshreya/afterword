AFTERWORD — Fix Prompts (spoiler-free)
Nov 6, 2026 · @Shreya
How to use this
This doc is safe for you to read. It contains no story details. The prompts send the coding agent to the confidential sections of the audit files for specifics, so the agent sees the spoilers and you don't.
Run 12 sessions, in order. Each prompt below is one Claude Code or Codex session, sized so it can finish. Paste the prompt, let it work, and check that it says tests pass before starting the next one. If a session runs out of room before finishing, start a new session and paste: "Continue the previous session's task. Check git log and the task's done-when list to see what's left."
Stay blind while it works:
• Don't open BUILD_SPEC.md, the story bible doc, or the build prompt doc I made earlier. They contain the whole plot.
• Don't read past the marked lines in the audit files, audit/screenshots/SPOILERS/, audit/test-results/runtime-probe.json, or any file under src/content/.
• Don't play test builds and don't use the debug menu until Session 12 is done. Chapter jumps and the debug menu show spoilers.
• Skim the agent's end-of-session report only. If anything looks like it's describing the story, stop reading.
Also skip audit/test-results/ui-playthrough-*.log, everything in audit/scripts/, and audit/SPOILERS_DEV_NOTES.md once the agent creates it. All spoiler screenshots and recordings go in audit/screenshots/SPOILERS/ (one place only).
Step 0: add the standing rules file (once)
Create a file called AGENT_RULES.md in the project folder with the text below. Then add a one-line CLAUDE.md and AGENTS.md that both say: Read AGENT_RULES.md before doing anything. That way Claude Code and Codex both pick up the rules every session.
# Rules for every session on AFTERWORD

## Spoiler protection (non-negotiable)
Shreya, the owner, will play this game blind. She reads your chat output,
commit messages and reports.
- Before starting, read audit/AFTERWORD_CLAUDE_DESKTOP_HANDOFF.md in full
  (including the Appendix) and audit/AFTERWORD_BUG_REGISTER.md Section 5.
  You need the story details to fix things correctly.
- NEVER write story details anywhere Shreya will see them: chat replies,
  end-of-session summaries, commit messages, PR descriptions, README,
  PLAYTEST_NOTES.md, test names, or console logs. That means no character
  identities or relationships, no solutions, passwords, clue meanings,
  twist descriptions, or ending conditions.
- Describe your work by component and mechanic only, e.g. "Notebook People
  tab now reveals cards from evidence flags" (good), not what any card says.
- If you must record story-specific notes, put them in
  audit/SPOILERS_DEV_NOTES.md (create it if needed). Never summarize that
  file in chat.
- Save any spoiler-bearing screenshots, recordings or dumps only under
  audit/screenshots/SPOILERS/. Never put them anywhere else.

## Source of truth
- BUILD_SPEC.md is the design. Canon values in src/content/canon.ts never
  change unless a task explicitly says so.
- audit/ files describe current defects. Bug IDs (AW-###) and roadmap IDs
  (1.1, 2.4, ...) refer to them.
- Don't rewrite things the handoff (Section 5) says are sound: electron
  main/preload, saves, canon, deductions, endings logic, passwords,
  spectrogram, the visual style, and the authored long-form writing.
  Extend them.

## Quality bar: commercial release
- Every change ships with tests where testable. npm test and npm run build
  must pass before every commit.
- Keep the five UI route scripts (npm run test:ui with
  AFTERWORD_ENDING=E0|A|B|C|D) passing. Update them when the UI changes.
- Commit after each roadmap item with a spoiler-free message:
  "fix(notebook): roadmap 1.1 reveal model (AW-001, AW-004)".
- No placeholders, no TODOs, no emoji glyphs, no unstyled browser defaults.
- Shell note: delete process.env.ELECTRON_RUN_AS_NODE before launching
  Electron from scripts.

## End-of-session report (this exact format, spoiler-free)
1. Roadmap/bug IDs completed
2. Tests: counts before and after, all passing yes/no
3. Anything not finished, by ID
4. Anything Shreya needs to do (decisions, installs), in plain words
Phase 1: make it spoiler-safe and stop progress loss
These three sessions fix the problems the audit says block a blind playthrough.
Session 1: close the story leaks
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap items 1.1, 1.2 and 1.3 in audit/AFTERWORD_IMPROVEMENT_ROADMAP.md
(bugs AW-001, AW-002, AW-003, AW-004 and the Corkboard item in Bug Register
Section 5 S-6).

1. Build a reveal model: src/content/people.ts where every person card AND every
   description line has a reveal condition (flag, solved deduction, or opened
   evidence). The Notebook People tab and the Incident Report dropdown read only
   from it. Remove every UI read of canon.names for display.
2. Replace hard-coded attachment lists (Driftwood tips form, Postbox draft
   composer) with a generic "Attach..." button that opens a styled picker listing
   only files in currently mounted drives. The Postbox toolbar "Drafts" button
   opens the Drafts folder, not a specific message.
3. Do a leak review of every player-visible string reachable in each chapter's
   starting state, against the reveal schedule in BUILD_SPEC.md Section 9. Rewrite
   or gate anything that reveals information before its deduction, including the
   items in Bug Register S-1 to S-6 and handoff Appendix B. Gate Corkboard cards by
   chapter as the spec intends. Record the per-chapter checklist in
   audit/SPOILERS_DEV_NOTES.md.
4. Add tests/leaks.test.ts: for each chapter start state, render the People tab,
   the Incident Report list, both attachment UIs, Corkboard and the Postbox Drafts
   view, and assert that no name, relationship or filename appears before its
   allowed chapter/flag. The allowlists live in the test file, written with
   neutral IDs, not prose.

Done when: all of the above are committed, npm test and npm run build pass, and
the route scripts still reach their endings.
Session 2: stop pointing at the clues
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap items 1.4, 1.5 and 2.8, plus Bug Register S-7 (AW-005, AW-006).

1. Delete the chat "Review pinnable messages" view. Every real chat bubble in
   chatLog is right-clickable -> Pin to Notebook, using the shared context menu.
   A chat-evidence pin must fail unless a matching chatLog entry exists.
2. Make the delayed chat messages that are evidence fire on reliable triggers
   (during playback, or on opening the file) so a player who reads the transcript
   instead of listening still receives them. Keep them easy to miss, as the spec
   intends.
3. Remove every inline "+ Pin to Notebook" button and the Tally pin button.
   Pinning happens only via right-click or by dragging onto the Notebook taskbar
   tab. Evidence items render identically to ordinary items everywhere (Relay,
   Snapshots, Postbox, My Files, Calendar, readers). Also fix the Calendar
   clue-highlighting issue noted in Session 1's report (see git log for 0e16676
   and audit/SPOILERS_DEV_NOTES.md).
4. Allow pinning ANY item. Non-evidence cards can be pinned but are simply never
   accepted by deductions. Remove the "Doesn't seem important" signal. Add a way
   to unpin, and cap the Evidence tab sensibly with sorting/filtering so it stays
   usable.
5. Deduction pages appear only after the player has pinned at least one of that
   page's correct cards. Before that, the Questions tab shows only the open
   questions in neutral wording (no answer choices).
6. Card slots accept drag only (keyboard alternative: focus a slot, press Enter,
   pick from a list of the player's pinned cards). Word dropdowns stay. Add a
   gentle anti-brute-force measure: after 3 wrong solves on one page, a 20-second
   cooldown with Professor's hint pulsing.
7. Update the five route scripts for the new pinning UI.

Done when: committed, all tests and route scripts pass, plus a new test proving
evidence and non-evidence render with identical markup.
Session 3: safety nets
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap items 1.9, 1.6, 1.7, 1.8, plus AW-012, AW-033, AW-034, AW-040,
AW-041.

1. Reachability test (1.9): for every deduction, each correct card's item must be
   visible in its app at or before that chapter, using the real visibility
   functions and only the tools unlocked by then. For Chapters 6-7, re-run with
   lockdown tools disabled. Must fail if a clue is made invisible (prove it with a
   deliberately broken fixture).
2. One startAtChapter(i) used by both the debug menu and Chapter Select. It seeds
   evidence, solved deductions, chat history, flags, tools and corruption exactly
   as a real playthrough would. Chapter Select asks for confirmation and writes to
   its own slot, never the player's autosave.
3. Gallery replay plays the ending sequence in isolation and never changes game
   state or saves. After any ending, "Continue" goes to Chapter Select/portal,
   never back into the finished run. "New assignment" confirms before overwriting
   a started save.
4. Timezone-proof dates: replace every new Date(local).toISOString().slice(0,10)
   pattern with a tiny UTC date helper. Run the test suite in CI under
   TZ=Pacific/Auckland, TZ=Pacific/Kiritimati, TZ=America/Los_Angeles and UTC. Run this TZ matrix on a
   Linux (ubuntu-latest) GitHub runner, since Node ignores TZ on Windows.
5. Error boundaries: one per window (friendly "this app hiccuped, reopen" card)
   and one top-level ("Return to portal, your progress is saved").
6. Block navigation away from the game: allow only the app's own index.html; add
   global dragover/drop preventDefault.
7. Windows and shortcuts can't open over the main menu. Esc doesn't close windows
   while a text field is focused. Ctrl+F focuses the active app's own search box.

Done when: committed, all tests (including the new TZ matrix in CI) and route
scripts pass.
After Session 3 the game is safe for a blind playthrough. It still has thin content and rough OS behavior, which Phases 2–3 fix, so wait unless you're impatient.
Phase 2: build it properly underneath
These sessions replace the shortcuts the first build took. Session 4 is the biggest and most important: it makes every later fix safer.
Session 4: the story rule engine
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap item 2.4 (AW-022, AW-023) and the structure gaps in Requirements
Matrix Group B.

1. Implement the declarative trigger system from BUILD_SPEC.md Section 7: an
   event bus (fileOpened, appOpened, searchRun, evidencePinned, deductionSolved,
   chatChoice, toolUsed, timeInChapter, settingChanged) plus per-chapter rule
   tables in src/content/chapters/ch0.ts ... ch7.ts with when/if/do rules and
   every action listed in the spec.
2. Move ALL story beats out of components and the store into those rule tables.
   After this, no component or store action may reference a specific evidence ID,
   flag name or chapter number for story logic. Add a test that greps src/apps,
   src/engine and src/console for evidence-ID literals and fails if any remain.
3. Per-chapter chat scripts in src/content/chat/ch0.ts ... ch7.ts: scripted lines,
   reactive lines, and 2-3 contextual choices per beat that set flags. Typing delay
   35 ms/char (min 600, max 3500) with a real typing indicator, including pauses
   where the spec calls for them. Choices are one-time, not repeatable. Implement
   every chat beat in BUILD_SPEC.md Section 9 and every chat item in handoff
   Appendix C.
4. Search queries emit searchRun to the bus. Log every fired rule to the debug
   menu's trigger log.
5. Delete or wire up the dead modules (content/filesystem.ts is wired up in
   Session 6, so leave it; remove smarthome.ts lockEvents duplication by making
   Hearth Home read from it). Remove duplicated chapter names.

Done when: the grep test passes, all existing tests and the five route scripts
pass with no behavior regressions, and every Section 9 chat beat exists.
Session 5: story fidelity and app depth
Read AGENT_RULES.md first and follow it for this whole session.

Task: every item in handoff Appendix C and Bug Register S-8, plus roadmap 2.5,
2.6, 2.7 and AW-028, AW-031, AW-032, AW-038, AW-039, AW-043, AW-044.

1. Fix each Appendix C deviation so behavior matches BUILD_SPEC.md exactly,
   including set-piece ordering in endings, the climax not being skippable, the
   portrait items (verify visually by rendering them to PNG and inspecting them),
   the day-count convention, and the continuity slip.
2. Objectives (2.5): every Marcus surface task in every chapter has a completion
   predicate and a live counter, e.g. "Catalog 40 photos 12/40".
3. Pulse (2.6): charts plot each day's real heart-rate and sleep data; the
   final-night view starts un-played and animates on replay with slowing beeps and
   the grey title bar. Hearth Home: the scrubber animates device states, fires its
   beat when the slider crosses the trigger time (fast drags included), the log is
   chronological and driven from data, and the saved-frames count is dynamic.
4. Waveline (2.7): waveform seeded per file; the transcript highlights the current
   line during playback. Driftwood: only exact/normalized cached URLs load;
   anything else shows the "lost at sea" page; keep search as a separate feature.
   Unique filenames per folder (AW-028).
5. Hint tier persists per deduction; badges are stored with endingsSeen.
6. The lockdown routine is one shared function with the full speech, the real
   in-game time, the LED beat and the per-tile toasts.

Done when: committed, all tests and route scripts pass, and the rendered portrait
PNGs are saved to audit/screenshots/SPOILERS/ (not anywhere else).
Session 6: make it feel like a real computer
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap items 2.1, 2.2, 2.3 and 3.4 (AW-009, AW-010, AW-014, AW-029,
AW-030, AW-033 to AW-037, AW-046, AW-047, AW-049, AW-050).

1. Window manager (2.1): x/y/w/h held in state per window; open animating from the
   clicked icon; smart cascade that never stacks exactly on another window; edge
   and corner resize handles (min 360x240); geometry kept across focus, close of
   others, minimize/restore and maximize/restore; animated maximize; minimize
   flies to its taskbar tab; close puff; drag settle bounce; 13th window evicts
   the oldest UNFOCUSED one with a toast.
2. Real filesystem (2.2): wire src/content/filesystem.ts with the canonical nested
   tree from BUILD_SPEC.md Section 11, visibleWhen gating, Back/Forward/Up, an
   expandable folder tree, a correct address bar, and Icons/Details views. "Show
   hidden" respects tool availability.
3. Real Recycle Bin (2.3): an authored manifest of believable deleted files (real
   names, sizes, original paths, deletion times) to the spec's count; per-item and
   Restore All; restored files animate into their real folders; Original Location
   and Date Deleted columns. No "copy N" entries anywhere.
4. OS feel (3.4): tray icons (wifi, volume, battery, Aftie) and a real weekday in
   the clock; start menu with recent Documents and Search; a context menu on every
   file icon and item (Open, Pin to Notebook, Properties, Tag, Copy text); a custom
   month picker in Calendar; busy, drag, I-beam and drip cursors; an icon grid
   allocator so late-game icons never overlap; a less crowded first desktop with
   the Case File opening where it doesn't cover icons.
5. Lazy-load apps to split the 508 kB bundle (AW-045).

Done when: committed, all tests and route scripts pass, plus a new Playwright test
proving a dragged and resized window keeps its geometry through minimize/restore,
maximize/restore and closing other windows. Screenshot the desktop at 1280x720
and 2560x1440 to audit/screenshots/ (only non-spoiler Chapter 0 states).
Phase 3: make it feel lived-in and dramatic
This phase is what takes it from "works" to "commercial." Sessions 7 and 8 are mostly writing, which is also what gets the game to its 4–5 hour length.
Session 7: photos, calendar and health data
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap 3.1, visual-content half (AW-015, AW-018, AW-048), plus the Wren
portrait part of AW-024.

1. Photos: all ~140 photos get unique, in-character captions in Wren's voice
   (funny, warm, a little chaotic). At least 10 procedural scene templates: indoor
   apartment, rainy street, beach, coffee shop, karaoke bar, recording setup, food,
   cat, group shot from portraits, night city, plus a Screenshots album with
   pixel-art phone/app screenshots. Varied, realistic EXIF (dates spread through
   life events, times of day, GPS that matches the scene). Outdoor captions never
   use the indoor template.
2. Wren's portrait comes from the portrait generator everywhere (login tile, Case
   File, People tab). No "WC" text tiles anywhere.
3. Calendar: ~120 events with at least 90 distinct titles: appointments,
   birthdays, recording sessions, interviews, errands, travel, friends, recovery
   meetings (recurring is fine for those). Nothing story-relevant may be added or
   moved; check every new event against canon.ts and the leak test.
4. Pulse: realistic per-day heart-rate curves and sleep stages with natural
   variation (weekends, bad nights, workout days). Canonical data points stay
   exactly as they are.
5. Add tests/repetition.test.ts: unique-caption ratio >= 0.95, no calendar title
   used more than 6 times except recurring meetings, and photo scene-template
   variety >= 10.

Rule: everything new is ORDINARY LIFE. Never add a clue, a new story fact, or
anything that contradicts canon or BUILD_SPEC.md Section 3. Re-run the leak and
reachability tests after every batch.

Done when: committed, all tests and route scripts pass. Save 6 contact-sheet
screenshots of ordinary (non-evidence) photos to audit/screenshots/.
Session 8: messages, emails and notes
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap 3.1, writing half (AW-016, AW-017).

1. Relay: remove every template filler line. Each thread reads like real texting
   between these specific people: varied lengths, bursts and gaps, realistic
   timestamps (no fixed minute values), typos where natural, in-jokes, plans,
   check-ins. Keep every evidence message exactly as is.
2. Postbox: rewrite Wren's emails in her real voice (contractions, jokes, warmth,
   matching her notes). Vary thread length (1-12 messages), send times and sender
   types: newsletters, receipts, podcast-host notices, listener mail (kind, weird,
   and a few creepy-but-harmless), work logistics, family, spam in Junk, and ordinary
   content in every folder (Drafts included) so no folder looks special.
3. Notes and Driftwood history: add 10-15 more ordinary notes and make browsing
   history entries distinct and believable rather than cycling the same pages.
4. Length: the game should take a first-time player 4-5 hours. Ordinary content is
   how it gets there: enough real life that clues hide in plain sight and players
   read, not skim. Aim for roughly 2x the current readable ordinary-life text,
   without adding clues.
5. Extend tests/repetition.test.ts: no message or email body repeated more than
   once, timestamp-minute distribution not dominated by any single value.

Same rule as Session 7: ordinary life only, nothing that contradicts canon, re-run
the leak and reachability tests after every batch.

Done when: committed, all tests and route scripts pass. Report word counts before
and after, by app.
Session 9: boot, set pieces and visual effects
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap 3.2 and 3.3 (AW-024, AW-025) and every PARTIAL/FAIL row in
Requirements Matrix Group D.

1. Boot sequence exactly as BUILD_SPEC.md Section 5 set piece 1, every launch,
   skippable after the first. The onboarding video plays in Reel.
2. Choreograph every set piece in BUILD_SPEC.md Section 5 (numbers 2-10) as
   specified, including every item listed under AW-025 in the Bug Register:
   timing, silences and every animated change. No static cards standing in for
   animations.
3. Fill the remaining VFX: film grain at level 3+, sliced-strip glitch bursts with
   RGB split, rare icon drift at level 4+, chromatic aberration as specified,
   chapter title cards between chapters, evidence-pinned card flight, SOLVED stamp
   with confetti, console tool tile flip on unlock.
4. Every effect has a Reduce Motion and a Reduce Flashing variant as the spec
   describes.
5. Record a short screen capture or frame sequence of each set piece to
   audit/screenshots/SPOILERS/setpieces/ so a spoiler-aware reviewer can check them. Don't
   describe them in your report beyond their spec numbers.

Done when: committed, all tests and route scripts pass, and drag fps with 8 windows
open stays at 55+ (measure it and report the number).
Session 10: audio
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap 3.5 and Requirements Matrix Group E PARTIAL rows.

1. Rebuild the 7 music tracks to match BUILD_SPEC.md Section 6: layered voices
   (music box, pad, toy piano, sub bass), real melodies and chord progressions of
   at least 16 bars before looping, variation on each loop, and the tension
   mapping (detune, filter, wrong-note chance, tempo). 3-second crossfades and the
   specified silences.
2. Implement every SFX recipe in the Section 6 table and the full ambience (room
   tone, fan, birds, rain, foghorn) with level-dependent behavior.
3. Mix: normalize every bus so nothing clips at max volume, voice blips sit above
   music, and UI sounds stay subtle. Add a short limiter on master.
4. Add a Sound Test screen in Settings with neutral labels only ("Track 1-7",
   "Ambience A-E", "UI sounds") so Shreya can review the audio without spoilers.

Done when: committed, all tests and route scripts pass, and the report lists what
Shreya should listen for in the Sound Test (by neutral label only).
Phase 4: release check and a fresh audit
Session 11: release QA
Read AGENT_RULES.md first and follow it for this whole session.

Task: roadmap Phase 4 items 4.1 to 4.6, plus release packaging polish.

1. CI: all five route scripts and the audit probe run on the Windows GitHub
   Actions runner on every push. Everything green.
2. Canon regression (4.2): a test scanning ALL content strings for canonical
   times/dates/names and failing on any conflict. Prove it catches a deliberately
   wrong time.
3. Packaging (4.3): keep the version at 1.0.0 and confirm package.json,
   the About screen and the installer file names all show it. Rebuild with
   npm run dist:win on this Windows machine. Install, launch, play the first 5 minutes via the route
   script, uninstall. Launch the portable exe from a normal (non-admin) account.
   Installer has the app icon, a proper uninstaller entry, and a desktop/start
   menu shortcut.
4. Offline (4.4): run the packaged build while logging network connections
   (PowerShell Get-NetTCPConnection filtered to the Afterword process, sampled
   every second for 10 minutes across several chapters). Save the log to
   audit/test-results/offline.log. Expect zero outbound connections.
5. Performance (4.5): cold start time, drag fps with 8 windows (target p95 >= 55),
   and memory over a 2-hour scripted session (growth < 20%). Fix anything that
   misses. Also measure idle CPU and frame time with many windows open at
   corruption level 4+ (animated cursor) against the same setup at
   corruption 0 (noted in Session 9's report). Fix it if level 4+ is
   noticeably worse, and report both sets of numbers.
6. Accessibility (4.6): compute WCAG contrast ratios for every text/background
   pair at corruption 0-5 and fix anything under AA. Keyboard-only pass through
   every app (all controls reachable, visible focus, proper roles/labels). Check
   text size 115% and 130% in every app for clipping.
7. Add an in-game Credits/About screen and a local-only crash log
   (userData/logs, rotated, no network) with a "copy log" button in Settings.
8. Write a spoiler-free CHANGELOG.md for 1.0.0.
9. Make every script that captures screenshots (the route scripts, the audit
   probe, the shell and window checks, layout and portable checks, set-piece
   recording) write to a git-ignored scratch folder by default, so no check
   run can ever overwrite tracked files. Writing into audit/screenshots/ must
   need an explicit opt-in (an environment variable or flag). Add the scratch
   folder to .gitignore. Then, in audit/session-reports/SUMMARY.md (the one
   summary file; add to it if it exists, never create another), recommend what to do with these six protected screenshots: restore
   them to their committed versions, or commit the current working copies.
   Give the reason. List paths only, never describe their contents:
   audit/screenshots/SPOILERS/routes/hearth-scrubbed.png,
   audit/screenshots/SPOILERS/routes/pulse-grey.png,
   audit/screenshots/SPOILERS/routes/pulse-replaying.png,
   audit/screenshots/SPOILERS/routes/spectrogram-playtest.png,
   audit/screenshots/desktop-ch0-1280x720.png,
   audit/screenshots/desktop-ch0-2560x1440.png.
   Do not act on the recommendation; the owner decides.

Done when: committed, CI green, installers in release/ with fresh SHA256SUMS, and
all measured numbers in the report.
Session 12: independent re-audit
Start a brand-new session for this (not a continuation), so the auditor hasn't seen the fixes being made. It will still read the old audit, which is fine. For a real second opinion, run it in the other tool: Codex if Sessions 1–11 ran in Claude Code, or the other way round.
Read AGENT_RULES.md first and follow it for this whole session.

You are an independent auditor. Re-audit AFTERWORD at the current commit against
BUILD_SPEC.md and the previous audit in audit/. Do not change game code.

1. Re-verify every AW-### bug and every roadmap item: fixed, partially fixed, or
   not fixed, with evidence (test, runtime probe, screenshot, or code reference).
2. Re-run the full Requirements Matrix and give new coverage percentages.
3. Run all five route scripts, the probe, and the full test suite. Launch the
   packaged installer build.
4. Specifically hunt for story leaks: dump every player-visible string reachable
   in each chapter's starting state and check it against the reveal schedule.
   Also check that evidence is visually indistinguishable from ordinary items.
5. Write audit/v2/ with the same file set and the same spoiler policy as the first
   audit (spoiler-free sections first, confidential sections clearly marked at the
   end), including a new scorecard and a readiness classification.
6. Your chat summary to Shreya must be spoiler-free: readiness classification,
   scorecard numbers, and remaining issues by ID and component only.

If the classification isn't "READY TO PLAY" (the first audit's top label), list exactly which sessions or
IDs to re-run.
What's left for you
Once Session 12 says it's ready:
1. Play it blind. Install from the release folder. Keep a simple log: the time you start and finish each chapter, every moment you got stuck and for how long, anything that felt confusing, broken or boring, and your favorite moments. Don't use hints until you've been stuck for 10 minutes, and note when you do.
2. Bring me the log. I'll turn it into the next round of fixes. Your notes stay spoiler-free in the conversation; I'll handle the story-side changes through the agent.
3. Listen with headphones and laptop speakers. Agents can't hear audio, so you're the only real check on it. The Sound Test screen lets you review music without spoilers.
Two things an agent can't do for a true commercial release, if you decide to sell it:
• Code signing. Without a signing certificate, Windows shows a "Windows protected your PC" warning on first launch. Fine for friends and itch.io; for a store release it's worth buying a certificate (it's a yearly cost).
• A storefront. Steam needs a Steamworks account, a per-game fee, a store page, a trailer and capsule art. itch.io is free and a good first step. I can help with either when you get there.
