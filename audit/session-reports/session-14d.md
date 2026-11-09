# Session 14d report (fix round 14, helper d)

Scope: B1-B5 (Notebook and guidance) and the owner decisions D1, D2 and D5
(D3: no work, the test:deductions job is kept). Started at HEAD f80c8f5.
Commits: b4c5954 (D1 + D2), c902814 (D5), 3f333fd (B1-B5), 073cebb and
375e687 (keyboard, text-size and check-script fixes for the new layout),
plus this report. The owner has finished the game, so this report names story
mechanics plainly. Commit messages, test names and logs stay spoiler-free.

## 1. Roadmap/bug IDs completed

### D1. The west-coast line (Marcus offers it himself)

- Marcus now says it in passing, right after "5 for mom. that's gonna mean
  a lot to her :)", when you keep the fifth photo for the family. That is a
  required prologue task, so every run gets it.
- New card text (E_MARCUS_WESTCOAST, title unchanged, "Early February
  trip"): "I'll sign them off for the archive in a bit. sorry if I'm slow
  today, inbox is still a disaster from my west coast trip in early feb
  lol. family thing. bear with me :)"
- Checked against canon and the existing chat: present day is Mar 23, 2026;
  Marcus says he's in Boston in his greeting; the trip is early February;
  Wren lived in Portland, Oregon.
- The prologue no longer waits for the small-talk question. "How long have
  you been at Afterword?" is still there. Its answer is now plain chat ("since
  the very beginning! Danny and I go way back. feels like forever and five
  minutes at the same time lol"). It never repeats the trip; a test checks
  that no later answer shares a four-word phrase with the aside.
- The line stays on the prologue's must-do list. Its Notebook pointer, if it
  is ever missing, now reads: "I feel like Marcus was in the middle of telling
  me something… maybe I should look at the chat again."
- A save made inside the prologue after the photos were already kept (before
  this change) hears the line on its next tick.
- **Load-time repair (14b) updated.** For a save already past the prologue,
  the line is now put right after the "5 for mom" message, at the same time,
  with no question in front. If that message is not in the history, it goes
  at the end of the prologue. In your checkpoint "5 for mom" is your last
  prologue line, so the line lands in the same spot as 14b's repair, but
  without your question in front of it.
- D6.2's blank still accepts the card. The last hint still says "Marcus's
  early-February west-coast chat".
- The small-talk question was removed from Chapter Select's replay and from
  the UI scripts.

### D2. Headers card title

- E_PORT_ELLERY_IP is now "Received headers · a tape from 2009".
- D3.3's last hint names it by that title.
- Scripts find the card by id, so none needed a change.
- **Protected baseline.** The evidence hash is updated. A new test,
  `evidenceOutsideOwnerEdits`, proves these two fields are the only ones that
  changed: the D1 card body and this title. I also checked that putting the
  old values back reproduces the old hash exactly.

### D5. Dots

- An app's icon dot (desktop icon, Start menu, taskbar tab, and a console
  tool's mark on the app it changes) means "something arrived since you last
  opened this app". It clears when you open the app, or click its taskbar
  tab.
- Inside the app, each new item keeps its own marker (bold row, dot, folder
  highlight) until that item is opened.
- Something that arrives in the app you are looking at (the window in front)
  does not dot that app's icon. The items inside are still marked.
- **Clue-neutral.** Icon dots are computed from the marks alone: a place is
  dotted when it gains any mark. A new state field `appNews` records this.
  Saves from before it (including 14c-era saves) start by dotting every
  place that already holds a mark. Your saves have no marks, so nothing is
  dotted.
- Tests:
  - tests/news.test.ts: 6 new tests. The dotted apps after a chapter step
    equal exactly the places that gained marks. Opening an app clears its
    dot but keeps the item marks. Tool marks clear with the app. The app in
    front is not dotted. The dot logic reads no clue fields. Old saves
    migrate.
  - Live check (verify-notifications, part of test:shell):
    - after opening My Files, its desktop icon, taskbar tab and Start menu
      entry are not dotted, while the new folders inside are still marked;
    - the app in front when a tool arrives is not dotted.

### B1. Layout

- The Questions tab, top to bottom:
  - the chapter's pages, in order (open questions first);
  - any held-chapter notes;
  - a "What I know so far" case summary of earlier chapters.
- The card tray stays beside the pages (sticky), so there is no scrolling
  between questions and pins.
- Cards are newest first in the tray, the keyboard card list and the
  Evidence tab. The Evidence tab sort defaults to "Newest first"; the old
  order is "Oldest first".

### B2. Sentences and typed blanks from the start

- Every page of the current chapter shows from the start: title, the neutral
  question, and the full sentence.
- Each card blank shows the kind of card it takes, also as its
  screen-reader description:
  - "a timestamp", "a document", "a message", "a person", "a photo";
  - plus "a record", "a recording", "a web page" and "a program", where
    those fit better.
  - The full list per blank is in the private dev notes.
- Word blanks show a dotted gap, with the note "The word choices appear once
  I've pinned a card for this page." The dropdowns appear once a card for
  that page is pinned (the existing reveal rule).
