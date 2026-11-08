# Session 13f report (fix round 13, helper f)

Scope: AW-051 (keyboard pinning; matrix rows J5, F7, F8), roadmap 4.6 (keyboard
checks with real key presses, reader and menu accessibility states; rows J6,
C22) and roadmap 4.4 (offline sampler root cause and a full packaged run).

Leftover work from the interrupted helper: built on, not reset. The idea was
right (focusable surfaces, a roving tab index, keys for the menu) but it had
real gaps, all fixed here:
- The roving stop was tracked by list index, so it shifted when a list changed,
  and a removed item dropped focus out of the window.
- A chat bubble with focus was pulled away by new messages, and sending a reply
  by keyboard lost focus.
- Space on a reader opened the menu instead of scrolling.
- Focus returned to the bubble rather than to the control inside it.
- Enter on the chat avatar opened its menu at the screen corner.
- New windows did not take keyboard focus, so "keyboard only" still needed a
  mouse to reach anything.
- Its check script clicked to open apps and was not wired into anything.
The script and the roving hook were rewritten.

ContextMenu.tsx rewrite: kept, and justified. The menu entries moved into a pure
list (`menuActions`) so they can be tested, and the keys were added. Labels,
order and actions match the old markup line for line. The runtime check also
drives the mouse path: same entries, no focus ring after mouse use, no scroll
jump when focus returns.

What changed (by component and mechanic):
- src/engine/os/keyboard.ts: pure key decisions and `useRovingFocus`, keyed by
  item identity. There is always exactly one tab stop while the list has items.
  A deletion hands the stop to the item that took its place, a replaced list
  (thread or filter) starts over, and if the focused item is removed focus moves
  to its neighbour. In a chat log the stop follows the newest bubble only while
  the player is elsewhere; new messages never move focus or scroll a bubble being
  read by keyboard.
- Context menu: Enter (on non-buttons), Shift+F10 or the menu key open it. Arrows,
  Home, End, Enter, Esc and Tab work inside it, and it owns those keys while open,
  so Esc never reaches the window beneath. Focus returns to what opened it, or to
  the control inside it, or to the active window if that has gone. The Properties
  dialog keeps focus and returns it.
- Enter on a control inside a message (play button, link, select) stays with that
  control; the arrow keys inside one do not move the list.
- Windows: keyboard focus follows the active window, back on the control last used
  in it. A press on a window is left to the browser, and a text field being typed
  in keeps focus. Tab with focus lost starts in the active window. Closing the last
  window from the keyboard returns to what opened it.
- Roving lists: Relay, Chat, Postbox, Recycle Bin and the generic item list.
- Small fixes found on the way: Quick Access folder now has the same menu as other
  folders; a press on a title bar now closes an open menu; the card list with no
  cards takes focus on Close; a wrong deduction answer no longer rebuilds the page
  (that dropped focus).
- Accessibility fixes the wider sweep found (real failures, style kept): selected
  row preview and device card subtitle opacity 0.75 to 0.85 (were 4.03:1); hidden
  files and folders opacity 0.55/0.6 to 0.85 plus a slant so they still read as
  hidden (were 2.6:1 to 3.62:1). Notebook card, people and timeline text now follow
  the text-size setting.

Surfaces, from a grep of openContext and startPinDrag. All below were pinned by
real key presses in the built app, with the card confirmed in the Notebook, then
unpinned, unless marked otherwise.
| Surface | Result |
|---|---|
| Relay message, Chat bubble, Chat avatar | pinned |
| Postbox row and reader; Notes row and reader | pinned |
| Snapshots grid photo and large photo | pinned |
| Waveline row and reader; Driftwood page row and reader | pinned |
| Calendar month event and week event | pinned |
| My Files file; Recycle Bin row, reader and batch record | pinned |
| Corkboard card and reader | pinned |
| Process viewer: Processes row and Network row | pinned |
| Hearth Home log entry and saved frame | pinned |
| Pulse, Tally and MedDrop readers; file viewer reader; Reel video frame | pinned |
| Desktop file icon (late shortcut) | pinned |
| My Files folder in the tree, folder icon, desktop app icon | menu by keys (these have no Pin, by design) |
| Reader header drag handle | drag only; the reader itself pins by keys |
| Taskbar Notebook drop target | drag only; the menu's Pin is the keyboard path |
| Notebook tray and evidence cards (drag into a blank) | keyboard path is the blank's card list: checked |
| Generic item list (router fallback) | same row code, but no route reaches it in normal play: not run |

Also checked by key presses: arrows, Home, End and one tab stop in a thread; thread
switch; filter down to nothing and back; removal of the focused message during the
wipe; chat growth while holding an older bubble (same node, same scroll, one stop;
the log stays an aria-live region); Enter, arrows and the menu key on a play button;
all three menu keys on a message and a bubble; Tab and Properties; Open from a menu;
filling deduction blanks and solving a page, including a wrong answer first.

Would it have caught the original defect? Yes. With the focus props removed from
messages and bubbles, the check fails: "Tab never reached a target" on Relay and
Chat, 6 of 43 checks failing.

Sweep (npm run test:a11y): reader states 23 (text, image, audio, sheet, video, file
viewer, messages, Notebook pages and card list) and menu states 7 (default, keyboard
on an entry, ticked tag, Properties), at corruption 0-5; clipping and text size at
115% and 130%. A missing state now fails the check. test:a11y ends with the keyboard
check, which also runs alone as npm run test:keyboard and as a new "Keyboard pinning"
job in .github/workflows/ui-routes.yml. Accessibility has no other CI job.

