# Session 14b report (fix round 14, helper b)

Scope: A3 (a required supervisor chat card missing in Chapter 6) and G1-G4
(strict progression gating, no skip button). Started at HEAD e777d63.
Commits: 4d3da89 (gating, triggers, save repair, tests), 9609b8b (real-UI
check), plus this report.

The owner has finished the game, so this report names story mechanics
plainly. Commit messages, test names and logs stay spoiler-free.

## 1. Roadmap/bug IDs completed

### A3. Root cause: it was a different message

I checked the read-only copy of your save before changing anything.

- **Marcus's "listener tips ... callie_lanternnight.wav ... skip those"
  line (the D6.3 card) WAS delivered in your run.** It is in your Chapter 5
  checkpoint at chat position 11, in Chapter 2. It arrived 35 seconds after
  you last opened episode 2, in the same second as his "here, metadata
  inspector" line, which you triggered by tagging a Relay thread. The chat
  was closed and nothing announced it, so it was easy to miss. But it was
  in the log.
- **The line actually missing from your save is the "west coast trip"
  answer (the D6.2 card).** Marcus only says it if you ask him "How long
  have you been at Afterword?", one of three optional small-talk questions
  in the chat. Your chat history has no replies from you at all, so it
  never came. D6.2 needs it, and its last hint talks about "Marcus's
  early-February west-coast chat" as if it had already been said. Nothing
  in the game ever told you to ask. That is the Chapter 6 softlock.
- **The in-memory test that failed for the manager:** I could not
  reproduce it. Starting from a new game, or from a Chapter 2 start,
  opening episode 2 and letting 35 seconds of game time pass delivers the
  line every time. A store that never had `started: true` set never ticks,
  which would look exactly like the line not arriving. That is the likely
  explanation.

I fixed both lines.

- **The west-coast answer is now on the prologue's must-do list.** The
  prologue cannot end until you have asked Marcus that question. If the
  queue is done without it, a toast says "Something still doesn't add up.
  Check your Notebook.", and the Notebook says: "I don't know the first
  thing about Marcus... maybe I should ask him something in the chat." The
  question stays in the chat as before.
- **The listener-tips line is on Chapter 2's must-do list.** It now fires
  from more places, so reading works as well as listening and the order
  doesn't matter:
  - opening episode 2 in Waveline;
  - opening its script PDF;
  - opening the restored production copies of the same episode (the final
    mix, both script drafts, the cold open);
  - listening to episode 2 past 1:15.

### G1. Hidden must-do list per chapter

- Each chapter can now declare a hidden `mustDo` list in its chapter data
  file (`src/content/chapters/chN.ts`). Each entry has a condition, a
  Notebook line, and (for chat lines) the evidence id.
- **Chapters 1-6:** the chapter ends when its last page is solved AND its
  list is complete.
- **Prologue:** the same rule, but on Marcus's task queue instead of
  pages.
- Solving pages still counts as the "puzzles solved" part of the list.
  Today the lists hold the two chat lines above. A line can only go on a
  list if the player triggers it in that chapter (a test enforces this).
- **What happens when something is missing:**
  - The chapter stays put.
  - It ends by itself as soon as the missing item is done. Nothing else
    has to be redone.
  - A line that is already scheduled counts as on its way, so the
    Notebook doesn't nag about it.
- Chapter Select and the debug jump replay the lists, so started chapters
  are always consistent.

### G2. Nothing later depends on something missable

A new test (`tests/progression-gates.test.ts`) checks every card blank of
every deduction, including all of its accepted alternatives. Each blank
must be obtainable in that deduction's own chapter:

- **File cards:** visible there with only that chapter's tools and the
  flags that can be set there. Chapters 6 and 7 are also checked with the
  whole lockdown in force.
- **Chat cards:** must be on a must-do list of that chapter or an earlier
  one. A reply you could still ask for no longer counts as guaranteed,
  which is exactly the gap you fell into.

The test fails, as it should, if any required line is taken off its list.

