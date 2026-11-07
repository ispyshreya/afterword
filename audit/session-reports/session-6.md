# Session 6 report: make it feel like a real computer

## 1. Roadmap/bug IDs completed
- Roadmap 2.1 (window manager): AW-009, AW-010, AW-035, AW-050.
- Roadmap 2.2 (real filesystem): AW-029, AW-030, and the rest of AW-042 (`content/filesystem.ts` is now wired up, not dead code).
- Roadmap 2.3 (real Recycle Bin): AW-014.
- Roadmap 3.4 (OS feel): AW-036, AW-037, AW-046, AW-047, AW-049. AW-033 and AW-034 were already fixed in an earlier session and still pass their shell checks.
- AW-045 (bundle split).

What changed, by component and mechanic:

**Window manager**
- Every window's position and size (x, y, w, h) now lives in the window state. A drag or resize writes to the screen while you move and commits to state when you let go, so nothing snaps back.
- Windows open by growing out of the icon or button you clicked.
- New windows use a smart cascade that never puts a window exactly on top of another one's corner. The chat docks bottom-right.
- All four edges and all four corners resize, with a minimum of 360×240. The browser's built-in corner resize is gone.
- Position and size are kept through focus changes, other windows closing, minimize/restore and maximize/restore (by button or title-bar double-click).
- Animations:
  - Maximize and restore animate the bounds.
  - Minimize flies the window along a curve to its taskbar tab, and restoring flies it back out.
  - Closing a window gives a six-pixel pastel puff.
  - Letting go of a drag gives a 2px settle bounce.
  - Reduce Motion turns all of these off.
- Window limits:
  - Opening a 13th window closes the oldest window that isn't focused and shows a toast explaining why.
  - File viewers are one window per file, six at most.
- Taskbar tabs show which window is focused and which are minimized. Clicking the focused tab minimizes it, like a real taskbar.

**Filesystem (My Files)**
- My Files is now a real explorer over a canonical folder tree. It includes:
  - every key path from BUILD_SPEC section 11
  - folders for recipes, taxes, recovery, Music/Voice Memos, picture albums and Videos
  - a hidden cache folder
  - the intake folder, which appears only when it has something in it
  - the mounted drive
- Folders that would be empty stay out of the tree until they have contents.
- Navigation:
  - Back, Forward and Up all work.
  - There's an expandable folder tree.
  - The address bar shows the real path. You can type a path into it, and it accepts forward slashes, any letter case, `~` and a trailing slash.
- Views:
  - Icons view.
  - Details view with Name, Type, Size and Modified columns. Click a column header to sort.
- The status bar shows the object count and total size.
- Search covers the whole device.
- Opening files:
  - Single-click selects a file. Double-click or Enter opens it in its own viewer window.
  - Recordings open in Waveline and videos in Reel.
  - Photos open with their picture.
  - Files with no preview say so plainly.
- "Show hidden" only takes effect while its console tool is available. When the lockdown locks that tool, hidden files hide again (AW-030).
- About twenty ordinary authored files were added (recipes, recovery lists, insurance, receipts, videos and so on) so folders aren't empty. None of them is a clue.
- The console's Catalog object counts now come from the real tree.

**Recycle Bin**
- An authored manifest of the deleted production folder: 312 believable files with real names, sizes, original folders and the deletion time. It includes raw tapes, interview parts and transcripts, edit sessions and stems, music cues, research scans, release forms and artwork.
- There are no "copy N" entries anywhere. A test enforces this.
- Details view has Original Location and Date Deleted columns and groups items by deletion time.
- Restore works on the selected item, and Restore All restores everything. Restored files fly out of the bin to their folder and land in My Files with a short highlight.
- Afterword Recovery restores a copy and keeps the deletion record. Restored rows are marked "Restored" in the bin instead of disappearing.
- Restoring single files brings back only those files. Restore All (or restoring the last file of the batch by hand) completes the chapter task.
- The console's Recovery tile now opens the Recycle Bin instead of restoring everything silently.