Results: 16,146 text pairs, 0 contrast failures, 1,217 controls with 0 keyboard
issues, 0 clipped, 0 text-size issues, 0 missing states.
| Scope | Pairs | Lowest normal | Lowest large |
|---|---|---|---|
| Initial views | 6,354 | 4.73:1 | 3.81:1 |
| Readers | 5,124 | 4.73:1 | 4.10:1 |
| Menus | 4,668 | 4.73:1 | 11.46:1 |
Each corruption level: 2,691 pairs; lowest normal 4.81:1 (levels 0-3), 4.73:1 (4-5);
lowest large 3.81:1.

Offline sampler root cause, measured by running the original script for 3 minutes:
- Fixed sleep plus sample cost. Mean interval 1,220 ms (median 1,247, p95 1,297), not
  1,000. Per call: Get-Process 6-16 ms, Get-NetTCPConnection about 205 ms (631 on the
  first), Get-NetUDPEndpoint 76-127 ms, Add-Content 0-6 ms. That alone caps 600 s at
  about 490 samples, so a slightly slower machine falls under 480. The audit's 473
  fits this (inference; I did not rerun the audit's machine state).
- A second defect that hid the true number: the old filter looked for lines ending in
  "=0", but PowerShell writes CRLF, so samples with no game process counted as active.
  In the 3-minute run it reported 173; the true number was 145, with 28 idle samples
  after the game had closed.
- Gaps between relaunches were not the cause: none showed as a processes=0 sample in
  that run (longest interval 2.6 s). Sampler start-up was not the cause either (408 ms
  to the first sample in the final run). The driver's budget was: relaunch time came
  out of the play time.

The fix:
- Samples run on absolute 1 s slots; an overrun skips its slots and never doubles up.
- The sampler holds one flushed file handle and stops when the driver says so.
- Each stage's play window starts once the game is up.
- The threshold is unchanged (80% of play time, 480 samples for 10 minutes).
- These now fail the check: a sampler that dies or never starts, a non-zero exit, a
  reported error, zero samples, a stall over 15 s, duplicate slots, a sample count
  mismatch, the game already running at the start, any line that does not parse or
  classify, and a package older than dist/.
- Address classification is now strict: real loopback ranges only. A 127-prefixed
  lookalike or a host name is invalid, which fails. IPv6-mapped addresses are judged
  by their IPv4 address. "0.0.0.0" and "::" are reported as wildcard local binds, not
  remote peers.

Final offline run: package rebuilt with npm run dist:win from c4584fc, full 10 minutes
of play, default settings. 631 samples, 627 with the game running (needed 480), 4 with
no game process; mean interval 1,000 ms, max 1,027 ms; sample cost mean 222 ms, p95
272 ms, max 937 ms; 3 gaps with no game process, longest 2 s, total 5 s; 2,504 socket
lines, all loopback or no peer; 0 wildcard binds; 0 outbound. PASS.

Limits, stated plainly:
- The offline check is 1 Hz socket-table sampling, not a packet capture and not a
  disconnected-machine test. A socket opened and closed between samples would not be
  seen, and UDP tables show no datagram peers.
- Key presses are real browser input events sent through the test driver, not a
  physical keyboard. No screen reader was run: for the aria-live log I checked that
  bubbles are not rebuilt and the region stays, not what a screen reader announces.
- Notes, Waveline, Driftwood, Snapshots, My Files, Calendar and Corkboard rows remain
  one Tab stop each, which works but takes many presses in a long folder.
- The context menu and window chrome do not follow the text-size setting, by design.
  Clipping there was checked; scaling was not required.
- The new CI job has not run yet (nothing is pushed by this helper).
- Not verified, and outside this helper's reach: a clean Windows 10/11 machine, a
  standard account, a packet capture or disconnected-machine test, an independent
  2-hour soak, and a blind human playthrough.

Commits: c6f0946 (AW-051), 43b0b8f (keyboard and sweep checks), c4584fc (offline), then
this report.

1. Roadmap/bug IDs completed
   - AW-051; roadmap 4.6 reader and menu coverage with keyboard-driven checks (J5, J6,
     C22, F7, F8); roadmap 4.4 sampler root cause and full-length run. The 4.4 items
     needing other machines or a packet capture stay open, as listed above.

2. Tests: counts before and after, all passing yes/no
   - npm test before: 556 tests in 40 files, all passing
   - npm test after: 624 tests in 42 files, all passing (yes)
   - npm run build: passing
   - test:audio, test:shell, test:environment, test:probe: pass
   - test:windows: pass, drag 59.7 fps with eight windows
   - test:a11y: pass (numbers above); test:keyboard: 34 surfaces, 31 pinned with the card
     confirmed, 3 menu only, 43 of 43 checks
   - test:offline, full length on the rebuilt package: pass (numbers above)
   - npm run test:ui with AFTERWORD_ENDING=E0, A, B, C, D: all five verified, zero
     renderer errors

3. Anything not finished, by ID
   - 4.3, 4.4, 4.5 and 4.7 parts that need a clean machine, a standard account, a packet
     capture or disconnected machine, a separate 2-hour soak, or a human player: not done.

4. Anything Shreya needs to do (decisions, installs), in plain words
   - Nothing for this work. If you ever want the stronger network proof, it means running
     the game with the machine's network unplugged or under a packet capture, which needs
     you or a separate setup.
