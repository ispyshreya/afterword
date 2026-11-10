# Changelog

All notable changes to Afterword. This file describes components and
mechanics only; it contains no story details.

## 1.0.0

The first release: an offline, single-player desktop mystery for Windows
x64, shipped as an installer and a portable executable.

### The game

- A contractor portal (main menu) with New assignment, Continue, Load,
  Settings, an Endings gallery, Chapter Select and an About & credits page.
- A pastel pixel-art desktop operating system with sixteen apps, an
  Executor Console of investigation tools, a Notebook (Evidence,
  Questions, People and Timeline), deduction pages, three tiers of hints,
  eight chapters and five endings.
- Six levels of visual corruption that change the desktop as the
  assignment goes on.
- All art, portraits, wallpapers, music, ambience and sound effects are
  generated in code; nothing is downloaded.

### Investigation

- Evidence looks like every other item: anything can be pinned to the
  Notebook from its right-click menu or by dragging it onto the Notebook
  tab. Deduction pages open once something relevant is pinned.
- What the Notebook, the people list and the report forms show is driven
  by what the player has found, so nothing appears before its time.
- Story beats run from per-chapter rule tables and chat scripts, with one
  event bus for files, apps, searches, pins, replies, tools and time.
- Per-chapter task lists with live counters in the console.

### Desktop and apps

- Windows keep their position and size, resize from every edge and
  corner, minimize to their taskbar tab, maximize, and animate open and
  closed. At most twelve windows are open at once.
- My Files is a real explorer: folder tree, back/forward/up, typed paths,
  icons and sortable details views, whole-device search, and a Recycle Bin
  with real restore.
- Authored ordinary life throughout: mail, messages, notes, browsing
  history, photos, calendar and health data, with variety checks in the
  test suite.
- Animated boot sequence (skippable after the first time), chapter title
  cards, choreographed set pieces, film grain, glitch bursts and an
  animated cursor at high corruption. Every effect has Reduce Motion and
  Reduce Flashing variants.

### Sound

- Seven music tracks with layered voices, 16-bar-plus melodies that vary
  on each loop, tension that follows corruption, 3-second cross-fades and
  deliberate silences.
- Twenty-four sound effects, five ambience layers, per-character voice
  blips, a mixed and limited master bus, and a Sound Test in Settings.

### Saves, safety and stability

- Atomic autosaves, three manual slots, a chapter checkpoint and
  settings, each keeping its previous version; a damaged save falls back
  to the last good one. A save waits and retries if another program
  (such as an antivirus scan) briefly holds the file.
- Chapter Select and gallery replays run in their own save slot and never
  touch the main run. Starting a new assignment asks first.
- Error boundaries around every window and the whole game.
- The game window can only show the game: dropped files, links,
  redirects and new windows are refused.
- Dates are time-zone independent (tested under several zones).
- A local-only error log (rotated, in the save folder) with a Copy log
  button in Settings. The game never connects to the internet.
- An opt-in playtest log in Settings, off by default: active play time
  per chapter, hints and wrong solves per question and time since the
  last progress, kept in the save folder. Copy my playtest report puts a
  plain-text summary (numbers, chapter numbers and question ids only) on
  the clipboard; switching the log off offers to clear it.

### Accessibility

- Text size 100%, 115% and 130%; transcript speed; Reduce Motion; Reduce
  Flashing; CRT mode toggle; fullscreen (F11).
- Keyboard: Esc closes the focused window, Ctrl+N opens the Notebook,
  Ctrl+F focuses search, Enter fills a focused deduction blank. Every
  control in every app is reachable by keyboard, named, and shows a
  visible focus ring.
- All text meets WCAG 2.1 AA contrast at every corruption level, and no
  text is cut off at 115% or 130% text size. Long file names show an
  ellipsis and their full name as a tooltip.

### Performance

- Window drags stay at 55 frames per second or more with eight windows
  open.
- The animated high-corruption cursor no longer restyles the whole
  desktop on every frame; idle frame times match the uncorrupted desktop.
- Apps load on demand and are preloaded in idle time.

### Quality checks

- Unit tests for logic, content, saves, the spectrogram, reachability of
  every clue, early-reveal leaks, repetition budgets, time zones, audio
  mix levels, and a canon-consistency scan of every string in the game.
- Scripted checks that play every route to its ending and drive the
  shell, window manager, environment and audio in the built app, run on
  Windows in continuous integration.
- Check scripts write their captures to a git-ignored scratch folder by
  default.