**OS feel**
- Tray: wifi, volume (opens Settings), battery and an Aftie icon. The clock already showed the real weekday; that's kept.
- Start menu:
  - It slides up with its items staggered.
  - It has a Programs grid, a Search box that finds programs and files, and a Documents list of recently opened files.
  - It also has Contractor portal and Shut Down….
  - Esc and clicking outside close it.
- Context menus:
  - Every file and list item has Open, Pin to Notebook, Properties, Copy text and Tag. This covers My Files, the Recycle Bin, Postbox, Notes, Snapshots, Waveline, Calendar, Driftwood, Hearth Home, Processes, Corkboard and the generic lists.
  - Folders and desktop shortcuts have Open and Properties.
  - Properties shows type, location, size and dates.
- Calendar has a custom month picker (previous/next buttons plus a pop-up grid of months) in place of the browser's date control.
- Custom cursors:
  - an I-beam
  - a busy cursor (a spinning shell while windows open)
  - a closed-hand drag cursor
  - resize arrows
  - the dripping arrow from corruption level 4 (off with Reduce Motion)
- Desktop:
  - A grid allocator gives every icon, including the late-game ones, its own cell in a 12-row grid. Icons never overlap and never shift when others appear or fade.
  - The first desktop is less crowded: icons are smaller and in two columns, and the brand mark and sticky note have been moved.
  - The Case File opens to the right of the icons, clear of them.

**Bundle (AW-045)**
- Each app is code-split and loads on first open. All apps preload in idle time once the desktop is up.
- Libraries and content tables get their own chunks.
- The largest chunk is now about 206 kB (it was 585 kB), and the build no longer prints the size warning.

**New tests**
- `tests/os-feel.test.ts` has 29 tests. They cover:
  - window placement, resizing, clamping and eviction
  - the icon grid and the Case File placement
  - every spec path being navigable
  - the folder gating
  - Show hidden respecting the tool, including after lockdown
  - the address normalizer
  - the bin manifest: count, names, no copies, canon time, per-item restore and Restore All
  - the store's restore action
  - start menu recent documents and search
  - the month stepper, the tray, the cursors, the window animations and the context-menu Open entry
- `scripts/verify-windows.ts` (`npm run test:windows`) is the new Playwright test in the built app. It shows that a dragged and resized window keeps its exact geometry through:
  - focus
  - closing other windows
  - minimize/restore
  - maximize/restore, by button and by title-bar double-click
  It also checks the 360×240 minimum, the 13th-window eviction toast, that windows don't stack, that icons don't overlap, and that the Case File is clear of the icons. It saves `audit/screenshots/desktop-ch0-1280x720.png` and `audit/screenshots/desktop-ch0-2560x1440.png` (Chapter 0 first desktop, no spoilers).
- Updated: `tests/evidence-markup.test.ts` preloads the now code-split apps. `scripts/playthrough.ts` now:
  - double-clicks files to open them
  - uses the bin's Details view for the deleted-batch record
  - restores from the bin (per item and Restore All)
  - plays the video by double-clicking it

## 2. Tests
- Before: 294 tests in 18 files.
- After: 323 tests in 19 files.
- All passing: yes. `npm test` and `npm run build` pass.
- All five route scripts pass (`npm run test:ui` with E0, A, B, C and D), with no renderer errors.
  - Ending D passed on its first run. It did not time out, so no timeout fix was needed this session.
- `npm run build` passes with no chunk-size warning.
- `npm run test:shell` passes: all 18 checks.
- `npm run test:windows` passes: all 19 checks.

## 3. Anything not finished, by ID
- Nothing from this session's list is open.
- The work went into one commit rather than one per roadmap item. The window manager, explorer, bin, start menu and context menu share the new geometry, file-opening and properties code, so separate commits would not each build on their own.

## 4. Anything Shreya needs to do
Nothing. No installs or decisions needed.
