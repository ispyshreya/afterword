# Session 15-0 report (round 15, helper 0)

Scope: replay feedback R1, R2, R3, R4, R6, R7, R8 (R5 is Phase B).
Started at HEAD 865fa03. Spoiler-free: mechanics and components only;
story specifics are in audit/SPOILERS_DEV_NOTES.md (Round 15 section).

Commits:

- 52ce329: R7, Notebook "Solved" filing rule.
- 05d2697: R2, R3, R8, deduction blank wording, equivalent sources,
  source-kind blank labels.
- 0519a16: R1, note wording, list label, Professor hints for the final
  password.
- 01d09c8: R6, playback label contrast and wider accessibility coverage.
- 756f804: R4, visual clue legibility.
- e35054b: test:deductions second pass picks an alternative card the
  chapter can already reach (R3 added later-chapter alternatives).
- This report.

## 1. Roadmap/bug IDs completed

- R1. One line of an in-game note now says plainly what to take and in
  what order. The cached podcast page already had a numbered season list;
  it now carries a label line above it. Waveline already showed every
  episode's title in its file row (checked; unchanged). New three-tier
  Professor hints for the final chapter's password, shown in the final
  chapter's Notebook page (until the volume is mounted) and under the
  password form; tier 1 names the app and where to look; tier 3 gives every
  step without printing the password. Hints save like page hints and count
  toward hints used. The password in canon.ts is unchanged; a unit test
  proves the list yields the right piece in place. The preservation
  baseline records the owner-requested text change, with a test that
  undoing it restores the old canon hash exactly.
- R2. Every deduction sentence now says which card each value comes from
  ("the <thing> in [card]"); the requested doodle sentence is in place.
  Slots, answers, word options and placeholder order are unchanged
  (labels, tab order and route scripts unaffected). Test: every card blank
  is introduced by "in".
- R3. Every blank's fact was searched across all content, day sheets, logs
  and chat lines. Five more equivalent sources are now accepted (including
  the founder fact from the web team page as well as Console Help/About).
  Sources not added are listed with reasons in the dev notes (only exist
  after every page is solved, not pinnable, or would let one card fill two
  blanks of a page). Tests: each equivalent is accepted and solves the
  page.
- R4. No overlay element exists over album photos: the earlier lock-like
  shape was the old notebook drawing, already replaced by the owner's
  commit. A new test checks album tiles are only picture and caption. The
  two notebook drawings share identical pixels (verified by render).
  Visual audit fixes: reader pictures now at integer 2x (320px, was 1.5x);
  a one-pixel portrait detail darkened to about 2.3:1 against skin (was
  about 1.05:1); the doorbell frame's figure redrawn so its wrist detail is
  legible. Tests cover each.
- R6. The episode reel's "Playing" label sat in cream on the light shared
  transport bar; the bar now uses the dark screen colour. test:a11y now
  opens Reel and Waveline playing, paused, ended, with a hovered and a
  keyboard-focused control, at every corruption level (10 new states). A
  unit test pins the transport colour pairs.
- R7. A card files under Solved only if a solved page used it and no
  unsolved page (any chapter) still accepts it; pinned-but-unused cards
  stay active. Tests: pin every future card early, solve pages in order.
- R8. Blank labels now name the card's source kind (web page, email,
  message, voicemail, log entry, photo, document, plus recording, settings
  page and calendar entry where none of those fit); mixed sets read "a
  source". A classifier (src/content/sourceKinds.ts) reads each card's
  source; a test holds every blank to the kind of all its accepted cards,
  including the R3 additions.

Owner saves: the read-only 2026-11-11 backup verified against its
SHA256SUMS; copies in a temp folder load (autosave, previous autosave,
checkpoint), every solved page stays satisfied. The backup was not
modified and %APPDATA% was not touched.

## 2. Tests

- Unit: 797 before, 820 after (53 files), all passing.
- Full check list, all passing: build; test:ipc; test:shell; test:windows
  (drag fps with 8 windows 161.7); test:environment; test:a11y (6 corruption
  levels, 34 reader states, 0 missing, 0 contrast failures, lowest normal
  text 4.81:1, lowest large 3.81:1); test:audio; test:probe;
  test:deductions (all pages solved by real pin gestures, 0 renderer
  errors); routes E0, A, B, C, D (0 renderer errors each).
- Notes: test:environment failed once on a transient Dropbox lock (EBUSY
  on its Vite cache) and once on the corkboard pan step; it then passed
  twice in a row with no code change. test:deductions failed on the first
  run (pass 2 tried a later-chapter alternative); fixed in the script and
  passing.

## 3. Not finished

- R5 is Phase B by plan.
- Two cosmetic picture/text mismatches found in the audit are recorded in
  the dev notes and left unchanged (not needed by any deduction).

## 4. For Shreya

- R8 uses three labels beyond your list where none fit: "a recording"
  (voice memos and tapes), "a settings page" and "a calendar entry". Say
  if you would rather fold them into your seven.
- The one-pixel portrait detail is now a darker colour so it can be seen;
  check it looks right to you on your next play.

## R9 (owner follow-up)

1. Done. One line of a voicemail now uses the owner's exact replacement
   wording; the rest of that voicemail is unchanged (captions and voice
   timing are derived from the same text). One supporting Corkboard card
   arrives in the voicemail's chapter. The board got a fourth row so the
   card does not sit under the board photograph. Baselines: the canon hash
   is updated; scoped tests undo exactly this one line and match the
   earlier canon, evidence and content-cut hashes; a leak-table entry and a
   test keep the card to its chapter. The design doc still quotes the old
   line (not edited); placement reasoning is in the dev notes.
2. Tests: 820 before R9, 821 after, all passing. Checks run after R9, all
   passing: npm test, build, test:audio, test:deductions, test:probe,
   test:environment (Corkboard), test:a11y (0 contrast failures, 0 missing
   states), routes E0/A/B/C/D (0 renderer errors each).
3. Nothing unfinished for R9.
4. For Shreya: on your next play, check that the new voicemail line and
   the new research-board card read the way you want.