### G3. Saves already past a gate

- On load and on the launch restore of the autosave, each required line
  missing from a chapter the save has already passed is put back into the
  chat history where it would have arrived:
  - **A timed line:** at its delay after you last opened a trigger file in
    that chapter, before anything said at or after that moment.
  - **An asked line:** at the end of its chapter, together with your
    question, as if you had asked it then. The choice and its flag are
    recorded too.
- Chat pins are stored by position, so any pinned chat bubble after the
  insertion moves with its message.
- Saves still inside the chapter are left alone; the gate handles them.
  Loading twice changes nothing.

### G4. Notebook pointer lines

- When a chapter is held, the Notebook's Questions tab shows one
  handwritten line per missing item, under the pages.
- The lines are in your voice and name the app, never the file:
  - Chapter 2: "I feel like I'm missing something from that podcast...
    maybe I should go back to Waveline."
  - Prologue: "I don't know the first thing about Marcus... maybe I should
    ask him something in the chat."
- A test checks that every note names an app, uses "I", and contains no
  file name or content id.

## 2. Tests

- npm test: **637 before, 670 after, all passing.**
  - 29 new tests in tests/progression-gates.test.ts.
  - 4 more come from the timed-line tests in tests/pinning.test.ts, which
    now run once per new trigger file.
  - 2 existing tests were updated for the gate: the prologue now needs its
    question, and the store walk-through delivers each chapter's required
    lines.
- New id-only fixture: tests/fixtures/checkpoint-chat.json. It holds your
  checkpoint's chat history shape (chapter, time and sender per line, with
  evidence ids only and no text) and your episode open times, so CI covers
  the repair without your private file.
- npm run test:deductions now also checks the gate in the real UI. In
  Chapter 2 the last solve leaves the chapter held, with the expected line
  in the Notebook. Then:
  - first pass: reading episode 2 in Waveline sends the line;
  - second pass: listening past the mark sends it;
  - each time the chapter moves on by itself.
- Runs on the final code commit (9609b8b, rebuilt), all passing:
  - npm test 670/670
  - npm run build
  - test:shell
  - test:windows: **drag fps with 8 windows 59.3**
  - test:environment
  - test:audio
  - test:probe
  - test:deductions (168 s; 32 of 32 solves, plus the gate check)
  - test:a11y (859 s; keyboard 43/43)
  - test:ui E0, A, B, C, D: each ending reached, epilogue verified,
    renderer errors []
- git status was clean afterwards, apart from this report.
- Diff scan: no placeholders, TODO/FIXME or emoji. Commit messages and
  test names are spoiler-free.

## How your save was checked

- I never read, opened or wrote %APPDATA%. Every game launch used a
  temporary profile.
- The tests copy chapter5.json from the read-only backup into a fresh
  temporary folder, read it from there, and delete the folder afterwards.
- **Results on that copy:**
  - It loads.
  - The west-coast answer is inserted after your last prologue line, with
    your question in front of it.
  - The listener-tips line keeps the same neighbours it had.
  - All your other chat lines are still there, in order.
  - Chapters 5 and 6 then solve to Chapter 7.
- A second test removes the listener-tips line from the copy. On load it
  comes back between the same two messages, at the same in-game second.
- Your autosave is a new game (Chapter 0, 11 seconds in), so the repair
  does not touch it. It still loads.
- The save format is unchanged. The repair only adds missing chat entries.

## 3. Anything not finished, by ID

None.

Not in scope: notifications for chat lines that arrive while the chat is
closed (N1, helper 14c). That would also have stopped the listener-tips line
going unnoticed next to another message.

## 4. Anything Shreya needs to do

- **Decide whether you're happy with this.** The prologue now waits until
  you have asked Marcus "How long have you been at Afterword?". It is one of
  three small-talk questions, and the Notebook line only says to ask him
  something. A player who asks the other two first still has to ask the
  third. The other option is to have Marcus volunteer the line unprompted,
  but that needs new writing, so I didn't do it.
- Nothing to install.
