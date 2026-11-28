# Round 16 plan (owner playtest feedback)

Feedback: (A) UI text reads machine-written: sub-lines under headings, filler phrases, briefing text in the console; too much is explained. (B) Waveline episodes 1-4 are walls of text. (C) Episodes should show small illustrative animations during playback.

Rules for every step: fresh helper, one commit per step, targeted tests only, rg to locate, read line ranges only, reply in 5 lines or fewer (commit, checks, blockers). Nothing under SPOILERS/ staged. Commits and reports spoiler-free. Never touch owner saves. Retry once on Dropbox EBUSY/EPERM.

## 16-1 [opus] Copy audit of player-facing text outside character dialogue
Scope: menus, headings, taglines, console and briefing text, tooltips, empty states, notifications, chapter cards.
- For each string ask: does it instruct, carry a clue, or set character? If none, delete it. Keep functional labels.
- Remove sub-lines under titles, restated instructions, explanatory captions, rhetorical flourishes (neat "X, not Y" pairs, triplets, em-dash asides).
- Console assignment text: keep only what the player must know to act.
- Character dialogue (chat, email, notes): trim padding only; keep voices distinct and human.
- Never change canon.ts values or clue-bearing facts. Update tests and route scripts that assert on changed strings.
- Also verify the Ch1 security question about "Thursday nights" is answerable from a fair in-world hook (calendar, Tally, etc.). If not, add one following the puzzle-hook rule.
- Report: audit/session-reports/16-1.md with counts of strings cut or shortened, no quotes.

## 16-2 [opus] Waveline episodes 1-4 length cut
- Cut transcript and script length by roughly 40-50%. Keep every clue-bearing line, canon fact and emotional beat. Remove repetition, filler, over-explanation. Shorter lines, one idea each.
- Adjust audio timing and length to match.
- Notebook and deduction gates that depend on episode content must still work; run those tests.

## 16-3 [opus] Episode playback visuals
- During episodes 1-4 a small Waveline panel shows code-drawn pixel vignettes synced to script beats. Reuse the 15-4 cutscene and PixelSprite system and ART_STYLE.md. No external assets.
- 3-6 beats per episode, subtle motion, skippable and collapsible, honours reduced motion.
- No information beyond what is said aloud.
- Accessibility and keyboard checks must pass.

## Then
Manager runs the full suite (rerun a failing step once; a second failure stops the round with the tail reported). FINAL: dist:win with publish never, SHA256SUMS, SUMMARY.md Round 16 section (spoiler-free), push. CI skipped (billing).

Manager rules: no report reading unless a reply flags a blocker; tails only; update MANAGER_STATE.md after each step; after 3 steps or heavy context, stop with "HANDOFF: next = <step>".
