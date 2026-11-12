# AFTERWORD

AFTERWORD is an offline, single-player desktop mystery set in the retro-inspired Bramble OS. As a contractor tasked with closing accounts, saving photographs, and wiping a laptop, you browse simulated apps, examine digital traces, and collect observations in a private notebook to piece together what was left behind.

**SPOILER WARNING: this repo contains the full story and puzzle solutions**

Copyright (c) 2026 Shreya Panchal. All rights reserved. The source is visible for viewing only; the story, characters, writing, art, and audio are not licensed for reuse. See [LICENSE](LICENSE).

## Development

Install Node 20 LTS and run `npm ci`, then `npm run dev`. The Electron window opens automatically. `npm test` runs the logic tests; `npm run build` typechecks and builds.

## Windows executable

Run `npm run dist:win` on Windows to produce `release/Afterword Setup 1.0.0.exe` and `release/Afterword-1.0.0-portable.exe`. Builds are unsigned; Windows SmartScreen can warn on first launch: **More info → Run anyway**. Only run builds from a source you trust.

The Windows builds GitHub Actions workflow runs on Windows with Node 20; download the Afterword-Windows-x64 artifact from its run. Linux/macOS cross-builds require Wine. No internet connection is used by the packaged game. All fonts are bundled; art and audio are procedural.

Saves live at `%APPDATA%/Afterword/saves/`: `autosave.json`, `slot1.json` through `slot3.json`, and `settings.json`. Each write keeps a previous version and atomically replaces the current file. Errors are logged locally to `%APPDATA%/Afterword/logs/afterword.log` (rotated at 256 KB, three files kept); Settings > Copy log copies it. Settings also has an opt-in playtest log (off by default, stored in `saves/playtest.json`): it counts active play time per chapter, hints and wrong solves per question, and time since the last progress, and Copy my playtest report puts a plain-text summary of numbers, chapter numbers and question ids on the clipboard. Switching it off offers to clear it. Nothing is ever sent over the network.

Double-click desktop icons, or use the bramble menu. Right-click anything and choose Pin to Notebook, or drag it onto the Notebook taskbar tab. With the keyboard: Tab to anything (in message threads, the chat log and long lists Tab stops once and the arrow keys move within), press Enter to open it, and press Shift+F10 or the menu key for the same menu; the arrow keys, Enter and Esc work inside it. Enter on a message, a document or a photo opens its menu. Ctrl+N opens the Notebook: your pinned cards, open questions, and the deduction pages that open once you have pinned something relevant. Drag a card into a blank to answer, or focus the blank and press Enter to choose from your cards. Ask Professor offers three hint tiers. F11 toggles fullscreen. Esc closes the focused window.

Autosaves run at chapter changes, solved deductions, and every two minutes. Settings includes three manual save slots. Closing the native window opens the Save & Quit dialog. Settings also controls text size, transcript speed, motion, flashing effects, CRT mode, and the audio buses.

Ctrl+Shift+D opens the debug menu in development. For a packaged build, launch `Afterword.exe -- --debug`, then use that shortcut. The first `--` separates Electron's own Node flags from game arguments. The portable build accepts the same arguments. Ordinary production launches hide debugging.

## Verification

`npm test` runs the logic, content, save, and real-signal spectrogram tests. `npm run test:ipc` exercises the Electron save boundary in an isolated temporary profile. `npm run test:ui` plays through the normal UI to Ending C. In PowerShell, set `$env:AFTERWORD_ENDING='D'` (or `E0`, `A`, `B`, `C`) to check another route. These automated runs use known answers and skip epilogue holds; they do not measure a fresh player's completion time. `npm run test:shell` checks the game shell, notifications and the playtest log (`npm run test:playtest`) in the built app: the window stays on the game, outside files can't be dropped in, shortcuts don't open windows over the portal, Chapter Select runs in its own save slot, and gallery replays leave the current run alone. `npm run test:windows` checks the window manager in the built app: a dragged and resized window keeps its place and size through minimize, maximize and other windows closing, resizing stops at 360×240, the 13th window closes the oldest one with a notice, and desktop icons never overlap. It also saves desktop screenshots at 1280×720 and 2560×1440. CI also runs the test suite on Linux under several time zones (`.github/workflows/tests.yml`).

Release checks: `npm run test:a11y` measures WCAG contrast of every visible text at corruption 0-5, keyboard access and focus in every app, and clipping at 115% and 130% text, with readers and the context menu open as well as on initial views; it ends with `npm run test:keyboard`, which pins from every surface with real key presses and confirms the card in the Notebook. `npm run test:probe` re-runs the audit probe. `npm run measure:perf` measures cold start and idle CPU and frame times per corruption level (`AFTERWORD_PERF=memory` runs the long-session memory check). `npm run test:offline` drives a packaged build for ten minutes of play while sampling every network socket it owns once a second (`AFTERWORD_APP_EXE` names the exe); this is socket sampling, not a packet capture. The five route scripts, the keyboard check and the probe also run on Windows in CI (`.github/workflows/ui-routes.yml`); set `AFTERWORD_APP_EXE` to play a packaged exe and `AFTERWORD_ROUTE_MINUTES` to stop after that long.

`scripts/layout-check.ts`, `scripts/portable-check.ts`, and `scripts/debug-check.ts` check the packaged Windows build. Test profiles are separate from normal player saves.

Every check script writes its screenshots, recordings and reports to the git-ignored `.scratch/` folder, so a check run never changes a tracked file. To write into the tracked folders instead (`audit/screenshots/`, `audit/test-results/`, `build/`), set `AFTERWORD_CAPTURE_TRACKED=1` or pass `--capture-tracked`. The per-script variables `AFTERWORD_ROUTE_SCREENSHOTS`, `AFTERWORD_DESKTOP_SCREENSHOTS`, `AFTERWORD_ENVIRONMENT_SCREENSHOTS`, `AFTERWORD_SETPIECE_FRAMES`, `AFTERWORD_PORTRAIT_OUTPUT`, `AFTERWORD_PROBE_OUTPUT` and `AFTERWORD_BUILD_CAPTURES` send one script's output to any folder you name. The list lives in `scripts/capture-dirs.ts`.

Windows build preparation automatically extracts the Windows resource-editor tools without the macOS symlinks that otherwise require elevated privileges. Application code and fonts are bundled into the renderer; duplicate development packages are excluded from the executable.

See [PLAYTEST_NOTES.md](PLAYTEST_NOTES.md) for design decisions, verification results, and remaining human acceptance checks. The story's account closures, cached websites, email handoffs, and deletions are simulated locally.
