# AFTERWORD — Handoff for Claude Desktop

*Written by an independent auditor (Claude Code) on 2026-11-06 for another AI assistant that will advise Shreya on this project. Self-contained; you shouldn't need the other audit files to act on this. The details are there when you need them.*

---

## ⚠️ READ FIRST — SPOILER PROTECTION (non-negotiable)

**Shreya intends to play AFTERWORD without knowing the story.** She deliberately avoided learning the plot.

When you talk with her, **never reveal**:
- who did what, who anyone really is, or any hidden identity or relationship;
- puzzle solutions, passwords, codes or the meaning of specific clues;
- ending names beyond what the in-game gallery shows, ending conditions or the secret route;
- what happens in any chapter beyond its title and its mechanics.

You *may* discuss: architecture, code quality, bugs described by component and impact, UI/UX, visuals, audio, performance, packaging, content *quantity and style*, pacing in general terms, and "there is an early story leak in app X" without saying what leaks.

If she asks something that can only be answered with a spoiler, say so and ask whether she wants to hear it. Default to "no".

All spoiler-sensitive technical detail is confined to the **Appendix** at the bottom of this file. Read it yourself so you can direct fixes, but don't quote it to her.

---

## 1. Project identity

| | |
|---|---|
| Title | **AFTERWORD** |
| Genre | Single-player desktop-simulator murder mystery ("cutesy horror"), in the tradition of *Her Story*, *Hypnospace Outlaw* and *Needy Streamer Overload* |
| Premise (spoiler-free) | You're a contractor wiping a deceased podcaster's laptop on a fake retro OS ("Bramble OS"). Things on the laptop don't add up. |
| Design philosophy | Fair-play mystery; length from content density and deduction gates rather than padding; dread from logs, timestamps and silence; cute first, uneasy by hour three |
| Core loop | Browse apps → find evidence → pin it to a private Notebook → fill deduction sentences → unlock the next chapter, while a friendly supervisor chats with you |
| Visual direction | Pastel pixel-art Win98/XP-style desktop, ghost mascot "Aftie", procedurally painted beach wallpaper that corrupts across 6 levels |
| Platform | Windows x64 Electron app (NSIS installer + portable EXE), fully offline, all art and audio generated in code |
| Spec | `BUILD_SPEC.md` in the repo (50-page "Codex Build Prompt") |
| Stack | Electron 31, Vite 5, React 18, TypeScript 5 strict, Zustand, Framer Motion, Vitest, Playwright (for UI route scripts) |
| Repo | `C:\Users\shrey\OneDrive\Desktop\Afterward`, branch `master`, audited commit `a4a25cd` |

## 2. Current implementation — what actually exists

**Built and verified functional (by tests, runtime or screenshots in this audit):**
- Electron shell with secure IPC, atomic saves (autosave, 3 slots, Chapter-5 checkpoint, settings), corrupted-save fallback.
- Contractor-portal main menu, content warning, desktop with 16 apps, Executor Console with all tools, Notebook (Evidence / Questions / People / Timeline tabs), 16 deductions, three-tier hints, 8 chapters (0–7), corruption levels 0–5, five endings, endings gallery, Chapter Select, debug menu, settings (volumes, text size, transcript speed, Reduce Motion/Flashing, CRT, fullscreen).
- A real STFT spectrogram puzzle (unit-tested).
- `npm test` 39/39 passing; `npm run build` passing; a scripted normal-UI run reached a good ending with zero renderer errors; idle CPU ≈ 0.5%.
- Prebuilt installer and portable EXE (≈79 MB each) exist in `release/`.

**Incomplete or simplified:**
- Several signature "set piece" moments are static overlays rather than the choreographed animations specified. The boot sequence is a single card.
- Window manager: no edge resize; dragged windows jump back to their default position (runtime-confirmed); no minimize/close animations.
- File explorer is flat and partly fake; Recycle Bin restore is cosmetic.
- Chat replies are mostly generic repeatable buttons; per-chapter objectives only track in Chapter 0.
- Content volume hits the numeric targets largely through templating (photos reuse 10 captions ~14× each; calendar errands repeat; message threads padded with stock lines; the 312-item Recycle Bin is mostly "· copy N" duplicates).
- The spec's data-driven trigger/rule system and per-chapter chat scripts weren't built; story beats are hard-coded in components.

