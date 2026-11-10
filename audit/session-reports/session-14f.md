# Session 14f report (fix round 14, helper f)

Scope: C1, the content cut (target about one hour for a first playthrough).
Started at HEAD 26c8e9c. Commits:

- 3940705: the ordinary archive cut, task targets, old-save loading.
- 16411cc: the Recycle Bin batch (folder rows, raw files).
- 85f55f9: the proof tests and the volume report.
- This report.

The owner has finished the game, so this report names story mechanics
plainly. Commit messages, test names and logs stay spoiler-free.

## 1. Roadmap/bug IDs completed

### C1. Content cut

**What was kept**

The game now keeps:

- everything the story needs;
- two or three ordinary items of the same kind around each needed item,
  from the same week. These are Wren's own existing texts, mail, notes and
  photos. Nothing was rewritten.

**The required set, built from the game itself (tests/required-content.ts)**

An item is required when it is any of these:

- evidence;
- any card a deduction blank accepts, including every alternative in the
  accepts lists;
- a chat trigger: the episode 2 recording, its script and the four
  production copies that send Marcus's listener-tips line;
- named by id in game logic or a UI check script. This covers chapter
  rules and tasks, chat, hints, people reveals, puzzles, tools, endings,
  the save repair and media tables. It catches quoted ids and table keys.
  That is how the three page clips (karaoke, recipe, room-tone) and the
  festival map were found;
- named by file name in text the game shows. For example, the readme names
  the cat photo;
- counted whole by a task: the Port Ellery album and all eight episodes;
- carrying a canon value: a password, the coordinates, the IP, the
  endpoint, an executor number, or 749;
- protected authored content: the shared calendar, the release-day event
  and the special photos;
- Wren's research notes and pages (ordinary-looking text that uses the
  investigation's vocabulary).

Before the cut that came to 117 items. All 117 survive byte for byte.

**How the decoys were chosen**

The rules were applied by a script, and the tests check the result:

- **Same week.** For each required item, keep two or three non-required
  items of the same type from the same Monday-to-Sunday week. Types are
  mail, draft, mail rule, text burst, photo, calendar event, note, cached
  page, voice memo and home file.
- **Nearest.** If its week held fewer than two candidates, keep the nearest
  ones within 31 days.
- **Folder and kind neutrality.** Every folder that holds a required item
  keeps at least two ordinary items, so no folder points at its clue. Drafts
  keep three, so the Owen draft is never one of two. The same rule applies
  to file folders in My Files and to file kinds: hi.mp4 is never the only
  video, and the voicemail is never the only voice message.
- **Listed contacts.** Every Relay contact the app lists keeps the
  conversation nearest a required message.
- **Whole units.** Text bursts are kept or cut whole. A mail thread keeps a
  run of its opening messages, so no kept email quotes a removed one.

**Exception rule (no decoys)**

These types have nothing of the same kind to stand beside them, so they get
no decoys:

- one-of-a-kind records: Marcus's chat lines, days.xlsx, the MedDrop order
  and its metadata, Hearth Home logs, processes, Pulse records, console
  pages, the corkboard, and the deleted-batch record;
- one-off recordings: the 2009 tape, the union tape and the outro;
- archive items from 1999, 2009 and 2010. No ordinary item from those years
  exists.

**Counts before and after**

Content items by type. Words are body text. Each count includes the
required items of that type.

| Type | Before (items / words) | After (items / words) |
|---|---|---|
| Emails | 313 / 19,401 | 30 / 1,675 |
| Drafts | 9 / 637 | 4 / 287 |
| Mail rules | 4 / 110 | 3 / 83 |
| Relay messages | 637 / 6,344 | 27 / 396 |
| Photos | 143 / 755 | 17 / 149 |
| Calendar events | 135 / 1,639 | 46 / 507 |
| Notes | 41 / 2,994 | 21 / 1,523 |
| Cached web pages | 33 / 1,863 | 26 / 1,460 |
| Browser history visits | 165 | 36 |
| Voice memos and other recordings | 13 / 880 | 7 / 445 |
| Home-folder files | 41 / 2,252 | 29 / 1,685 |
| Episodes | 8 / 4,634 | 8 / 4,634 (all required) |
| Readable Season 2 files (scripts, production) | 304 / 19,428 | 15 / 5,411 |
| Season 2 files with no text (names only) | 0 | 289 |
| Records (chat, sheet, orders, logs, ...) | 17 | 17 (unchanged) |
| **All content items** | **1,700 / 61,360 words** | **252 / 18,678 words** |

