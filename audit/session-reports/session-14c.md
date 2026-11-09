# Session 14c report (fix round 14, helper c)

Scope: A4 (Drafts Send gate), A5 (reopening the chat), N1 to N3
(notifications and "new" dots). Started at HEAD b1c8617. Commits: 66f4f31
(all three items, which share the toast area and the taskbar), plus this
report. The owner has finished the game, so this report names story
mechanics plainly. Commit messages, test names and logs stay spoiler-free.

## 1. Roadmap/bug IDs completed

### A4. Drafts Send

- The gate is unchanged: sending opens only in Chapter 7, with TIDEPOOL
  mounted and the wipe running.
- Send is now **disabled** until then. A note under it (also its tooltip
  and its screen-reader description) says in plain words what it waits for:
  - Chapters 0 to 6, every draft: "Sending is paused while this device is
    under executor review. It stays paused until the last part of the
    assignment, so nothing here needs sending yet."
  - Chapter 7, not mounted: "... It opens after TIDEPOOL is mounted and
    Afterword begins the wipe."
  - Mounted, wipe not started: "... It opens when Afterword begins the
    wipe, which starts on its own soon."
  - Wipe running: the Owen draft says "Sending is open. This draft can go
    now." The other drafts stay disabled and say only scheduled mail can go.
- **Nudge:** when the wipe starts, a toast says "Postbox can send again:
  Drafts are no longer paused." (added to the chapter 7 wipe rule).
- Until the wipe every draft shows exactly the same note, so the note never
  points at the Owen draft. A test checks this for every chapter.
- The text lives in `src/content/sending.ts`.

### A5. Reopening the chat

- **Taskbar:** a permanent "Chat" button (new speech-bubble icon) next to
  Notebook. It opens the chat, minimizes it when focused and restores it.
  The chat no longer also appears among the window tabs.
- **Tray ghost:** now opens the chat. It used to open the Case File, which
  is still reachable from the console's "Assignment details" link and the
  Start menu.
- **Start menu:** "Chat" was already listed. It now gets a dot when there
  are unread lines.
- **Console:** a new "Chat with Marcus" link in the console footer, with
  the unread count.

### N1. Chat notifications

- A Marcus line delivered while the chat is closed or minimized shows a
  toast with his portrait, his first name and the first line of the
  message. The existing chat message sound plays (through the normal sound
  settings).
- **Bursts fold together.** There is only ever one chat toast. Lines that
  arrive while it is up join it ("2 new messages"). It stays up 6 s after
  the latest line, 15 s at most. The system toast sits above it, so at most
  two toasts are ever on screen.
- Clicking the toast opens the chat with that line scrolled into view,
  focused and briefly outlined.
- **Unread counter** on the taskbar Chat button, the tray ghost and the
  console link. Opening the chat clears it. It is stored in the save.
- Under Reduce Motion the toast appears without animation (checked in the
  real UI). The toast is a button with a full accessible name and sits in
  a polite live region.
- This would also have stopped the listener-tips line going unnoticed in
  your run (see 14b).

### N2. "New" dots

A red dot marks something that appeared while you were playing and that
you have not opened yet.

- **Postbox:** new mail (bold row plus dot, and a dot on its folder).
- **Relay:** threads with new messages, including voicemail.
- **My Files:** new folders and drives (the hidden `.cache` folders when
  Show Hidden is on, the restored Season 2 folders, T: when mounted). The
  folder is highlighted in the file pane and the folder tree. Its parent
  folders get a hollow ring meaning "holds something new".
- **Desktop:** the late shortcuts (READ_ME_LISTENER.txt, TIDEPOOL).
- **Console:** the tile of a newly unlocked tool, plus the app it changes:
  - Vault Hint Reader: Lockbox
  - Recovery: Recycle Bin
  - Metadata Inspector: Postbox and Relay
  - Show Hidden: My Files
  - Decryptor: Notes
- **Where dots show:** desktop icons, Start menu programs and taskbar tabs
  all get a dot when their app holds something new. A collapsed console
  shows a dot too.
- **Clearing:** a mark clears when you open the thing itself (the mail,
  the thread, the folder, the shortcut, the tool tile). A tool's dot on an
  app clears when you open that app.
- **Not new:** a new game, a load, Chapter Select and the launch restore
  mark nothing. Only changes during play count, including a new chapter.
- **Accessibility:** dots are drawn, not text, so control names are
  unchanged (all UI scripts still find them by name). Each marked control
  is described as "New since you last looked" (or "Holds something new").

### N3. Dots are clue-neutral

- The mark logic (`src/content/news.ts`, `src/engine/systems/news.ts`)
  only compares what is visible before and after. It marks everything of
  a kind that appeared.
- New tests in `tests/news.test.ts`:
  - For every chapter step, the marks equal exactly the set of things that
    became visible.
  - With every clue marker stripped from the content (evidence ids, canon
    events), the marks are identical.
  - The news code imports no module that knows the answers (evidence,
    deductions, pins, canon, endings, progression) and reads no clue
    field.

## 2. Tests

- npm test: **670 before, 694 after, all passing.** 22 new tests in
  tests/news.test.ts, 2 in tests/shell-components.test.ts.
- New real-UI check `scripts/verify-notifications.ts`. It is now part of
  `npm run test:shell` and is also available as `npm run test:notify`. It
  has 27 checks, including:
  - no marks or unread count after a restored save;
  - all four ways to reopen the chat;
  - the disabled Send button and its note;
  - toast, unread counts, click-to-line and Reduce Motion;
  - tile, app and folder marks, and their clearing.
- Final runs on 66f4f31 (rebuilt):
  - npm run build: pass
  - test:shell: pass (shell and notification checks)
  - test:windows: pass, **drag fps with 8 windows 59.7**
  - test:environment: pass
  - test:a11y: pass. 0 contrast failures at every corruption level, 0
    keyboard issues, 0 clipped surfaces, keyboard pinning 43/43.
  - test:audio: pass
  - test:probe: pass
  - test:ui E0, A, B, C, D: all pass; each ending reached, epilogue
    verified, renderer errors []
  - test:deductions: also run, all solved (170 s), renderer errors 0
- git status was clean afterwards, apart from this report.
- Diff scan: no placeholders, TODO/FIXME or emoji.

## How your save was checked

- The save gains two optional fields:
  - `fresh`: the unopened new marks;
  - `chatSeen`: how much of the chat has been read.
- A save without them (yours) loads with nothing marked and every chat
  line read. Lines the 14b repair puts back into history count as read.
- A new test copies autosave.json and chapter5.json from the read-only
  backup into a temp folder. It loads both through the real load path and
  asserts:
  - same chapter;
  - no marks;
  - no unread lines.
- A second test checks the same with a synthetic old-format save, so CI
  covers it without your files.
- I never read or wrote %APPDATA%. Every game launch used a temporary
  profile.

## 3. Anything not finished, by ID

None.

## 4. Anything Shreya needs to do

- **Decide whether you like the tray change.** The tray ghost used to open
  the Case File and now opens the chat. If you would rather it kept the
  Case File, the chat is still on the taskbar, the Start menu and the
  console.
- **Decide about chapter starts.** A new chapter can dot several apps at
  once, because everything that appears in it counts as new. Mail stays
  dotted until each new message is opened, like an unread inbox. If that
  feels busy, an option is to clear an app's item dots when the app is
  opened.
- Nothing to install.
