# AFTERWORD

You close accounts, save photographs, and wipe the laptops people leave behind. Wren Castellano's laptop should be another ordinary assignment. An offline, single-player desktop mystery in Bramble OS.

## Development

Install Node 20 LTS and run `npm ci`, then `npm run dev`. The Electron window opens automatically. `npm test` runs the logic tests; `npm run build` typechecks and builds.

## Windows executable

Run `npm run dist:win` on Windows to produce `release/Afterword Setup 1.0.0.exe` and `release/Afterword-1.0.0-portable.exe`. Builds are unsigned; Windows SmartScreen can warn on first launch: **More info → Run anyway**. Only run builds from a source you trust.

The Windows builds GitHub Actions workflow runs on Windows with Node 20; download the Afterword-Windows-x64 artifact from its run. Linux/macOS cross-builds require Wine. No internet connection is used by the packaged game. All fonts are bundled; art and audio are procedural.

Saves live at `%APPDATA%/Afterword/saves/`: `autosave.json`, `slot1.json` through `slot3.json`, and `settings.json`. Each write keeps a previous version and atomically replaces the current file.

F11 toggles fullscreen. Ctrl+N opens the Notebook. Esc closes the focused window. Ctrl+Shift+D opens the debug menu in development, or when the executable is launched with `--debug`. Production launches otherwise hide it.