The after-cut contents, in more detail:

- Mail: 12 threads remain, each 1 to 3 messages.
- Relay: 23 ordinary lines remain, and every contact still has a
  conversation.
- Photos: 11 ordinary photos remain. The Chapter 1 task is now "Catalog 10
  photographs", and the statements task is now "Tag 3".
- Recurring meetings: 15 evenings remain.

**Rows a player meets per chapter**

Every list row counts: items, history visits and Season 2 file names.

| Chapter | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Before | 1,476 | 311 | 24 | 21 | 15 | 10 | 4 | 4 |
| After | 195 | 309 | 24 | 16 | 15 | 10 | 4 | 4 |

- The Chapter 1 figure is mostly the 289 raw Season 2 file names.
- In the Recycle Bin those 289 names are now 8 folder rows.
- Chapters 2 and later were already mostly required content.

**Recycle Bin (the A1 rule)**

The batch still holds all 312 files (canon count), with:

- the same names, folders, sizes and deletion time;
- every file's hash unchanged.

The summary row still reads "312 items". How the lighter list works:

- **Folder rows.** The bin lists the batch as the season folder's 8
  subfolders: episodes, scripts, edit, interviews, music, research, admin
  and tape. On a desktop, a deleted folder also stays one entry.
- **Restoring.** Restoring a folder restores all its files. Restore All
  works as before.
- **Search.** Searching the bin for a file name finds its folder.
- **Pinning.** A folder row pins with the batch's deletion time, by
  right-click, drag or keys.
- **Accepted cards.** Folder rows are added to the "any file from the
  batch" acceptance. Every file's own path, restored id and old bin id is
  still accepted. Your three pinned batch files still count.
- **What stays readable.** After a restore, 23 files can be read: the 8
  episodes, the 8 scripts, the four episode-2 production copies (chat
  trigger), and the three production files your checkpoint had pinned (as
  decoys).
- **Raw files.** The other 289 files are raw production material. They
  keep their name, size and folder, and open to a details view: "No
  preview available" for documents, "No transcript was made for this
  recording" for audio. They pin as their file with the deletion time.

**Measured reading and listening time**

Method: `npm run report:content` (scripts/content-volume.ts). The model:

- required items are read in full at 220 words a minute, once each (an
  episode is not counted again as its script);
- a player opens a share of the ordinary items and glances at every list
  row (1.5 s);
- each deduction page costs 3 minutes, and each chapter 4 minutes of
  tasks, chat and set pieces. That is 80 minutes in total, before and
  after;
- the share of ordinary items opened (21%) was fitted once, so that the
  pre-cut content reproduces your real Chapter 0 to 4 time (2 h 19 min,
  from the playtime in your checkpoint).

| | Before | After |
|---|---|---|
| Read everything at 220 wpm | 4 h 39 min | 1 h 25 min (about 1 h 3 min without the scripts, which repeat the episodes) |
| Model, whole game | 3 h 31 min | 2 h 18 min (2 h 37 min if a player opens every remaining item) |
| Model, content-driven part (minus the 80 fixed minutes) | about 2 h 11 min | about 58 min |
| Model, Chapters 0 to 4 | 2 h 19 min (fitted) | 1 h 33 min |

What this means:

- The content part of a first playthrough is now about one hour.
- The model's whole-game figure stays above one hour because of its 80
  fixed minutes for 16 deduction pages and 8 chapters of tasks. That part
  is not content, and this item does not change it.
- The 80 minutes is an assumption, not a measurement. Your own Chapter 3
  alone took 78 minutes, mostly on one page.
- What is left that costs the most time is required: the episode
  transcripts (about 21 minutes if heard in full) and the puzzles. See
  section 4.

**Protected-content baseline**

- The session-7 baseline is untouched.
- New snapshot tests/fixtures/content-before-cut.json holds, for all
  1,700 pre-cut items, 165 visits and 312 batch files: ids, metadata and
  hashes. It holds no text.
- The tests prove that every kept item, visit and batch file hashes the
  same, and that nothing is new. The cut is removals only.
- Positional tables keep removed entries as `...retired(n)` (or a line
  count in Relay), so kept items keep their ids, dates and metadata.

**Saves made before the cut**

- On load (src/engine/state/retiredIds.ts), an id from a cut family that no
  longer names an item is dropped from pins, opened files, tags and kept
  photos.
- A pinned production file whose text was cut becomes its file card
  instead. That card has the same deletion time and is still accepted.
