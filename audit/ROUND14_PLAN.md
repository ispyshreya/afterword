# Round 14 plan (from the owner's first blind playthrough)

Private working document for helpers. Some item examples name story details,
so this file is not public-facing text. Commit messages, README, CHANGELOG and
anything public must stay spoiler-free. Reports to the owner may describe
story mechanics plainly (she has finished the game).

Round 15 (new puzzles, stealth, ending cutscenes) comes after this round.
Don't start Round 15 work, but don't build anything that would block it.

## A. Bugs found in real play (fix first)

A1. Recycle Bin: after "Restore All" the deletion time vanished from the bin,
and the Ch1 deduction needed a "Recycle Bin batch" card the player couldn't
find. The deletion time must stay pinnable after restoring (visible batch
summary row in the bin AND restored files' Properties), and ANY file from that
deletion batch must be accepted as the timestamp card.

A2. Postbox: with an email's "Received headers" card already pinned, pinning
the email from the list or the open body produced the headers card again; the
email card only appeared after unpinning headers. Email and headers must
always be separate cards with distinct titles, pinnable in any order from the
list row, the open body and Properties.

A3. A Marcus chat message required as a card in Ch6 was never delivered in
real play, softlocking Ch6. Fix its trigger (players who read instead of
listen, or open things in another order, must still get it). See section G for
the gating that makes this impossible to miss.

A4. Drafts Send was blocked by "can't send while under executor review" with
nothing telling the player what unlocks it. Keep the gate but make it clear:
disabled Send with a plain-words tooltip/inline note, plus a nudge when the
condition is met.

A5. The Afterword Assist chat window was hard to reopen once closed. Reopen
from the taskbar, the tray ghost, the Start menu and the Console.

A6. Card matching is too strict. Audit all deductions: every card a reasonable
player could pin for a blank is accepted (e.g. the Day 749 memo OR the
days.xlsx last row; any batch file; email from list/body/Properties). Replace
store-level pins in the reachability test with REAL UI pin paths (right-click,
drag, keyboard) in several orders, and prove every deduction is solvable that
way.

## G. Strict progression gating (owner's choice: NO skip button)

G1. Each chapter has a hidden must-do checklist (files opened, recordings
played, chat messages received, puzzles solved). The chapter cannot end until
all are done. Required chat messages are triggered by player actions in that
chapter and must be in the chat log before the chapter can end.

G2. Nothing a later chapter requires may depend on something the player could
have missed earlier. Add a test that proves it for every required item.

G3. Saves already past a gate missing an item (like the owner's) get the
missing chat message delivered into history in its original place on load.

G4. When the player tries to finish a chapter with something missing, the
Notebook adds a handwritten line in the player's voice pointing at the app, not
the file (e.g. "I feel like I'm missing something from that podcast...").

## N. Notifications and new-item dots

N1. Marcus messages while the chat is closed: toast with his avatar and first
line + message sound; unread counter on the chat's taskbar button and the tray
ghost; clicking the toast opens the chat at that message.

N2. Red dots for NEW things only: My Files when a drive/folder appears (new
item highlighted until opened); Console tool tiles when a tool unlocks AND the
app it affects (e.g. Decryptor -> Notes); any app receiving new mail, messages,
voicemail or desktop files. Dots clear when the new item is opened.

N3. Dots must never single out which item is important (clue-neutral). Add a
test proving dots depend only on newness.

## B. Notebook and guidance

B1. Layout: open questions always visible at the top (or side-by-side with
cards); cards newest-first by default; no long scrolling between questions and
pins.

B2. Each deduction's sentence and blanks are visible from the start of its
chapter, with each card blank labelled by type ("a timestamp", "a document",
"a message", "a person", "a photo"). Word-choice options stay hidden until the
player has pinned at least one card for that page.

B3. After solving, the page collapses into a plain-language fact (e.g. "The
officer on duty when Eli Voss died was Marcus Dunleavy."). Cards it used move
into a collapsed "Solved" section. By the end the Questions tab reads like a
case summary.

B4. When Marcus's task queue empties, nudge the player to the Notebook (a
Marcus line or toast). Professor's first hint tier names which app to look in.

B5. The permanent Notebook drop target on the taskbar must look clearly
different from the Notebook window button (e.g. a pin icon / "Pin here").

## P. Offline playtest log

P1. Opt-in setting (off by default) that records locally: time per chapter,
hints used per question, wrong solves, time since last progress. A "Copy my
playtest report" button in Settings puts a plain-text summary on the
clipboard. Never any network; no story text in the report beyond chapter
numbers and question IDs.

## C. Content cut (target about 1 hour first playthrough)

C1. Cut content to what the story needs plus 2-3 believable decoys per
required item (same type, same week, written in Wren's voice so they're still
enjoyable). Cut photos, emails, messages, calendar events, notes, cached pages
and Recycle Bin entries accordingly; early chapters especially light. Keep
every required clue, all canon values, endings and passwords. Update
volume/repetition tests to the new targets instead of deleting them.

## H. Housekeeping

H1. After all items: npm run dist:win and regenerate release/SHA256SUMS.txt to
match the new installer and portable exe.

## Process

- Order: A1+A2+A6 (14a), A3+G (14b), A4+A5+N (14c), B (14d), P (14e),
  C (14f), H (manager).
- The owner's real save must keep loading after every change (compatible
  format, migration if needed). Never touch her save files. A read-only copy
  for migration tests is in .scratch/owner-save-backup-2026-11-09/ (git-ignored).
- Manager verifies each helper on the final build: npm test, build, shell,
  windows, environment, a11y, audio, probe, all five routes, drag fps >= 55,
  git status clean. Max 2 continuations per helper; root-cause any timeout.
  Push and confirm all CI workflows green after each.
- At the end, append a "Round 14" section to audit/session-reports/SUMMARY.md.
