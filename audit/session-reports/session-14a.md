# Session 14a report (fix round 14, helper a)

Scope: A1 (Recycle Bin deletion time), A2 (Postbox message vs headers cards),
A6 (card matching and a real-UI proof that every deduction can be solved).
Started at HEAD 9787dfb. Commits: 73452ee, 50f880f, afe8f7e, e3bf382, plus
this report.

## 1. Roadmap/bug IDs completed

- **A1 Recycle Bin.** The batch summary row ("Deleted Feb 7, 2026 · 1:47 AM ·
  312 items · all restored") now shows in the default Icons view as well as
  Details, stays after Restore All, and pins by right-click, drag, keys or
  Properties. Bin file rows can be dragged to pin too. A bin file's card
  carries its deletion date and original folder. Restored files show "Date
  deleted" and "Restored from: Recycle Bin" in My Files Properties, and their
  card carries the same line. Any file from the batch is accepted as the
  timestamp card, whether pinned from the bin (path id) or after restoring
  (content id). An emptied bin now says "The Recycle Bin is empty." instead
  of "Nothing matches your search." The professor's last hint names the
  summary row and says any file from the batch works.
- **A2 Postbox.** I could not reproduce "pinning the email gave the headers
  card again" on this build. I tried six scripted orders through the list
  row, the open body and drags. The message and its headers were always two
  separate cards. What I could find was confusing labels: the headers row's
  title starts with the sender name, and the hint said to search that name,
  so the headers row looked like the email itself. Changes:
  - The open email now shows a separate "Received headers" block (when the
    Metadata Inspector is available). That block pins only the headers card.
  - The Properties dialog has Pin/Unpin buttons. For the email it lists the
    header rows and offers both "Pin to Notebook" (the email) and "Pin
    <headers title>".
  - The hint now says "the Received headers of lantern_keeper's email".
  - A regression check pins the pair in both orders from the row, the open
    body and Properties, and each time asserts two distinct cards. It also
    checks that unpinning the headers from inside the open email leaves the
    email pinned.
  - I did not change the headers card's title. Evidence text is covered by
    the protected-content baseline test, so a rename needs your approval
    (see section 4).
- **A6 Card matching.**
  - Each card blank in `src/content/deductions.ts` now has an `accepts`
    list in the content data. Solve, page reveal and the solved-page display
    all use it, with no special cases in components. Solving checks the
    cards actually placed in the blanks, and they must still be pinned.
  - Extra accepted cards, by blank:
    - D1.1 day count: the days.xlsx last row (new: sheet rows are pinnable)
      and the Day 749 voice memo.
    - D1.2 deletion time: every file of the deleted batch.
    - D3.1: the spyware's Network row for the spyware blank, and the
      installer file for "installed from".
  - Every other blank accepts only its answer. I also considered the 2:14
    door code for "Tess arrived at", the email for the IP blank, the order
    without metadata, and the cancelled draft for the deletion time. I
    rejected all four because each would weaken its deduction.
  - The full list per blank, with reasons, is in audit/SPOILERS_DEV_NOTES.md
    (Session 14a).
  - Unit audit (tests/card-accepts.test.ts):
    - every accepted id can actually be pinned;
    - no card fills two blanks on the same page;
    - the alternatives carry the same fact;
    - only the two intended ordinary items are ever accepted;
    - a message and its headers are never accepted for the same blank;
    - every page solves with alternative cards;
    - an accepted card that is no longer pinned does not count.
  - Real-UI proof: new `npm run test:deductions`
    (scripts/verify-deduction-pins.ts), also added as a job in the UI routes
    workflow.
    - For chapters 1 to 6 it starts from a temporary profile with none of
      that chapter's cards pinned.
    - It pins each card through right-click, drag onto the Notebook tab, the
      keyboard menu (Shift+F10) and the Properties dialog, from both list
      rows and open readers.
    - It fills the blanks by dragging from the card tray and with the
      keyboard picker, then solves.
    - It runs two passes: canonical cards in page order, then alternative
      cards in reverse order across the whole chapter. Chapter 5 is the
      exception: the Decryptor arrives mid-chapter, so that chapter goes
      page by page with each page's cards reversed.
    - Result: 32 of 32 solves (16 pages × 2), with 72 pins spread across all
      four gestures and both surfaces. **Runtime: about 130 s locally.** The
      existing reachability unit test (store-level visibility) is kept as the
      fast check.
- **Properties dialog keyboard.** Tab and Shift+Tab now cycle through the
  dialog's buttons (Pin, Close) without leaving it. The keyboard check
  asserts the Pin button is one Tab away, and the contrast check closes the
  dialog by name.

## 2. Tests

- npm test: **624 before, 637 after, all passing** on the final commit. 13
  new tests are in tests/card-accepts.test.ts. The one that loads the owner's
  backup copy runs only where that git-ignored copy exists.
- npm run build: pass.
- Final-commit runs (e3bf382, rebuilt):
  - test:shell pass
  - test:windows pass, **drag fps with 8 windows 59.7**
  - test:environment pass
  - test:a11y pass (858 s, including the keyboard pin sweep)
  - test:audio pass
  - test:probe pass
  - test:deductions pass (130 s)
  - test:ui E0, A, B, C, D all pass: each ending reached, epilogue verified,
    renderer errors []
- git status clean afterwards. Diff scan: no placeholders, TODO/FIXME or
  emoji.
- **Process slip:** two intermediate commits (50f880f, afe8f7e) were made
  while one unit test was failing. The new script wrote its failure
  screenshot outside the shared capture-folder helper. e3bf382 fixed it, and
  the final commit passes everything above.

## Owner's save

- The save format is unchanged. No migration was needed.
- I read only the read-only copy in .scratch/owner-save-backup-2026-11-09/,
  never %APPDATA%.
- A test loads copies of autosave.json and chapter5.json through the game's
  real load path. It asserts both load and that every solved page's blanks
  are still covered by her pinned cards.
- Her checkpoint already contains three batch files pinned straight from the
  bin and the Day 749 memo. All of these now count. Their ids are kept in
  tests/fixtures/checkpoint-pins.json (ids only), so CI checks this too.
- Every game launch used a temporary profile.

## 3. Anything not finished, by ID

None for A1, A2 or A6. A2's reported symptom could not be reproduced; the
fix makes the two cards unmistakable and adds a permanent regression check
(see above).

## 4. Anything Shreya needs to do

- Decide whether the mail headers card should get a new title, e.g.
  "Received headers · a tape from 2009" instead of starting with the
  sender's name. That text is in the protected evidence baseline, so
  changing it needs your OK and a baseline update.
- The new CI job adds about 2 to 3 minutes to the UI routes workflow on the
  Windows runner.
