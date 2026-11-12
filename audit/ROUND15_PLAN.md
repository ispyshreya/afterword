=== ROUND 15 PLAN (save as audit/ROUND15_PLAN.md) ===
Rules: content consistent with BUILD_SPEC Section 3 + canon.ts; visuals follow
docs/ART_STYLE.md; every puzzle taught in-world (Wren's notes, file names,
Marcus lines, a handwritten Notebook line in the player's voice), 3-tier
Professor hint (tier 1 names the app), plugged into Round 14 gating and
dots/notifications, unit tests + route coverage. No tutorials, no skip buttons.
Story specifics go in audit/SPOILERS_DEV_NOTES.md.

Puzzles: D1 (Ch1) security-question account reset from Wren's life facts.
D2 (Ch2) "corrupted" text file is audio; rename extension. D3 (Ch3) Waveline
reverse + 0.5x; a message only makes sense that way. D4 (Ch4) paint-style app,
brightness/contrast reveals writing in a dark photo. D5 (Ch4) Corkboard red
string rebuilds the night's timeline in order. D6 (Ch5) set system clock back to
open a time-locked note (no canon/save breakage). D7 (Ch5) Properties > Previous
versions shows an earlier draft. Trim deductions to major "aha" moments; never
stack a big puzzle and big deduction at one chapter end.

Stealth: S1 Ch3 LED blinks and Marcus reacts within seconds to what was opened
(2-3x, friendly, never explaining). S2 tray ghost eyes open when watched, closed
when not; fan hum rises when watched. S3 after the 2nd time, a handwritten
Notebook line notices the link. S4 Ch4 Wren's note: she waited "for the dark".
S5 Ch5 opening a sensitive item while watched: pointed question + item re-locks
~60 s, never game over. S6 Marcus status cycles to "away"; LED off then.
S7 Ch6-7 getting caught speeds lockdown / shortens wipe timer. S8 Professor
tier 1: "Professor hides under the desk when the little green light is on."
Reduce Flashing applies to the LED.

M1 Ch6 ghost cursor renames a file / drags evidence to trash while the player
watches; recoverable (Previous versions / Recycle Bin); never destroys required
items permanently.
O1 ~20 s skippable cold open: black, the night's log times ticking, files
vanishing, "connecting to device WREN-MBP...". O2 each chapter ends on a small
sting (LED flick, off Marcus line, a new file).
E1 Wipe climax: escalating glitch, windows melting off-stage, Marcus in caps,
files flying to trash, fake crash -> black -> reboot into ending.
E2 Animated pixel-art epilogue cutscenes per ending (good ending: Owen opens the
email, airport arrest, police at Afterword, a woman walks into a sheriff's
office with her brother, Episode 9 recording with Callie at the mic per R5);
ending A closes on the player's own webcam light turning on.
E3 Closure moments for Devan and Owen. E4 Reduce Motion/Flashing throughout.
T1 Trailer/screenshot mode (debug builds and --capture only): hide cursor/HUD,
loop and jump to set pieces. H1 dist:win + regenerate release/SHA256SUMS.txt.
Order: 15-0 = R1-R4, R6-R8; 15-1 slice = S1-S3, S8, D2, D6, then CHECKPOINT.
Phase B: E1-E4 (+R5), then D1, D3, D4, D5, D7, S4-S7, M1, O1-O2, T1, H1.

Puzzle hook rule (every desktop puzzle, D1-D7 and any later one): declare it as
a `DesktopPuzzle` in its chapter file's `puzzles` list (src/content/rules.ts).
It needs (1) a hook that sends the player there: a Marcus surface task, a Wren
note or a new-item dot (Round 14 dots); (2) an open Notebook question that
appears when the player first meets the puzzle and turns into a short answer
in the player's voice once solved; (3) a payoff item that helps with one of
the same chapter's deduction pages. The record also carries the must-do item
and the three-tier Professor hint. tests/puzzle-hooks.test.ts checks every
registered puzzle has all three parts and that its question opens and
resolves.