- Nothing outside those families is touched: chat pins, Tally rows, door
  frames and file paths are left as they are.

**Volume tests updated to the new targets (not deleted)**

- Collection sizes.
- Camera roll: subset of the baseline ids in order, unique time and size
  per photo, no scene dominating.
- Calendar: unique titles, recurrence and overlap rules.
- Message timing (adjusted for small threads).
- Mail variety.
- Postbox folder floors: at least two in every folder.
- Notes and history counts.
- Reserved vocabulary.
- Readable text: floors per app, plus a new ceiling of 5,000 distinct
  words.
- Voice and video counts.
- Drafts at least 3.
- Recycle Bin content.
- Wipe list counts.

UI checks updated:

- the environment check (camera roll, Professor album, contact sheets);
- the route script's restore count;
- the deduction script, which now pins a bin folder row.

## 2. Tests

- npm test: **736 before, 750 after, all passing.**
  - 13 new tests in tests/content-cut.test.ts:
    - the required set survives unchanged, and nothing references a cut id;
    - every accepted card can still be pinned;
    - removals only;
    - the batch is intact;
    - the decoy rules: per item, per-week cap, every kept item justified,
      folder neutrality;
    - old saves, using id-only fixtures and the backup copy;
  - 1 test added by the recycle-content restructure (folder rows).
- npm run build: pass.
- Runs on the final code commit 85f55f9 (rebuilt):
  - test:environment: pass
  - test:deductions: pass. 32 of 32 solves in 166 s, with "bin: folder row
    pinned by keys". Renderer errors 0.
  - test:shell: pass (shell, notification and playtest checks)
  - test:windows: pass, **drag fps with 8 windows 60.0**
  - test:audio: pass
  - test:probe: pass
  - test:ipc: pass
  - test:ui E0, A, B, C, D: all pass. Each ending was reached, the epilogue
    verified, and renderer errors were [].
  - test:a11y: pass. 0 contrast failures at every corruption level
    (17,250 text pairs), 0 keyboard issues (708 controls), 0 clipped
    surfaces, 0 missing states. Keyboard pinning 43/43, including the
    Recycle Bin row, batch record and reader.
- git status was clean afterwards, apart from this report. Check output
  went to git-ignored scratch.
- Diff scan: no placeholders, TODO/FIXME or emoji. Commit messages and
  test names are spoiler-free.

## How your save was checked

- I never read, opened or wrote %APPDATA%. Every game launch used a
  temporary profile.
- The tests copy chapter5.json and autosave.json from the read-only backup
  into a temporary folder and load them through the real load path.
- **Checkpoint results:**
  - It loads in Chapter 5 with the same solved pages.
  - Its one pin of a removed item (a Devan text) is dropped. Your other 31
    pins stay, in order: the three batch files, the spam text, the note and
    the door frame.
  - Your opened-file and tag entries for removed items are dropped. You had
    opened every Relay message: 652 of 739 entries named removed items.
  - Every solved page's blanks are still covered by your pins.
  - The page facts still show (14d test).
  - The save still solves through to Chapter 7 (14b test).
  - The west-coast line repair still lands in the same place.
- **Autosave:** it is a new game, and it loads unchanged.
- **CI coverage without your files:** tests/fixtures/checkpoint-ids.json
  (new) holds only the ids your checkpoint refers to (opened files, kept
  photos, tags). Together with checkpoint-pins.json it gives CI the same
  check.
- The save format is unchanged. Loading only filters ids.

## 3. Anything not finished, by ID

C1 is done. One part of its target is not met by the cut alone; see the
first point in section 4.

## 4. Anything Shreya needs to do

- **The one-hour target.**
  - The content you read and hear is now about one hour.
  - The estimated whole playthrough is about 2 h 20 min. It is not one hour
    because of puzzle and task time, which this item does not cut.
  - If you want the full game near one hour, the options are:
    1. lighter chapter tasks;
    2. fewer or quicker deduction pages;
    3. making full listening to the eight episodes optional. Their
       transcripts are required by tasks today.
  - Your choice.
- **Raw Season 2 files.** 289 of the 312 batch files now show only their
  details when opened. Say if you would rather they were not listed at all.
  The bin count of 312 is canon, so they would still have to exist
  somewhere.
- **Bin folder rows.** The bin now shows 8 folders instead of 312 files.
  Say if you prefer the old flat list. With the cut, most of those rows
  would be raw files.
- **Task targets.** Chapter 1 now asks for 10 photographs (was 40) and 3
  bank statements (was 6).
- Nothing to install.