**Broken (confirmed):**
- **Story information leaks into the UI before the player should know it.** Five places, two visible in the first ten minutes. (Spoiler details: Appendix A.)
- Clues are visually flagged: evidence items carry a "Pin to Notebook" button ordinary items lack, and supervisor clue messages are listed in a dedicated view.
- Chapter Select overwrites the current run without confirmation and starts later chapters without prior evidence or chat history. Replaying one ending from the gallery can discard the current run.
- In UTC+13/+14 time zones (e.g. New Zealand summer), the health app will likely crash the whole game. There is no error boundary.

**Unverified:** audio quality (not listened to), human pacing and length, the packaged EXEs on Windows 10/11 (not re-run by the auditor), offline behavior under packet capture, drag frame rate, contrast compliance.

## 3. Independent assessment

- **Overall:** a *real, completable, attractive* game at first-pass depth. About 65% verified specification coverage; overall experience scored 5/10 (see the scorecard in the audit report). It was produced in roughly 90 minutes of agent time, which explains its breadth without depth.
- **Most successful elements:** the visual identity (main menu, desktop, console, corruption palette); robust save system and Electron security; the hand-authored writing (podcast episode transcripts, Wren's notes, many correspondence exchanges); the deduction/Notebook loop; the genuine spectrogram puzzle.
- **Most concerning weaknesses:** (1) story leaks, (2) UI signposting of clues that removes most of the investigation, (3) templated filler that will read as artificial within the first hour, (4) shallow OS behavior.
- **Technical risks:** hard-coded story logic scattered across components (every content change risks a leak or a broken trigger); dead duplicate data modules; time-zone-dependent date generation; no error boundary; the window manager writes position directly to the DOM.
- **Production readiness:** **PLAYABLE WITH ISSUES.** **Not ready for Shreya's spoiler-free first playthrough** until Phase 1 of the roadmap is done.
- **Estimated length as is:** about 1.5–3.5 hours (estimate, not playtested) versus the 4–5 hour target.

## 4. Immediate priorities (top five)

| # | Action | Why it matters | Depends on | Expected outcome |
|---|---|---|---|---|
| 1 | **Close all early story leaks** (People tab, incident-report list, attachment UIs, early documents/cards; see Appendix A) | Shreya's first playthrough would be spoiled within minutes | — | No UI text reveals anything before its deduction |
| 2 | **Remove clue signposting**: pin only via right-click/drag; evidence looks identical to ordinary items; delete the "pinnable messages" chat view | Restores the core investigation | 1 | Players must notice clues, not hunt buttons |
| 3 | **Fix data-loss paths and crashes**: Chapter Select / gallery replay, add an error boundary, make content dates time-zone-independent, block file-drop navigation | Prevents lost progress and blank screens | — | No action can silently destroy a run |
| 4 | **Add a reachability test** that checks every clue is visible with the tools available at its chapter | Locks in 1–2 so future edits don't break progression | 1, 2 | CI fails if a clue becomes unreachable |
| 5 | **Fix window geometry** (positions kept, edge resize) | Most visible "this isn't a real OS" defect | — | Windows behave like windows |

Then: author real filler content, deepen 3–4 key set pieces, run a human playtest.

## 5. Development guidance

**Recommended order:** follow `audit/AFTERWORD_IMPROVEMENT_ROADMAP.md`: 1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 1.9 → 1.6 → 1.7 → 1.8, then Phase 2 (window manager, Recycle Bin, deduction-page reveal, objectives, Pulse/Hearth data, filesystem, rule engine), then Phase 3 polish, then Phase 4 release QA.

**Don't rewrite unnecessarily:**
- `electron/main.ts`, `preload.ts`, `engine/state/saves.ts`: sound and tested.
- `content/canon.ts`, `content/deductions.ts`, `content/endings.ts` (`chooseEnding`), `engine/systems/passwords.ts`: correct and tested.
- `engine/procedural/spectrogram.ts`: correct, tested.
- Authored long-form content in `content/audio.ts` (episodes, memos), `content/library.ts` (notes, web pages, documents): good writing; extend rather than replace.
- Visual styling (`styles/global.css`, `tokens.css`, `PixelSprite.tsx`, `Wallpaper.tsx`): keep the look.

**Architecture concerns to address deliberately:**
- Centralize "what does the player know right now" (people, files, chat lines) in content data with reveal conditions. Never let UI read `canon.*` directly for display lists.
- Move story beats out of components into a rule table (`content/chapters/chN.ts`). This is the spec's design and the safest way to avoid future leaks.
- Keep window geometry in state.
- Delete or wire up `content/filesystem.ts` and `content/smarthome.ts#lockEvents`.

**Testing priorities:**
1. Reachability test (evidence visible at/before chapter with available tools; lockdown variant for Ch 6–7).
2. Leak test: for each chapter's starting state, render People / Incident Report / attachment UIs and assert no future-only names or filenames appear.
3. Time-zone matrix in CI (Linux runner with `TZ=Pacific/Auckland`, `TZ=America/Los_Angeles`).
4. Keep the five Playwright route scripts green (`npm run test:ui` with `AFTERWORD_ENDING=E0|A|B|C|D`). They will need updating once pin buttons are removed. The audit probe (`audit/scripts/probe.ts`) is a reusable template.
5. Content repetition budget test (unique caption ratio, max repeats per message body).

**Suggestions for future Codex / Claude Code tasks** (each scoped so one session can finish it):
- "Implement a reveal-condition model for people and use it in the Notebook People tab and the Incident Report dropdown; add a leak test." (roadmap 1.1)
- "Replace hard-coded attachment lists in Driftwood tips and the Postbox draft composer with a picker over mounted-drive files." (1.2)
- "Remove inline pin buttons; make every document, message bubble and file pinnable via the context menu or drag; make evidence render identically." (1.4–1.5)
- "Store window x/y/w/h in the window manager; add edge resize with min 360×240; preserve geometry across minimize/maximize." (2.1)
- "Author an 80-item photo caption set and 3 new scene templates; add a repetition-budget test." (3.1)
- Always tell the implementing agent to read `audit/AFTERWORD_BUG_REGISTER.md` §5 first, and **not** to echo spoilers into commit messages, PR descriptions or chat summaries Shreya might read.

**Running things:** `npm ci` · `npm run dev` · `npm test` · `npm run build` · `npm run test:ui` · `npm run dist:win`. Note: in this environment `ELECTRON_RUN_AS_NODE` is set in the shell. Scripts that launch Electron via Playwright must `delete process.env.ELECTRON_RUN_AS_NODE` first (the project's `scripts/playthrough.ts` already does). Debug menu: Ctrl+Shift+D in dev; in production launch `Afterword.exe -- --debug`.

## 6. Suggested next conversation with Shreya (spoiler-free)

Open with something like:

> "The audit says AFTERWORD is a real, finishable game with a lovely look and solid saves. But right now it accidentally gives away parts of its own mystery early, and it highlights which files are clues, which would spoil your first playthrough. I'd recommend fixing that first (about a day of focused work), plus a few progress-loss bugs. After that you could play it as is, or we could first spend more time on making the laptop feel lived-in and the big moments more dramatic. Which matters more to you: playing soon, or playing the most polished version?"

Then help her decide among:
1. **Minimum:** Phase 1 only → she plays → she reports feelings and stuck points (spoiler-safe for her, and real playtest data).
2. **Recommended:** Phase 1 + window fixes + content variety (Phases 1, 2.1, 3.1) → she plays.
3. **Full:** all four phases before she plays.

Ask her: how much time she wants to invest before playing, whether she cares more about the OS feeling real or the story moments landing, and whether someone else can do a quick spoiler-aware review of the Chapter 0–2 text after the leak fixes. She shouldn't do it herself.

---
---

# APPENDIX — CONFIDENTIAL — STORY SPOILERS — FOR CLAUDE DESKTOP ONLY

> **Shreya: don't read below this line.**

## A. Story truth in one paragraph (for your orientation)
Wren Castellano (podcaster, *Low Tide*) was murdered on Feb 7, 2026 by the player's friendly supervisor **Marcus Hale**, really **Marcus Dunleavy**, a former corrections officer who in 2010 killed the scapegoat Eli Voss in jail. Afterword's CEO **Daniel Kessler** drowned union organizer Tomás Reyes in 2009, witnessed by 16-year-old **Callie Brandt**, who fled and became Wren's producer **Tess Albright**. Afterword planted spyware (`afterglow_svc`) on Wren's laptop, forged threats from her ex Devan, ordered pills in her name, and used the laptop to unlock her smart door. Wren hid a trail (TIDEPOOL, password `REYES17LANTERN749`) leading to Callie's recorded testimony and a draft email to Callie's brother Owen. Endings: E0 (accuse Tess, Ch 5), A (comply/timer), B (leak to press), C (send testimony to Owen), D (C + read all 3 Priya notes + kill own afterglow process).

## B. Confirmed leaks (fix these first)
| ID | Where | What leaks | When visible | Spoils |
|---|---|---|---|---|
| AW-001 | Notebook → People (`Notebook.tsx:89-122`) | Owen "Callie's brother"; Kessler "Founder of Afterword. Kessler Seafood family."; Reyes, Voss listed | Ch 0 | D5.2 (Kessler link) |
| AW-002 | Driftwood tips form (`Driftwood.tsx:151`) | `callie_testimony.wav`, `dossier.pdf`, `hi.mp4` | Ch 0 | Callie alive + endgame |
| AW-003 | Postbox Owen draft (`Postbox.tsx:124-129`, body in `E_OWEN_DRAFT`) | "Your sister has something to tell you"; button "Attach → T: / callie_testimony.wav" | Ch 1 | Callie alive, Tess=Callie setup |
| AW-004 | Incident Report dropdown (`AppRouter.tsx:500`) | "Marcus Dunleavy", "Callie Brandt", "Priya Nand" | Ch 5 | Marcus=Dunleavy (Ch 6 twist) |
| AW-005 | Chat "Review pinnable messages" (`Chat.tsx:52-70`) | Lists E_MARCUS_WESTCOAST and E_MARCUS_SLIP as pinnable whether or not sent | Ch 0 / Ch 2 | Over-exposes the D6.2/D6.3 clues |
| S-6 | Corkboard card "Talk to Tess — … Don't make her a witness before she's ready" | Tess as witness | Ch 0 | Tess=Callie |

## C. Other story-relevant deviations
- `toldMarcusTruth` never set (the Ch 4 choice is missing; no ending uses it).
- Ch 3 "first crack" choice: delay only, no 9 s typing indicator or enforced silence.
- Lockdown speech says "at 9:00 AM" always. The Bangor-pin trigger uses a different short message.
- Ending A plays the LED shot first, not last. Ending C lacks Marcus's chat "typing… then closes". Episode 9 is text cards, not a Reel scene.
- Tess and age-progressed Callie portraits are pixel-identical (same seed "Tess"), not "same face shape + scar".
- Tally counts Day 0 = Jan 19, 2024 while E_DAY749 says "Day 1 was January 19, 2024".
- E_DEVAN_JUNK names "Sam" (the neighbor) as an alibi witness at the restaurant: continuity slip.
- Notebook shows each deduction's answer options at chapter start (e.g. D4.2's "Tess Albright is [Callie's sister / Callie Brandt / Callie's killer]"). Recommend revealing pages only after a related card is pinned.
- Owen send and press tip can be completed after mounting T: but before the wipe starts. The climax can be skipped; consider gating on wipe start or on hi.mp4 viewed.

## D. Things that are right (don't break them)
Canon dates in evidence; passwords and variants; `chooseEnding` logic; the D-ending conditions; the lockdown preserving pinned evidence; the TIDEPOOL fragments all reachable without locked tools; the real REYES spectrogram; mount refused before Ch 7; Drafts and T: surviving the wipe; the E0 checkpoint return.