- Card blanks accept drops and the keyboard picker before that.
- A page after an unsolved one shows its sentence, with its blanks disabled
  and "Finish the question above first."
- Ask Professor is available on every open page, including before any card
  is pinned.

### B3. Solved pages become facts

- A solved page folds into one plain-language sentence with a SOLVED stamp.
  The stamp and confetti still play when you solve it in front of you.
- The page's cards sit in a folded "Cards I used" list under the sentence.
- In the tray, cards that solved pages used move into a collapsible
  "Solved (n)" group. The Evidence tab has the same group. Typing in the
  tray filter opens the group when a solved card matches.
- These cards can still be used: some cards fill blanks on two pages (the
  1:30 AM heart-rate card, for example). The keyboard card list always lists
  every card.
- Earlier chapters' pages appear as facts grouped by chapter title, under
  the open pages. In Chapter 7 the Questions tab is the intro plus all 16
  facts, which reads as a case summary.
- The facts are in your plain voice. The times and names come from canon.
  Each fact contains the page's word answers, and every time it gives for a
  timestamp blank matches that card's time; tests check both. Examples:
  - "The officer on duty when Eli Voss died was Marcus Dunleavy. He is the
    same man as Marcus Hale."
  - "Wren's files were deleted at 1:47 AM, after she had already died.
    Someone else deleted them."

### B4. Guidance

- **Queue empty.** When Marcus's work queue is complete in Chapters 1-6 and
  a page is still open, a toast says "Your work queue is clear. The Notebook
  still has open questions." It shows once per chapter.
  - I used a toast rather than a Marcus line. A toast never changes the chat
    log, and it never puts words in Marcus's mouth that clash with his later
    persona.
- **First hints.** Professor's first hint on every page now names the app
  to look in, for example "Professor sniffs at the Recycle Bin, then wanders
  over to Postbox." A test checks that each first hint names an app holding
  one of that page's accepted cards.

### B5. Taskbar pin spot

- The permanent drop target is now a dashed pink "Pin here" spot with a new
  pixel thumbtack icon. It highlights while you drag over it, and its
  tooltip explains both uses. Clicking it still opens the Notebook (Ctrl+N
  unchanged).
- The open Notebook's own window tab keeps the normal tab look.
- Pinned items now fly to the "Pin here" spot.
- The UI scripts drag onto `.taskbar .pin-drop`.

## 2. Tests

- npm test: **694 before, 716 after, all passing.**
  - New: tests/notebook-pages.test.ts (10 tests, including the owner
    checkpoint).
  - 6 D5 tests in tests/news.test.ts.
  - Extra prologue and repair tests in tests/progression-gates.test.ts.
  - A baseline-scope test in tests/repetition.test.ts.
  - Chat tests rewritten for the new delivery.
  - The pinning page tests rewritten for typed blanks with hidden choices.
- npm run build: pass.
- test:deductions (updated): every page solved by real pin gestures, both
  passes, in 168 s.
  - It now also asserts each empty blank shows its card kind, and that a
    solved page shows its fact.
  - It fills blanks through the tray filter, which opens the Solved group,
    or through the keyboard list.
  - Renderer errors: 0.
- Final-commit runs (375e687, rebuilt):
  - test:shell: pass (shell and notification checks)
  - test:windows: pass, **drag fps with 8 windows 59.7**
  - test:environment: pass
  - test:audio: pass
  - test:probe: pass
  - test:a11y: pass. 0 contrast failures at every corruption level, 0
    keyboard issues, 0 clipped surfaces, 0 missing states, keyboard pinning
    43/43.
  - test:deductions: pass (169 s, renderer errors 0)
  - test:ui E0, A, B, C, D: all pass; each ending reached, epilogue
    verified, renderer errors []
- **The first a11y run failed, and I fixed it before finishing:**
  - blanks on a page waiting for the one above were unfocusable controls;
    they are now plain labels;
  - the Evidence tab's folded cards had hidden buttons;
  - an off-screen text clipped at larger text sizes;
  - a faded blank failed contrast;
  - the keyboard and state checks now open the Solved fold by keys.
- git status clean afterwards. Diff scan: no placeholders, TODO/FIXME or
  emoji.

## How your save was checked

- I never read, opened or wrote %APPDATA%. Every game launch used a
  temporary profile.
- Tests copy chapter5.json and autosave.json from the read-only backup into
  temp folders and load them through the real load path.
- **Results on those copies:**
  - Your checkpoint loads in Chapter 5.
  - Every page you solved (D1.1 to D4.2) shows as a fact in the case
    summary.
  - Chapter 5's pages show with typed blanks.
  - The west-coast line is inserted right after your "5 for mom" message.
  - Your other messages keep their order.
  - The save still solves to Chapter 7.
  - Both files load with no dots and no unread lines.
- The save format is unchanged, apart from one optional field (`appNews`)
  that older saves fill in on load.

## 3. Anything not finished, by ID

None.

## 4. Anything Shreya needs to do

- **Read the new card line** (D1) and the facts (B3) when you next play, and
  say if any wording should change. The facts are in-game text only.
- **The queue-clear nudge is a toast, not a Marcus line.** Say if you'd
  rather Marcus said it in chat.
- Nothing to install.
