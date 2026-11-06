AFTERWORD — Codex Build Prompt
Nov 6, 2026 · @Shreya
1. Mission and non-negotiable rules
You are building AFTERWORD, a complete, polished, single-player desktop-simulator murder mystery game, packaged as a Windows .exe that runs offline with a double-click. Everything you need is in this document. Read the whole thing before writing any code. Where this document is specific, follow it exactly. Where it leaves room, choose whatever makes the game feel more polished, more cohesive and more like a finished commercial indie game.
The game in one paragraph: The player is EXEC-0419, a contractor for Afterword, a company that wipes dead people's laptops. They're assigned the laptop of Wren Castellano, a podcaster ruled to have died by accidental overdose. The entire game happens on a fake retro operating system: Wren's desktop, her apps, her files, plus an overlay called the Executor Console, and a chat window with the player's supervisor, Marcus Hale. Over seven chapters, the player discovers Wren was murdered, that her laptop was used to commit the murder, and that Marcus (the friendly supervisor) is the killer.
Visual identity: cutesy horror. A pastel, pixel-art retro desktop that looks adorable at first (soft colors, rounded windows, bouncy animations, a cute ghost mascot) and gradually corrupts as the story darkens. Inspiration: classic desktop file-explorer interfaces (Windows 98/XP-era windows, title bars, folder trees, Start-style menus), Needy Streamer Overload, Kinitopet, Hypnospace Outlaw, Her Story, Inscryption's slow-creep dread.
Non-negotiable rules
1. Deliverable: A Windows x64 build: both an NSIS installer (Afterword Setup 1.0.0.exe) and a portable Afterword-1.0.0-portable.exe, produced by npm run dist:win. Also keep npm run dev working for development.
2. Fully offline. No network calls at runtime. No CDN fonts, no remote images, no analytics.
3. No external art or audio files that you'd have to download. All graphics are drawn in code: CSS, SVG, inline pixel-art sprites defined as string arrays, and procedural canvas drawing. All audio is synthesized at runtime with the Web Audio API. Fonts come from npm @fontsource/* packages and are bundled locally.
4. The game must be completable start to finish with every chapter, puzzle, deduction and all five endings implemented. No placeholder text, no "TODO," no lorem ipsum anywhere a player can see. Every file the player can open has real, in-world content.
5. Target length: 4–5 hours for a first playthrough. Length comes from content density (many real files, emails, messages, photos) and deduction gates, not from padding or slow walking.
6. Story consistency is critical. Every timestamp, name, password and file name in this document is canon. Do not change them. Put all canon values in one file (src/content/canon.ts) and reference them everywhere, so a date never appears with two different values.
7. Fair-play mystery. Every twist must be discoverable from in-game evidence before it is revealed. Never advance the story by a reveal the player couldn't have found.
8. Data-driven content. The engine (windows, apps, systems) is separate from the content (files, emails, messages, chapter scripts). All content lives in src/content/ as typed TypeScript data.
9. Polish bar: every interactive element has a hover state, a press state and a sound. Every window opens and closes with animation. No unstyled browser defaults anywhere (scrollbars, selection color, focus rings, context menu, text cursor all custom). No layout jank at 1280×720 through 2560×1440.
10. Work in milestones (Section 12). After each milestone, the game must build and run. Commit after each milestone with a clear message.
11. Content warning: The game deals with murder, addiction recovery and an overdose. Show a short, tasteful content-warning screen on first launch. Keep violence entirely off-screen: no gore, no bodies shown. Dread comes from logs, timestamps and silence.
2. Tech stack, structure and build
Use Electron + Vite + React + TypeScript, packaged with electron-builder. This stack is chosen because the whole game is a fake desktop UI, which HTML/CSS does better than a game engine, and Electron produces a reliable Windows .exe.
Stack (pin these major versions)
• Electron 31+, Node 20 LTS
• Vite 5 + vite-plugin-electron (or electron-vite), React 18, TypeScript 5 in strict mode
• Zustand for game state (with a persist adapter that writes through IPC, not localStorage)
• Framer Motion for UI animation
• No other UI kit. All components are hand-built so the look is fully custom.
• Fonts: @fontsource/pixelify-sans, @fontsource/silkscreen, @fontsource/vt323, @fontsource/m-plus-rounded-1c, @fontsource/caveat (handwriting for Wren's sticky notes)
• Tests: Vitest for logic (state machine, deductions, puzzle validators, canon consistency)
• electron-builder 24+ for packaging
Electron window
• One BrowserWindow, default 1600×900, min 1280×720, resizable, dark background #1a1424 while loading, show: false until ready-to-show.
• Native menu bar removed. App icon generated (see Section 4) and saved to build/icon.ico (multi-size 16/32/48/256) by a small Node script in scripts/make-icon.ts that draws the pixel icon to PNG buffers with pngjs and packs them with png-to-ico. Run it in predist.
• F11 toggles fullscreen. Alt+F4 / window close triggers the in-game "Are you sure? Progress is saved." dialog.
• contextIsolation: true, nodeIntegration: false, sandbox: true. A preload.ts exposes only window.afterword = { save(json), load(), quit(), setFullscreen(bool), getVersion() } via contextBridge.
• Saves are written to app.getPath('userData')/saves/slot{1-3}.json, plus settings.json. Write atomically (write temp file, then rename).
Logical resolution
The whole fake OS is laid out on a fixed 1280×720 logical stage, scaled uniformly with CSS transform: scale() to fit the real window, letterboxed with the background color. This guarantees identical layout at every screen size. Pixel sprites use image-rendering: pixelated.
Project structure
afterword/
  electron/
    main.ts            # window, IPC, save files
    preload.ts
  src/
    main.tsx, App.tsx
    engine/
      os/              # Desktop, Taskbar, StartMenu, Window, WindowManager, ContextMenu, Dialog, Notifications
      audio/           # AudioEngine.ts, sfx.ts, music.ts, ambience.ts, voiceBlips.ts
      vfx/             # CRT, Glitch, Corruption, Particles, Transitions
      state/           # store.ts, flags.ts, saves.ts, chapters.ts
      systems/         # chat.ts, deductions.ts, hints.ts, triggers.ts, clock.ts
      sprites/         # PixelSprite.tsx + sprite string arrays
      procedural/      # photo painter, waveform/spectrogram generator, portrait generator
    apps/              # one folder per app (Section 8)
    console/           # Executor Console overlay + tools
    content/
      canon.ts         # every canonical date, time, name, password, filename
      filesystem.ts    # Wren's virtual file tree
      emails.ts, messages.ts, photos.ts, audio.ts, notes.ts, browser.ts,
      calendar.ts, health.ts, smarthome.ts, processes.ts, corkboard.ts
      chat/            # Marcus dialogue per chapter
      chapters/        # ch0.ts … ch7.ts objectives, triggers, unlocks
      deductions.ts, endings.ts, hints.ts
    styles/            # tokens.css, global.css, corruption.css
  scripts/make-icon.ts
  build/               # icon.ico, installer assets
  tests/
package.json scripts
"dev":        start Vite + Electron with hot reload
"build":      typecheck (tsc --noEmit) + vite build
"test":       vitest run
"predist":    tsx scripts/make-icon.ts
"dist:win":   npm run build && electron-builder --win nsis portable --x64
electron-builder config (in package.json build)
• appId: "com.afterword.game", productName: "Afterword", directories.output: "release"
• win.target: ["nsis", "portable"], win.icon: "build/icon.ico"
• nsis: { oneClick: false, allowToChangeInstallationDirectory: true, createDesktopShortcut: true, shortcutName: "Afterword" }
• asar: true, files: ["dist/**", "dist-electron/**", "package.json"]
• Do not sign the build. Mention in the README that Windows SmartScreen will warn on first run ("More info → Run anyway").
Building the .exe from a non-Windows machine
If you're running on Linux/macOS, electron-builder --win needs Wine. Also add .github/workflows/build-windows.yml that runs on windows-latest: checkout, Node 20, npm ci, npm test, npm run dist:win, and uploads release/*.exe as an artifact. This guarantees a real Windows build either way.
README.md
Write a README with: how to run in dev, how to build the exe (local and via GitHub Actions), where saves live, the debug menu shortcut, and a spoiler-free description of the game.
3. Story reference (canon)
This is the hidden truth. The player never sees it laid out like this; they reconstruct it. Every in-game file must be consistent with it. Put these values in canon.ts.
The truth in brief
On Lantern Night, Oct 17, 2009, in Port Ellery, Maine, Daniel Kessler (24, son of the family that owns Kessler Seafood cannery) drowned union organizer Tomás Reyes off the cannery jetty. Callie Brandt (16) saw it from under the pier, fled, and disappeared. A drifter, Eli Voss, was blamed for her disappearance and died in jail in March 2010, killed by corrections officer Marcus Dunleavy and staged as suicide. Dunleavy became Kessler's fixer. Callie took the identity "Tess Albright" and became Wren Castellano's producer on the podcast Low Tide. When Wren's Season 2 got close to the truth, Kessler's company Afterword (founded 2019, Dunleavy working there as "Marcus Hale") planted spyware on Wren's laptop, forged a stalker narrative, ordered sleeping pills in her name, and on Feb 7, 2026 Marcus used the laptop to unlock her smart door and killed her, staging an overdose. Wren had discovered the spyware a week earlier and hid the evidence in a trail meant for whoever Afterword would assign to wipe her laptop.
Cast
Name
Role
Truth
Wren Castellano (31)
Victim, host of Low Tide, Portland OR. Funny, warm, stubborn, sober since Jan 19, 2024. Has a late cat, Professor (died 2023).
Built the TIDEPOOL trail before she died.
Marcus Hale (52)
Your Afterword supervisor, "Head of Trust & Safety." Chatty, dad jokes, lowercase typing.
Marcus Dunleavy. Killer of Eli Voss (2010) and Wren (2026).
Tess Albright (32)
Wren's producer and best friend.
Callie Brandt. Was at the apartment 2:14–2:31 AM, found Wren dead, fled.
Devan Roche (33)
Wren's ex, line cook at a restaurant called Ember & Salt.
Innocent. His "threats" were forged.
Owen Brandt (36)
Callie's brother, deputy sheriff, Port Ellery.
Pressured by the Kesslers, who pay for his mother's care home. Recipient of Wren's final email.
Daniel Kessler (41)
Founder/CEO of Afterword.
The 2009 killer.
Diane Castellano
Wren's mother in Tucson AZ.
Signed the Afterword "complimentary grief service."
Dr. Lena Okafor
Wren's sponsor.
Voice memos only.
Priya Nand (EXEC-0388)
Previous executor on this laptop, "Reassigned."
Got suspicious; sent away. Alive (secret ending).
Tomás Reyes
Drowned 2009.
Murder victim #1.
Eli Voss
Drifter, died 2010.
Innocent, murdered in jail.
Canonical timeline
Date / time
Event
Oct 17, 2009, ~11:40 PM
Reyes drowned by Kessler; Callie witnesses, flees.
Mar 12, 2010
Eli Voss found hanged in Hancock County Jail. Officer on duty: Marcus Dunleavy.
2013
Callie becomes "Tess Albright." Moves to Portland 2016.
2019
Kessler founds Afterword.
2021
Wren and Tess meet at a recovery meeting; start Low Tide.
Jan 19, 2024
Wren's sobriety date.
Jun 2025
Season 2 "The Lantern Girl" announced. Tess objects.
Sep–Dec 2025
Episodes 1–8 released (titles in Section 11).
Oct 3, 2025, 10:22 PM
lantern_keeper email arrives; Wren installs "Lossless Player"; afterglow_svc installed.
Nov 9, 2025
Tess confesses to Wren; recorded offline on a USB recorder.
Dec 14, 2025, 3:04 AM
Forged message to Devan sent from laptop while Wren sleeps. 3:11 AM: mail rule created sending Devan to Junk.
Dec 15, 2025
Devan's "I didn't send those" email lands in Junk.
Dec 27, 2025, 2:40 AM
Zolpidem ordered via MedDrop telehealth from the laptop. Delivered Dec 29.
Jan 30, 2026
Wren notices webcam light, finds afterglow_svc.
Feb 3, 2026 (Tue)
Wren writes READ_ME_LISTENER.txt and builds TIDEPOOL.
Feb 4, 2026, 4:15 PM
Wren schedules email to Owen for Feb 10, 9:00 AM. Announces Ep 9 "The Lantern" for Feb 10.
Feb 6, 2026, 11:02 PM
Wren locks door via keypad. Sober day 749 logged.
Feb 7, 12:51 AM
Wren texts Tess.
Feb 7, 1:09 AM
Doorbell cam frame: man in rain jacket, steel watch.
Feb 7, 1:12 AM
Door unlocked "via Desktop App (WREN-MBP)".
Feb 7, 1:30 AM
Smartwatch heart rate: 0.
Feb 7, 1:41 AM
Door locked (manual).
Feb 7, 1:47 AM
Remote mass deletion; scheduled email to Owen moved to Drafts.
Feb 7, 2:14 AM
Tess's keypad code. 2:31 AM door locked; Tess leaves.
Feb 7, 2:52 AM
Tess's voicemail to Wren's phone (synced to laptop).
Feb 8, 10:05 AM
Landlord master key; Tess and landlord "find" Wren.
Feb 20, 2026
Death ruled accidental. Time of death estimated 1:00–1:40 AM.
Mar 2026
EXEC-0388 assigned; reassigned after 2 days.
Game present
Mar 23, 2026. The in-game clock starts at 9:00 AM that day and advances with real playtime.
4. Art direction: cutesy horror
The player should think "aww" in the first ten minutes and feel uneasy by hour three without being able to say exactly when it changed. The interface is a pastel, pixel-art take on a late-90s/early-2000s desktop with a file explorer, title bars, a taskbar and a start menu. It's soft, rounded and bouncy, and it slowly corrupts as the story darkens.
The fake OS: "Bramble OS"
Wren's laptop runs Bramble OS 3.1 (machine name WREN-MBP). It's structured like Windows 98/XP: desktop icons in a grid on the left, a bottom taskbar, a start button, a system tray with a clock, and windows with title bars and minimize/maximize/close buttons. Every visual element is softened: 6px rounded corners, pastel gradients, chunky 2px ink outlines, solid pixel drop shadows.
Palette (styles/tokens.css)
Token
Hex
Use
--cream
#FFF6EC
Window bodies, paper
--blush
#F7C6D0
Active title bar start, highlights
--lilac
#CDB8F0
Active title bar end, selection
--mint
#BDE8D4
Afterword Console accents, success
--sky
#B9DDF5
Links, info
--butter
#FFE7A3
Sticky notes, warnings
--peach
#FFC9A8
Buttons hover
--ink
#3B2E4A
Outlines, text
--plum
#6B4E7A
Shadows (35% alpha), secondary text
--hotpink
#FF6FA3
Primary buttons, notification dots
--blood
#C8243B
Horror accent (rare until Ch 5+)
--bruise
#2A1B33
Night/corrupted backgrounds
--static
#7CFFB2
Terminal/log text, glitch fringe
Rules: horror colors (--blood, --bruise, --static) appear only in tiny doses before Chapter 4. Text must always meet WCAG AA contrast against its background, at every corruption level.
Typography
• Pixelify Sans: window titles, app headings, buttons, menus.
• M PLUS Rounded 1c (400/700): all long-form reading text (emails, notes, transcripts). Readability beats style for body text.
• VT323: terminals, logs, the Process Viewer, timestamps in the console, the lock log.
• Silkscreen: tiny labels, taskbar clock, icon captions at 8px.
• Caveat: Wren's handwriting on sticky notes and the corkboard.
• Base body size 14px logical. User setting for text size: 100%, 115%, 130%.
Window chrome
• Title bar 26px tall. Active: horizontal gradient --blush → --lilac, white Pixelify title with 1px --ink text shadow, 16×16 app icon at left. Inactive: flat #E9E1EE, plum text.
• Buttons right: minimize (a little dash), maximize (a square), close (an × in a --hotpink rounded square). Each button is 18×18 with a 2-state bevel (raised/pressed).
• Body --cream, 2px --ink border, 6px radius, solid drop shadow offset 4px/4px in --plum at 35%.
• Custom scrollbars: 12px wide, track #F1E6F0, thumb --lilac with an ink outline and three little grip dots.
• Text selection color --lilac. Focus ring: 2px dashed --hotpink.
• Explorer-style windows (Files, Recycle Bin) have a toolbar (Back, Up, View), an address bar showing C:\Users\wren\..., a left folder tree with expand arrows, and a main pane with Icons/Details view toggles and a status bar ("14 objects, 2.3 MB").
Desktop
• Wallpaper: Wren's "low tide" wallpaper, a procedurally painted pixel-art beach on a 320×180 canvas upscaled 4×: pastel sky, distant lighthouse, wet sand, rocks, tide pools that sparkle. Waves animate gently (see Section 5). The tide level and time of day change with corruption level.
• Icons: 32×32 pixel sprites with Silkscreen captions on a translucent label. Grid on the left, 12 rows. Selected icon gets a dotted --lilac box. Double-click opens.
• Taskbar: 32px tall, --cream with a top highlight. Start button: a little scallop shell + "bramble". Open windows as tabs. Tray: wifi, volume, battery, the Afterword ghost icon, clock in Silkscreen ("MON 9:00 AM").
• Sticky note on the desktop in Caveat on --butter, slightly rotated: "ep 9 — DON'T let T talk you out of it."
The Afterword Executor Console
Afterword's overlay has its own, different design language: a slick, cute corporate SaaS look. Rounded 12px cards, white and --mint, soft blur behind (backdrop-filter), 1px hairline borders. It docks as a right-side panel (380px wide, collapsible to a 48px tab).
Mascot: "Aftie." A small round white ghost (24×24 and 64×64 sprite versions) with pink blush cheeks, dot eyes, a tiny smile, holding a little lantern with a warm yellow flame. Aftie appears in the console header, on the boot screen, in tooltips and in empty states ("Nothing here! Aftie checked twice."). Aftie is the game's app icon too. Aftie corrupts as the story goes on (Section 5).
Marcus chat window
A messenger-style window docked bottom-right (320×420), title "Afterword Assist — Marcus H." Speech bubbles: Marcus in --sky, player in --blush. Marcus's avatar is a 32×32 pixel portrait: friendly middle-aged man, receding hair, gray mustache, mint polo with a tiny Aftie logo. A typing indicator of three bouncing dots. In Chapter 6 his avatar subtly changes: the smile line goes flat and the eyes lose their highlight pixels.
Pixel sprite system
Define every sprite as a string array with a palette map, for example:
export const AFTIE_24 = {
  palette: { '.': null, 'k': '#3B2E4A', 'w': '#FFFFFF', 'p': '#F7C6D0', 'y': '#FFE7A3' },
  rows: [ '........kkkkkk..........', /* … 24 rows … */ ]
};
PixelSprite.tsx renders it to an offscreen canvas once, caches the data URL, and displays it with image-rendering: pixelated at integer scale. Required sprites (draw them all, carefully, readable at size):
• 32×32 desktop icons: My Files (folder), Recycle Bin (empty and full), Postbox (mail, envelope with heart seal), Relay (messages, speech bubble), Snapshots (photos, polaroid), Waveline (audio, waveform on headphones), Notes (notepad), Driftwood (browser, a little sailboat), Hearth Home (smart home, house with keyhole), Pulse (health, heart with ECG line), Corkboard (pinboard with string), Calendar, MedDrop (pill bottle with wings), Lockbox (password vault, padlock), Spreadsheet (days.xlsx), text file, audio file, image file, video file, PDF, encrypted volume (TIDEPOOL: a shell with a lock), Executor Console (Aftie).
• 16×16 versions of every icon above for title bars and the taskbar.
• Folder tree icons: closed folder, open folder, drive, hidden folder (ghosted).
• Cursors (32×32 hotspot-correct): arrow (white with ink outline and a pink tip), pointer hand, text I-beam, busy (spinning shell), drag. From corruption level 4 the arrow cursor gains a single dripping pixel animation.
• Aftie: 24×24 and 64×64, frames: idle (2), blink, wave (3), worried, and corrupted variants (hollow eyes, stretched smile, red lantern).
• Portraits (48×48): Wren, Tess, Devan, Owen, Marcus, Kessler, Priya, Callie-2009, Callie age-progressed. Built by a seeded portrait generator (skin tone, hair shape/color, eyes, brows, glasses, accessories). Tess and age-progressed Callie must share the same face shape and a crescent scar through the left eyebrow, drawn as a 1px #E8A0A8 curve, so the match is visually provable.
• Lantern doodle: a 12×16 hand-drawn lantern used in Callie's 2009 notebook photo and in the margins of Tess's scripts. Same shape both places.
Procedural photos
Snapshots needs ~140 photos. Each is a 160×120 pixel-art scene painted by a seeded procedural painter (procedural/photoPainter.ts) from a scene description, then shown at 3× with a white Polaroid border and a caption in Caveat. Scene types: beach, jetty at night with lanterns, rainy Portland street, coffee cup, cat (Professor: gray tabby, white chest), karaoke bar, recovery chip on a table, podcast mic setup, plates of food, sunsets, group shots built from portraits. Each photo has EXIF data (date, time, camera, GPS). Key photos are listed in Section 11.
Corruption levels
A global corruption value 0–5 drives all horror styling via CSS variables and a data-corruption attribute on the root.
Level
When
What changes
0
Prologue, Ch 1
Pristine. Morning wallpaper, high tide, birds.
1
Ch 2
Rare single-frame flicker on the wallpaper (every 90–180 s). Tide slightly lower.
2
Ch 3
Palette shifts 6% cooler. Afternoon light. Icons occasionally jitter 1px when not hovered. Webcam LED in the tray blinks once when the player opens the Process Viewer.
3
Ch 4–5
Soft vignette. Rain starts on the wallpaper. Aftie blinks out of sync and sometimes looks at the cursor. Low tide exposes dark rocks.
4
Ch 6
Dusk wallpaper. Title bars desaturate 30%. Chromatic aberration (1px red/cyan split) on Marcus's messages. Cursor drip. Occasional row of glitch scanlines on window open. Aftie's eyes go hollow.
5
Ch 7
Night wallpaper, red-tinted lighthouse beam, water reflecting --blood. Palette pulls toward --bruise. Aftie's lantern turns red. Glitch bursts during the wipe countdown.
Everything stays readable at every level. The "Reduce flashing & glitch effects" setting disables flicker, chromatic aberration and glitch bursts, and replaces them with gentle color shifts.
5. Animation and VFX
Animation sells the "cute" half: everything is a little bouncy. VFX sells the "horror" half: it creeps in slowly. All animation runs at 60fps using transforms and opacity only (no layout-thrashing properties). Respect the Reduce Motion setting: it shortens all durations to 0–80ms and removes bounces.
UI motion (Framer Motion)
Element
Animation
Window open
Scale from 0.85 at the icon's position to 1.0 at the window position, spring (stiffness 420, damping 26), slight overshoot, 220ms. Opacity 0→1 over first 120ms.
Window close
Scale 1.0→0.9, opacity 1→0, 140ms ease-in. Tiny puff of 6 pastel pixel particles at the close button.
Minimize
Window shrinks and flies to its taskbar tab along a curved path, 260ms.
Maximize/restore
Animate bounds, 180ms ease-out.
Window focus
Title bar gradient cross-fades in 100ms.
Window drag
Follows cursor 1:1; on release, a 2px settle bounce. Windows can't be dragged off-stage (keep 40px of title bar visible).
Icon hover
Lift 2px, shadow grows, 90ms.
Icon double-click
Squash to 0.9 / stretch to 1.05 / settle, 180ms.
Buttons
Hover: +1px lift and --peach fill. Press: 1px down, inner shadow.
Start menu
Slides up from taskbar with a stagger of 20ms per item.
Notifications (toast)
Slide in from bottom-right above the taskbar, wobble once, auto-dismiss after 5s.
Chat message
Bubble pops from 0.6 to 1.0 scale with spring. Typing dots bounce in sequence (each 120ms offset).
Aftie idle
Bobs up/down 2px on a 2.4s sine. Blinks every 3–6s (random). Lantern flame flickers between 2 frames every 180ms.
Evidence pinned
Card flies from the source window to the Notebook tab with a little paper-flutter rotation, then a sparkle.
Deduction correct
Notebook page stamps a pink "SOLVED" stamp with a thunk, confetti of 20 tiny hearts/stars.
Deduction wrong
Page shakes horizontally (3 cycles, 6px), soft buzz.
Tool unlocked
Console tile flips over (3D rotateY 180°), glows mint, Aftie waves.
Wallpaper animation (canvas)
• Waves: 3 bands of foam lines that slide in/out on offset sine curves (period 6–9s).
• Tide pools: random 1-pixel sparkles every 0.5–2s.
• Lighthouse beam: sweeps at night (corruption 4–5), every 8s.
• Clouds drift 1px per 2s.
• Rain (corruption 3+): 120 diagonal 1×3 pixel streaks, small splash pixels on sand.
• Pause the wallpaper animation when a window covers more than 85% of the desktop, to save CPU.
Horror VFX (driven by corruption level)
Implement as a full-screen overlay layer (vfx/) above the desktop and below the cursor:
• Vignette: radial gradient, intensity 0 / 0 / 0 / 0.18 / 0.28 / 0.4 by level.
• Film grain: 2% animated noise from a tiny canvas tile, level 3+.
• Scanlines: faint 1px lines at 4% opacity, level 4+. Optional "CRT mode" setting forces them on at all levels for players who like the look.
• Flicker: a single frame where the wallpaper swaps to a darker variant (level 1+, rare).
• Chromatic aberration: CSS text-shadow red/cyan 1px split on Marcus's text (level 4+), and on the whole stage during glitch bursts.
• Glitch burst: 120–300ms: stage slices into 6–10 horizontal strips offset by random ±8–30px, RGB split, a burst of static sound. Triggered by key story beats and at random every 60–120s at level 5.
• Icon drift: at level 4+, an icon the player isn't looking at moves one grid cell. Rare (max once per 10 min). It snaps back if the player clicks it.
• Webcam LED: a tiny green dot that appears in the top-center bezel of the stage (a drawn laptop bezel frames the whole screen, 12px thick, --ink). It blinks at specific story beats (listed in Section 9). This is the game's signature scare: small, quiet, unmistakable.
Set-piece animations
1. Boot sequence (every launch, skippable after first): Black → Aftie fades in holding the lantern → "afterword" wordmark types on in Pixelify → "Connecting to device WREN-MBP…" progress bar fills with little bouncing hearts → Bramble OS boot logo (a scallop shell that opens) → login screen with Wren's user tile (her portrait) and "Password reset by Afterword" → desktop slides up.
2. Smart-lock timeline (Ch 3): In Hearth Home, scrubbing to 1:12 AM plays a soft mechanical clunk, the house icon's door animates open, and the webcam LED blinks once.
3. Heart rate to zero (Ch 3): In Pulse, the ECG line animates in real time from 1:20 to 1:30 AM at 60× speed, slows, flattens. No sound except the beeps slowing. Then the window title bar goes gray for 2 seconds.
4. Tess = Callie reveal (Ch 4): Dragging the age-progressed Callie image onto Tess's photo in the Notebook triggers a split-screen overlay: the two portraits slide together, the scar pixels highlight in pink, the lantern doodles draw on stroke by stroke beside them, and the screen holds in silence for 2 seconds before the "SOLVED" stamp.
5. Marcus reveal (Ch 6): Placing Marcus Dunleavy's 2010 photo next to Marcus Hale's avatar: the chat window's title bar slowly changes from "Afterword Assist — Marcus H." to "Afterword Assist — Marcus D." one letter at a time. The typing indicator appears. It stays for 6 seconds. Nothing is sent.
6. Console lockdown (Ch 6): Each tool tile greys out with a sliding padlock animation and a "Permissions updated by Trust & Safety" toast.
7. READ_ME_LISTENER appears (Ch 7): A new file icon fades onto the desktop with a soft chime, the only sound at that moment, and Aftie in the console turns to look at it.
8. Remote wipe (Ch 7): A full-width progress bar across the top of the stage, styled like the Afterword console but with a red flame. Files visibly vanish from open Explorer windows in batches. Icons on the desktop disappear one by one from the bottom-right. Glitch bursts every 20–30s. A 5:00 real-time countdown.
9. Ending C finale: The wipe stops at 97%. Every window closes in sequence. The wallpaper's tide slowly comes back in and the time of day goes from night to dawn over 20 seconds. Then the Episode 9 credits sequence (Section 10).
10. Credits: White text on --bruise, scrolling, with Aftie at the bottom holding his lantern (which is yellow again in good endings, red in Ending A).
6. Audio
All audio is synthesized with the Web Audio API in engine/audio/. No audio files. The sound palette is soft and toy-like at first (music-box tones, gentle blips) and gets lower, slower and more detuned as corruption rises. Silence is a tool: the scariest moments are the quiet ones.
Audio engine
• One AudioContext, created on first user click (boot screen "click to begin").
• Buses: sfx, ui, music, ambience, voice, each a GainNode into a master DynamicsCompressorNode → master gain → destination.
• Settings sliders (0–100) for master, music, sfx, ambience, voice. Saved in settings.json.
• AudioEngine.duck(bus, amount, ms) for ducking music when voice/recordings play.
• A global tension parameter (0–1, derived from corruption level) used by music and ambience.
UI and SFX (synthesis recipes)
Sound
Recipe
Click
Sine 1200Hz, 18ms, fast exponential decay, -18dB.
Double-click open
Two sine blips 880Hz → 1320Hz, 30ms each, 25ms apart.
Window open
Rising triangle glide 520 → 780Hz over 90ms + soft noise puff (bandpass 3kHz).
Window close
Falling glide 700 → 420Hz over 80ms.
Minimize
Short descending three-note arpeggio (music-box timbre: sine + 2nd harmonic at -12dB).
Hover
Very quiet 2400Hz tick, 8ms, -30dB, throttled to max 1 per 60ms.
Error dialog
Two square-wave notes, low-pass at 1.8kHz, a minor second apart.
Notification
Music-box chime: C6, E6, G6 arpeggio, 60ms apart, with 0.8s decay.
Chat message in
Soft "bloop": sine 660Hz with pitch drop to 520Hz, 70ms.
Chat message out
Same, up a fourth.
Typing (Marcus's typing indicator)
Very soft random clicks (filtered noise bursts) at 8–12/s.
Evidence pinned
Paper rustle (shaped noise, highpass 2kHz) + pin "tck."
Deduction correct
Music-box flourish (4 ascending notes) + soft stamp thump (sine 90Hz, 80ms).
Deduction wrong
Low soft buzz: sawtooth 110Hz low-passed at 600Hz, 160ms.
Tool unlocked
Sparkly arpeggio over two octaves + shimmer (detuned sines with tremolo).
File deleted
Paper crumple: 3 short noise bursts with random bandpass.
File recovered
Reverse of the crumple + a chime.
Door unlock (Ch 3)
Mechanical clunk: low thud (sine 70Hz, 60ms) + metallic click (bandpassed noise 4kHz, 15ms) + a servo whirr (sawtooth 180 → 140Hz, 300ms, low-passed).
Heartbeat (Pulse)
Two thumps (sine 55Hz and 50Hz, 90ms apart), interval slowing from 70bpm to silence.
ECG beep
Sine 1000Hz, 60ms.
Webcam LED blink
Nearly inaudible high tick (6kHz, 5ms, -36dB). Players should half-notice it.
Glitch burst
Bit-crushed noise + random square blips, stereo-panned randomly, 120–300ms.
Console lockdown
Each tile: low "chunk" (filtered noise + 120Hz sine) + descending tone.
Wipe tick
Every batch of deletions: dry digital tick; pitch slowly lowers across the 5 minutes.
Music (procedural, music.ts)
A small sequencer plays looping procedural tracks built from synth voices: music box (sine + soft 2nd harmonic, fast attack, long release), soft pad (two detuned saws through a low-pass at 900Hz), toy piano (triangle with short decay), sub bass (sine). Every track is generated from note patterns written in code.
Track
Where
Feel
"Gentle Goodbye"
Boot, Afterword onboarding
84 BPM, C major, music box + pad, corporate-sweet.
"Low Tide"
Desktop, Ch 0–2
72 BPM, F major, lo-fi toy piano, soft pad, vinyl-crackle noise. Warm.
"Undertow"
Desktop, Ch 3–5
66 BPM, D minor, music box with occasional wrong notes (a random note shifted a semitone, 1 in 12).
"Executor"
Ch 6
58 BPM, low drone + sparse music box, pad detuned ±18 cents and wobbling.
"TIDEPOOL"
Ch 7 puzzle
Near-silent: a single music-box note every 4–7 seconds, random from a pentatonic set, long reverb.
"Wipe"
Countdown
Pulsing sub bass at 120 BPM, rising filtered noise, a heartbeat layered in, detuned music box playing "Low Tide"'s melody slowly falling apart.
"The Lantern"
Ending C / D
"Low Tide" melody, in tune, slow, music box + pad, resolving to the tonic for the first time.
tension maps to: pad detune (0 → 25 cents), low-pass cutoff (2.2kHz → 700Hz), chance of a wrong note (0 → 1/8), tempo (×1.0 → ×0.85). Cross-fade tracks over 3 seconds on chapter change. Music goes fully silent during: the heart-rate set piece, the Tess-Callie reveal hold, the Marcus title-bar change, and the first 10 seconds after READ_ME_LISTENER appears.
Ambience
• Room tone: brown noise, low-passed at 300Hz, -38dB, always on.
• Laptop fan: very quiet band-passed noise at 220Hz with slow random modulation.
• Morning birds (corruption 0–1): occasional synthesized chirps (sine sweeps 3–5kHz).
• Rain on a window (corruption 3+, and always while Tess's voicemail plays): pink noise high-passed at 1kHz + random droplet ticks; intensity scales with level.
• Distant foghorn (corruption 4–5): a long 98Hz sawtooth swell through a low-pass, every 60–90s.
Voices: blips plus transcripts
There is no recorded voice acting. All spoken audio in the game (podcast episodes, voice memos, voicemails, the testimony, Wren's video, the Kessler keynote) is presented as synced transcripts with character voice blips, like Animal Crossing or Undertale: each character has a distinct blip voice that plays per syllable as the text types on.
Character
Blip voice
Wren
Triangle wave, base 520Hz, ±8% random pitch per syllable, bright and quick (55ms per syllable).
Tess / Callie
Sine, base 440Hz, softer, slightly slower (70ms), with breathy noise layered at -24dB.
Marcus (in recordings, not chat)
Square wave low-passed at 1kHz, base 180Hz, steady, 65ms.
Devan
Sawtooth low-passed, 260Hz, clipped and fast.
Owen
Sine 200Hz with slight drawl (80ms).
Kessler
Smooth pad-like sine stack at 210Hz, 75ms, slightly reverbed. Charming.
Dr. Okafor
Triangle 380Hz, calm, 75ms.
Tomás Reyes (union tape)
Sine 240Hz through a "tape" filter (band-pass 300–3000Hz + wow/flutter LFO).
Recordings layer a background bed under the blips (room tone, rain, car idle, festival crowd, brass band) to sell where it was recorded. Emotional beats in transcripts use stage directions in italics ("[long pause]"), during which blips stop and only the bed plays.
The 2009 Lantern Night tape (callie_lanternnight.wav)
A synthesized "field recording," 6:30 long: crowd murmur (layered filtered noise with random amplitude), a brass band playing a simple march (procedural, tape-filtered), occasional fireworks pops, wind. At 4:11 a girl's laugh is rendered as 5 quick Tess-voice blips rising in pitch. The transcript shows "[a girl laughs, close to the mic]" at 4:11.
Spectrogram puzzle audio (lowtide_outro.wav)
Generate the Low Tide outro (a 40-second music-box jingle) as a real AudioBuffer. Mixed into seconds 20–32, add the word REYES drawn in the frequency domain: render "REYES" as a 5×7 pixel font bitmap; each pixel column is a 0.25s time slice, each lit row is a sine at a frequency between 14kHz and 17kHz (row 0 = 17kHz). Keep it quiet (-30dB) so it's a faint hiss when heard. Waveline's Spectrogram view must compute a real STFT of the buffer (FFT size 2048, Hann window, hop 512, log magnitude, color map from --bruise → --lilac → --cream), so the word genuinely appears. Unit-test that the spectrogram contains the letters (compare energy in the letter cells vs. background).
7. Core systems
Main menu
Styled as the Afterword contractor portal: a mint/white login card with Aftie, over a slowly drifting blurred version of the beach wallpaper. Buttons: Continue, New Game, Load (3 slots with chapter name, playtime, real-world date saved, and a tiny wallpaper thumbnail at that save's corruption level), Settings, Endings (gallery of the 5 endings, locked ones shown as silhouettes with a hint line), Chapter Select (unlocked after finishing any ending), Quit. First New Game shows the content-warning card: "Afterword contains themes of murder, addiction recovery and overdose. No graphic violence is shown."
OS shell and window manager
• Windows: open, focus (z-order on click), drag by title bar, resize from edges and corner (min 360×240), minimize, maximize, close. Double-click title bar toggles maximize. Max 12 open windows; opening a 13th closes the oldest unfocused one with a toast.
• Re-opening an already-open app focuses it instead of duplicating (except file viewers: one window per file, max 6).
• Start menu: Programs list (all installed apps), Documents (recent files), Search box, Settings, "Shut Down…" (opens Save & Quit dialog).
• Right-click context menu everywhere relevant: Open, Pin to Notebook, Properties (shows metadata; full metadata only after Metadata Inspector unlocks), Tag (Afterword tags), Copy text.
• Keyboard: Tab/Shift+Tab focus, Enter opens, Esc closes the focused dialog/window, Ctrl+F searches inside the focused app, Ctrl+N opens Notebook.
• Toast notifications above the tray. Modal dialogs dim the stage at 30%.
Virtual filesystem
content/filesystem.ts defines a tree of nodes:
type FsNode = {
  id: string; name: string; path: string;            // C:\Users\wren\...
  kind: 'folder'|'text'|'image'|'audio'|'video'|'pdf'|'sheet'|'encrypted'|'app';
  created: string; modified: string;                  // ISO, from canon
  deletedAt?: string;                                 // in Recycle Bin until recovered
  hidden?: boolean;                                   // shown only with "Show hidden" toggle (Ch 4+)
  meta?: Record<string,string>;                       // EXIF, author, device, GPS, etc.
  contentRef: string;                                 // key into the content tables
  visibleWhen?: Condition;                            // chapter / flag gating
  evidenceId?: string;                                // pinnable evidence
};
Files appear and disappear according to visibleWhen, so new material surfaces as the story advances. The Recycle Bin lists nodes with deletedAt until Recovery restores them to their original path.
Game state (Zustand)
chapter (0–7), flags (Set of strings), toolsUnlocked, openedFiles (with timestamps), evidence (pinned ids), deductionsSolved, chatLog, corruption, choices (flaggedDevan, accusedTess, readPriyaNotes, priyaNotesFound count, foundOwenDraft, killedOwnAfterglow, toldMarcusTruth), endingsSeen, playtimeSeconds, inGameClock. Fully serializable. Autosave on: chapter change, deduction solved, tool unlocked, and every 120 seconds.
Trigger system
An event bus emits: fileOpened, appOpened, searchRun(query, app), evidencePinned, deductionSolved, chatChoice, toolUsed, timeInChapter(seconds), settingChanged. Each chapter file declares rules:
{ when: { event: 'fileOpened', id: 'smarthome_log', chapter: 3 },
  if: { notFlag: 'saw_unlock' },
  do: [ { setFlag: 'saw_unlock' }, { ledBlink: 1 }, { chat: 'ch3_unlock_react' } ] }
Actions: setFlag, unlockTool, revealFile, chat, toast, setCorruption, ledBlink(n), playSetPiece(id), addObjective, completeObjective, advanceChapter, startWipe, endGame(endingId).
Objectives panel
Inside the Executor Console: Marcus's assigned tasks as a checklist ("Catalog 40 photos 0/40"). Separately, the player's Notebook shows their own open questions ("Why were files deleted after she died?"). The two lists drift apart over the game on purpose: Marcus's tasks keep you on the surface, your questions take you deeper.
Search
Postbox, Relay, Files and Snapshots each have a search bar. Search is a key investigation verb (like Her Story): searching names, dates and keywords surfaces results. Some files are only findable by search (e.g. searching "lantern_keeper" in Postbox). Log every search query to the event bus so triggers can react.
Evidence Notebook and deductions (the core progression gate)
The Notebook is the player's own app (a spiral notebook on lined paper, with washi-tape tabs). It's "yours," not Afterword's: Marcus never comments on it.
• Pinning: any file, message, email, log line, photo, transcript line or metadata field marked as evidence can be pinned via right-click → "Pin to Notebook" or by dragging it onto the Notebook's taskbar tab. Pinned evidence becomes a card (icon, short title, source, timestamp). Non-evidence items can't be pinned (the menu item is greyed with tooltip "Doesn't seem important").
• Deductions: each chapter has 2–4 deduction pages. A deduction is a sentence with blanks: some blanks take evidence cards (drag-and-drop), some are dropdown word choices. Example: "Wren's files were deleted at [card: deletion timestamp], which is [after ▾] her time of death [card: police report]. So [someone else ▾] deleted them."
• A deduction is checked when every blank is filled and the player presses Solve. All blanks must be right. Wrong: shake + buzz, no indication of which blank. After 3 wrong attempts on one deduction, the hint button pulses.
• The chapter's final deduction advances the chapter. Each chapter's deductions are listed with answers in Section 9.
• The Notebook also has a People tab (auto-filled portraits and notes as you meet each character, updated as you learn the truth, e.g. Tess's card later shows "Callie Brandt?" in handwriting) and a Timeline tab where pinned timestamped evidence automatically sorts onto a vertical timeline of Feb 6–8, 2026. The Timeline is how players visually notice the 1:30 / 1:47 / 2:14 gaps.
Hints: "Ask Professor"
A small button in the Notebook with Professor, Wren's late cat, as a pixel sticker. Each objective/deduction has 3 hint tiers: (1) a vague nudge ("Professor sniffs at the Recycle Bin."), (2) a direction ("Look at when the files were deleted, not what they were."), (3) the exact step ("Open the Recycle Bin, switch to Details view, and compare the Deleted column with the police report's time of death."). Hints are free; there's no penalty, but the Endings gallery quietly records "Solved without Professor" as a badge.
Chat system (Marcus)
• Scripted messages per chapter in content/chat/chN.ts, plus reactive messages fired by triggers.
• Typing delay: 35ms per character, min 600ms, max 3500ms, with the typing indicator showing.
• Player replies are choices (2–3 buttons), never free text. Some choices set flags (e.g. toldMarcusTruth).
• Marcus's style shifts: Ch 0–4 all lowercase, emoji-like emoticons (:), lol), dad jokes. Ch 5 fewer jokes. Ch 6 proper capitalization and full stops, no emoticons, shorter. This shift is a deliberate tell.
• Marcus is also hint tier 0 in Ch 0–4: if the player hasn't progressed for 6 minutes, he sends an in-character nudge about the current surface task.
Settings
Master/music/sfx/ambience/voice volume; text size (100/115/130%); transcript speed (normal, fast, instant); Reduce Motion; Reduce Flashing & Glitch; CRT mode; fullscreen; reset settings. All persisted.
Debug menu
Ctrl+Shift+D opens it in dev builds, and in production only when launched with --debug. Jump to any chapter (sets all prerequisite flags correctly), toggle any flag, set corruption level, unlock all tools, solve current deduction, trigger any ending, skip timers, show trigger log. Codex must use this to test every path.
8. Apps and tools
Every app is a React component in src/apps/<name>/ reading from src/content/. Each must feel like a real, slightly quirky indie app with its own personality, built on the shared window chrome.
Wren's apps
App
Icon
What it is
Key UI and behavior
My Files
Folder
File explorer
Toolbar (Back, Forward, Up, View: Icons/Details), address bar, folder tree, status bar. Details view columns: Name, Type, Size, Modified. "Show hidden files" checkbox in View menu appears in Ch 4. Opens files in the right viewer. Search box.
Recycle Bin
Trash can
Deleted files
Explorer layout with columns Name, Original Location, Date Deleted. "Restore" is disabled until the Recovery tool unlocks (tooltip: "Requires Afterword Recovery"). Starts with 312 items, most deleted Feb 7, 1:47 AM.
Postbox
Envelope with heart seal
Email
Three-pane: folders (Inbox, Sent, Drafts, Scheduled, Junk, Archive), list, reading pane. Search. Settings → Rules page lists mail rules with creation time (time visible only with Metadata Inspector). About 180 emails.
Relay
Speech bubble
Messages (synced from phone)
Thread list with portraits, chat bubbles with timestamps, date separators. Metadata Inspector adds a "Sent via" field per message ("Phone" or "TextBridge Web — WREN-MBP"). About 400 messages across 7 threads. Voicemails appear as audio bubbles with transcripts.
Snapshots
Polaroid
Photos
Grid of Polaroid thumbnails, albums sidebar (All, Favorites, Low Tide, Professor, Port Ellery Research, Screenshots), lightbox view with caption, EXIF panel (with Metadata Inspector). About 140 procedural photos.
Waveline
Waveform
Audio editor
File list, big waveform view (deterministically generated per file from its content), play/pause/scrub, timecode in VT323, synced transcript pane that highlights the current line, and a Spectrogram toggle (available from Ch 2; Wren's own note says she uses it "to find hum and hiss").
Notes
Notepad
Wren's notes
Sidebar list, editor view (read-only). Some notes locked with a padlock ("Session notes", Ch 5, needs Decryptor + key).
Driftwood
Sailboat
Web browser (offline cache)
Tabs, address bar, Back/Forward, History and Bookmarks panels. Only cached pages load; any other URL shows a cute offline page ("Driftwood is lost at sea" with a bobbing boat). Cached pages listed in Section 11.
Hearth Home
House with keyhole
Smart home
Device cards: Front Door Lock, Doorbell Cam, Living Room Lights, Thermostat. Each has an Activity log. A timeline scrubber across Feb 6–8 that animates device states as you drag. Doorbell Cam has "Saved Frames" (3 pixel-art stills).
Pulse
Heart with ECG
Smartwatch health
Day picker, heart-rate line chart, sleep-stage bar chart (Awake/REM/Light/Deep), step count. Feb 7 heart-rate view triggers the set piece in Section 5.
Corkboard
Pinboard
Wren's research mind-map
Pannable/zoomable cork texture canvas with index cards (Caveat font), photos, and red string connecting them. Hover a card to enlarge. Read-only. Contains the Session-notes key clue.
Calendar
Calendar page
Calendar
Month/week views, events with notes. Shared calendar layer "Tess" toggleable.
MedDrop
Pill bottle with wings
Telehealth pharmacy
Order history list with order details. Metadata Inspector reveals "Placed from: Bramble OS Desktop (WREN-MBP)" and time.
Lockbox
Padlock
Password manager
Master password screen with hint button: "my real birthday." Correct input: 01192024 (also accept 01-19-2024, 1/19/2024, 01/19/2024, 1192024). Unlocks a vault list of logins.
Tally
Grid
Spreadsheet viewer
Opens days.xlsx: columns Day, Date, Note, a running count, a little heart per day. Ends at Day 749.
Reel
Film strip
Video player
Plays "videos" as a sequence of pixel-art frames + voice blips + transcript (used for hi.mp4 and cached keynote).
TIDEPOOL (hidden encrypted volume)
A file tidepool.vol in C:\Users\wren\.cache\tp\ (hidden). Double-click opens a mount dialog with a shell-and-lock icon and a password field. Accept REYES17LANTERN749 case-insensitive, ignoring spaces and hyphens. Wrong attempts: the shell shakes and a soft music-box note plays (no lockout). On success it mounts as drive T: in My Files containing callie_testimony.wav, dossier.pdf, hi.mp4.
Executor Console tools
The console is the right-side Afterword panel with Aftie in the header, a tool grid of rounded tiles, an Objectives list, and a footer "Case EXEC-0419 • Device WREN-MBP • Connected." Locked tiles show a padlock and "Unlocks as your case progresses."
Tool
Unlocks
Does
Catalog
Ch 0
Counts files by category with progress bars; the player marks folders "Reviewed."
Tag
Ch 0
Right-click tag any file: Personal / Financial / Sensitive / Keep for Family / Destroy. Tagging Devan's thread "Sensitive" sets flaggedDevan.
Close Account
Ch 0
Opens a cute closure form for each subscription (Streamly, Tunebox, CorePDX Gym, Cloudnest Storage). Each takes 3 clicks and stamps "Closed."
Vault Hint Reader
Ch 1
Shows the Lockbox hint and enables the password field.
Recovery
Ch 1
Enables "Restore" in the Recycle Bin and "Restore All." Restored files animate back to their folders.
Metadata Inspector
Ch 2
Adds a full Properties panel everywhere: timestamps, author, device, "sent via," EXIF, GPS, rule creation time.
Process & Log Viewer
Ch 3
Tabs: Processes (name, PID, user, CPU, started, permissions), Network (process → remote host:port), System Log (VT323 scrolling log with filter). Shows afterglow_svc.
Show Hidden
Ch 4
Adds the hidden-files toggle to My Files.
Decryptor
Ch 5
Opens locked Notes with a key. Key for Session notes: WharfRow2009 (case-insensitive).
Incident Report
Ch 5
Form: "Name a person of interest" (dropdown of all known people) + "Attach evidence" (pinned cards) + Submit. Used for the false ending and as one route in Ch 7.
Console Settings
Always visible as a gear icon
Tabs: General, Network (shows "Sync endpoint: sync.afterglow-cdn.net:443"), Help → About Afterword.
This Device
Ch 7, secret
Hidden tab, revealed only by clicking Aftie in the console header 5 times. Shows processes on the player's machine, including afterglow_svc.exe. "End Process" sets killedOwnAfterglow.
In Ch 6, the lockdown greys out tools in this order, one every 90 seconds of playtime after the trigger: Metadata Inspector, Decryptor, Recovery, Process & Log Viewer, Show Hidden, Catalog. Tag, Close Account, Incident Report and Console Settings stay. Already-restored files and already-pinned evidence stay available. Make sure the player can still finish Ch 6 and Ch 7 with the locked tools (all evidence needed after the lockdown begins must be reachable without them, or already pinned).
9. Chapter-by-chapter script
Each chapter lists: settings, Marcus's surface tasks, the evidence (with IDs used in code), story triggers, key Marcus lines, deductions with exact answers, and the transition. Evidence IDs are canonical; define them in content/evidence.ts with title, source file, and a one-line description. Deduction format: [card: ID] is a drag-in evidence slot; [▾ A / B / C] is a dropdown, with the correct answer in bold.
Chapter 0 — Prologue: "Intake" (~10 min)
• Settings: corruption 0, music "Gentle Goodbye" → "Low Tide" once on the desktop.
• Flow: boot sequence → Afterword onboarding "video" in Reel (Kessler voice blips: "Everyone deserves a gentle goodbye. Even their data.") → case card (Wren Castellano, 31, Portland OR, "accidental overdose," family request: "Save photos for her mother. Close accounts. Wipe the rest.") → assignment history line EXEC-0388 — Reassigned (03/14/2026) → login → desktop.
• Surface tasks: open the Console; catalog the Desktop folder; close the Streamly account; tag 5 photos "Keep for Family." Notebook is introduced by Marcus: "oh and grab the Notebook app, every executor gets one, great for jotting stuff."
• Key Marcus lines:
    ◦ "lol welcome aboard 0419!! ok so the vibe here is gentle + thorough. we're basically digital funeral directors. if you see anything weird just ping me, most 'weird' is sync junk. coffee's on me (metaphorically, I'm in Boston)"
    ◦ Small talk choice ("How long have you been at Afterword?"): "since the very beginning! Danny and I go way back. ok confession I was out on the west coast for a family thing early feb so my inbox is a disaster, bear with me :)" — this message is pinnable as E_MARCUS_WESTCOAST.
    ◦ On EXEC-0388 if asked: "Priya! great kid. got pulled onto a rush job. you're fresh eyes!"
• No deduction. When all 4 tasks are done, Marcus: "look at you go. ok here's your real queue →" → Chapter 1.
Chapter 1 — "Inventory" (~35 min)
• Settings: corruption 0. Vault Hint Reader unlocks at start.
• Surface tasks: catalog 40 photos; close Tunebox, CorePDX Gym, Cloudnest Storage; open Lockbox "for financial closure"; tag 6 bank statements "Financial."
• Evidence:
    ◦ E_SOBER_CHIP — photo IMG_2207.png, a 2-year recovery chip on a table, caption "2 yrs!!! 1.19.24 forever".
    ◦ E_DAY749 — days.xlsx, final row: Day 749, Feb 6, 2026, "rough week. didn't drink. proud of me."
    ◦ E_NO_PILLS — Waveline voice memo memo_2025-12-30.m4a, Wren to Dr. Okafor: "I don't keep anything in the house. Not even NyQuil. You know that."
    ◦ E_MEDDROP_ORDER — MedDrop order #MD-55120: zolpidem 10mg ×30, ordered Dec 27, 2025, delivered Dec 29.
    ◦ E_POLICE_REPORT — PDF attached to an email from Diane Castellano ("they sent me this, I can't read it, can you keep it with her things"): time of death 1:00–1:40 AM Feb 7; toxicology zolpidem + BAC 0.11; manner: accident.
    ◦ E_DELETED_147 — Recycle Bin, Details view: 312 items deleted Feb 7, 2026, 1:47 AM.
• Triggers: opening Lockbox with 01192024 completes the task, and Marcus unlocks Recovery: "if you see family photos in the bin, restore 'em, people delete stuff by accident when they're struggling." Restoring brings back the folder LOW TIDE\S2 - The Lantern Girl but its audio is still "indexing" until Ch 2.
• Marcus on the deletion time (reactive, when E_DELETED_147 is pinned): "ha, cloud sync does that. ghost deletions. seen it a hundred times. don't sweat it, just catalog what's left."
• Deductions:
    ◦ D1.1: "The night she died, Wren had been sober for [card: E_DAY749] days, and she [▾ kept sleeping pills / didn't keep any medicine / drank every night] at home [card: E_NO_PILLS]." Answer: E_DAY749, didn't keep any medicine, E_NO_PILLS.
    ◦ D1.2 (final): "Wren's files were deleted at [card: E_DELETED_147], which is [▾ before / after] her time of death [card: E_POLICE_REPORT]. So [▾ Wren / a sync glitch / someone else] deleted them." Answer: E_DELETED_147, after, E_POLICE_REPORT, someone else.
• Transition: After D1.2, a 1-frame wallpaper flicker (first ever). Corruption → 1. Chapter card: "Chapter 2 — Dead Air."
Chapter 2 — "Dead Air" (~40 min)
• Settings: corruption 1. Season 2 audio finishes "indexing" at chapter start.
• Surface tasks: review Episodes 1–4 rough cuts for the family archive; tag each Relay thread.
• Story content: the player listens to Episodes 1–4 (transcripts ~4–6 min each at normal speed) which teach the Callie Brandt case: Lantern Night, the bike at the Wharf Row jetty, Eli Voss, his death in jail. An email from Tess, Jun 14, 2025 (E_TESS_OBJECTS): "please not this one. pick anything else. I'm asking as your friend."
• Tool unlock: tagging any Relay thread → Marcus unlocks Metadata Inspector: "here, so your exports have proper timestamps for the police packet."
• Evidence:
    ◦ E_DEVAN_THREAT — Relay, Devan, Dec 20, 9:41 PM: "I know where you park." Metadata: "Relayed via TextBridge Web — origin device WREN-MBP."
    ◦ E_DEVAN_LIVESTREAM — Driftwood cached Pixelgram page for @devan.cooks: "LIVE from the line at Ember & Salt [flame]" Dec 20, 9:00–10:30 PM (render [flame] as a pixel-art flame icon, not an emoji glyph).
    ◦ E_WREN_0304 — Relay, Wren → Devan, Dec 14, 3:04 AM: "if you come near my place again I'm calling the cops." Metadata: via TextBridge Web — WREN-MBP.
    ◦ E_SLEEP_DEC14 — Pulse, Dec 14: deep sleep 2:40–3:50 AM.
    ◦ E_DEVAN_JUNK — Postbox Junk, Dec 15, from Devan: "I didn't send those. I think someone's messing with both of us. Please call me."
    ◦ E_MAILRULE_0311 — Postbox Settings → Rules: "Move messages from devan.roche@ to Junk," created Dec 14, 2025, 3:11 AM (time visible with Metadata Inspector).
• The planted slip: when the player finishes Episode 2, Marcus sends: "fyi listener tips come in by the bucket on these true crime shows. stuff like callie_lanternnight.wav, always junk lol. skip those." The player hasn't seen this file yet; it's only found in Ch 3. Pinnable as E_MARCUS_SLIP. Make it easy to miss: send it while an episode transcript is playing.
• Marcus pushes Devan: "ex-boyfriend. it's always the ex. tag that thread Sensitive, the family will want it for police." Tagging it Sensitive sets flaggedDevan (used in endings epilogue text).
• Deductions:
    ◦ D2.1: "Devan's message [card: E_DEVAN_THREAT] was sent while he was [card: E_DEVAN_LIVESTREAM]. It really came from [▾ Devan's phone / Wren's laptop / Tess's phone]." Answer: Wren's laptop.
    ◦ D2.2: "Wren 'replied' [card: E_WREN_0304] while she was [card: E_SLEEP_DEC14]."
    ◦ D2.3 (final): "Devan's plea [card: E_DEVAN_JUNK] was hidden by a rule created at [card: E_MAILRULE_0311]. Someone else was [▾ stalking Devan / using Wren's computer / hacking Devan's phone]." Answer: using Wren's computer.
• Transition: corruption → 2. Chapter card "Chapter 3 — Ghost in the Machine."
Chapter 3 — "Ghost in the Machine" (~40 min)
• Settings: corruption 2. Process & Log Viewer unlocks at start (Marcus: "run the intake diagnostics for me? just open Process & Log Viewer and screenshot nothing lol, it's automatic").
• Surface task: "Run diagnostics" (open the viewer), then "Review smart-home accounts for closure."
• Evidence:
    ◦ E_AFTERGLOW_PROC — Processes tab: afterglow_svc, user SYSTEM, permissions: camera, microphone, keyboard, files, network; started Oct 3, 2025, 10:31 PM. LED blinks once the first time this row is selected.
    ◦ E_AFTERGLOW_NET — Network tab: afterglow_svc → sync.afterglow-cdn.net:443.
    ◦ E_LANTERN_EMAIL — found by searching "lantern_keeper" or "lossless" in Postbox (it's in Archive), Oct 3, 2025, 10:22 PM, subject "a tape from 2009": "I was there in 2009. Listen to this. You'll need the lossless player, the file's too big for normal ones." Link: LosslessPlayer_setup.exe (present in Downloads).
    ◦ E_PORT_ELLERY_IP — Metadata of that email: "Received from 66.212.14.87 (Port Ellery, ME, US)."
    ◦ E_TAPE_411 — Waveline callie_lanternnight.wav, transcript line at 4:11: "[a girl laughs, close to the mic]".
    ◦ E_TEXT_TESS_1251 — Relay, Wren → Tess, Feb 7, 12:51 AM: "can you come over. i think someone's been in my laptop. not paranoid this time." (Delivered, never read-receipted.)
    ◦ E_HEARTH_UNLOCK_112 — Hearth Home lock log: "Feb 7 01:12 AM Unlocked — Desktop App (WREN-MBP)." Scrubbing the timeline to 1:12 plays the door set piece and the LED blinks once.
    ◦ E_LIGHTS_113 — Living Room Lights: "Feb 7 01:13 AM On — Switch."
    ◦ E_HR_ZERO_130 — Pulse Feb 7 heart-rate view; flatline at 1:30 AM (set piece).
    ◦ E_MEDDROP_DEVICE — MedDrop order metadata: "Placed from: Bramble OS Desktop (WREN-MBP), Dec 27, 2025, 2:40 AM."
    ◦ E_OWEN_EMAILS — Postbox, three emails from Owen Brandt (Sep–Oct 2025), harshest: "Leave my sister in the ground where she belongs."
• Marcus's first crack: when E_AFTERGLOW_PROC is pinned, Marcus: "oh that's ours! Afterword intake agent, totally normal." Choice: ["It was installed Oct 3. You got this laptop in March."] / ["Ok cool."]. If the first: typing indicator runs 9 seconds, stops, starts again, then: "clock drift, probably." Nothing else for 2 minutes.
• Deductions:
    ◦ D3.1: "Wren's laptop was taken over by [card: E_AFTERGLOW_PROC], installed from [card: E_LANTERN_EMAIL]."
    ◦ D3.2: "At [card: E_HEARTH_UNLOCK_112] the front door was opened by [▾ Wren / Tess / Wren's laptop]. Her heart stopped at [card: E_HR_ZERO_130]." Answer: Wren's laptop.
    ◦ D3.3 (final): "The sleeping pills were ordered [card: E_MEDDROP_DEVICE], and the tape came from [card: E_PORT_ELLERY_IP]. Whoever was inside her laptop is connected to [▾ Portland / Port Ellery, Maine / Tucson]." Answer: Port Ellery, Maine.
• Notebook auto-note after D3.3: "Owen Brandt is a deputy in Port Ellery…" (the player now suspects Owen).
• Transition: corruption → 3, rain begins. "Chapter 4 — The Lantern Girl."
Chapter 4 — "The Lantern Girl" (~45 min)
• Settings: corruption 3. Show Hidden unlocks at start (Marcus: "family asked if there were hidden photo folders, can you check?").
• Surface tasks: check hidden folders; finish cataloging Port Ellery Research album.
• Story content: Corkboard opens fully: timeline cards for Oct 17, 2009, a map of the Wharf Row jetty, Eli Voss's jail log card with the officer's name blacked out (E_JAIL_REDACTED), a card "bike found: Wharf Row jetty, 10/18/09", a card "who pays for Mrs. Brandt's care home??". Episodes 5–7 transcripts unlock.
• Evidence:
    ◦ E_OWEN_CARE — Owen's later email, Dec 2025: "My mother's care is paid for by people who'd rather this stayed quiet. You don't get it."
    ◦ E_TESS_CODE_214 — Hearth lock log: "Feb 7 02:14 AM Unlocked — Keypad (Tess)." (It was always in the log; the player now has reason to read past 1:12.)
    ◦ E_TESS_STATEMENT — Driftwood cached Portland Tribune article, Feb 9, 2026, "Podcaster Found Dead in Pearl District Apartment": "Albright, who found Castellano with the building manager Sunday morning, said she had last seen her Friday afternoon."
    ◦ E_AGEPROG — hidden C:\Users\wren\.cache\tp\callie_age_progression.png: Callie at 16 aged to ~30, with the eyebrow scar.
    ◦ E_TESS_PHOTO — Snapshots IMG_1980.png, Tess at the mic, scar visible, caption "my producer hates this photo".
    ◦ E_DOODLE_2009 — Snapshots Port Ellery Research album, IMG_0874.png: photo of Callie's 2009 school notebook (Wren got it from the school archive) with the lantern doodle.
    ◦ E_DOODLE_SCRIPT — LOW TIDE\S2\scripts\ep06_script_TA_edits.pdf: Tess's margin notes with the same lantern doodle.
• Marcus, after D4.2: "wow. good catch. did Wren record Tess saying any of this? flag every audio file straight to me. don't open them, they might be evidence." Choice: ["Sure."] / ["I'll keep reviewing them myself."]. The second sets toldMarcusTruth=false, and Marcus replies "suit yourself :)" with a 3-second delay.
• Deductions:
    ◦ D4.1: "Tess's code opened the door at [card: E_TESS_CODE_214], but she told police [card: E_TESS_STATEMENT]. Tess [▾ told the truth / lied]." Answer: lied.
    ◦ D4.2 (final, plays the reveal set piece): "[card: E_AGEPROG] matches [card: E_TESS_PHOTO]: the same [▾ eyes / scar / hair]. [card: E_DOODLE_2009] matches [card: E_DOODLE_SCRIPT]. Tess Albright is [▾ Callie's sister / Callie Brandt / Callie's killer]." Answers: scar, Callie Brandt.
• Transition: Tess's People card updates in handwriting: "Callie Brandt." "Chapter 5 — Undertow."
Chapter 5 — "Undertow" (~40 min)
• Settings: corruption 3. Incident Report unlocks at start (Marcus: "if you think anyone's responsible, file it here, we pass reports to the authorities. honestly? the producer lied about being there. just saying.").
• False ending: submitting an Incident Report naming Tess at any point in Ch 5 triggers ending E0 "Closed" (Section 10). Naming Devan or Owen: Marcus "got it, forwarded :)" and nothing happens; the Notebook adds a handwritten line "…did that feel right?" Naming Marcus or Daniel Kessler: "Report bounced: Afterword staff can't be reported through Afterword systems."
• Evidence:
    ◦ E_TESS_RIDESHARE — Calendar, Tess's shared layer: rideshare receipt, pickup 1:58 AM (Alberta St), drop-off 2:12 AM (Wren's building).
    ◦ E_TESS_VOICEMAIL — Relay voicemail bubble from Tess, Feb 7, 2:52 AM (full transcript in Section 11).
    ◦ E_SESSION_NOTES — locked note "Session notes — T (Nov 9)". Decryptor unlocks when D5.1 is solved. Key WharfRow2009, from the corkboard: a sticky "session notes key = where the bike was + the year" next to the "bike found: Wharf Row jetty" card. Note text describes Callie's account and names the killer only as "D.K."
    ◦ E_KESSLER_SEAFOOD — Driftwood cached kesslerseafood.com/about: "Family-owned since 1948. Daniel Kessler, Vice President 2008–2012."
    ◦ E_ABOUT_AFTERWORD — Console → Settings → Help → About Afterword: "Founded in 2019 by Daniel Kessler, who lost his father and saw how hard digital goodbyes can be."
    ◦ E_NETWORK_ENDPOINT — Console → Settings → Network: "Sync endpoint: sync.afterglow-cdn.net:443."
    ◦ E_OWEN_DRAFT — Postbox Drafts: "Episode 9 — for Owen", to owen.brandt@hancockso.me.gov, originally scheduled Feb 10, 9:00 AM, status "Schedule cancelled 02/07 01:47 AM", attachment slot reads "(attachment removed)". Opening it sets foundOwenDraft. (It's visible in Drafts from Ch 1, but only becomes meaningful now.)
• Deductions:
    ◦ D5.1: "Wren's heart stopped at [card: E_HR_ZERO_130]. Tess arrived at [card: E_TESS_RIDESHARE]. Tess [▾ killed her / found her already dead] [card: E_TESS_VOICEMAIL]." Answer: found her already dead.
    ◦ D5.2: "Callie saw [card: E_SESSION_NOTES] drown Tomás Reyes. D.K. is [▾ Deputy Kane / Daniel Kessler / Dale Kirby] [card: E_KESSLER_SEAFOOD], who founded [card: E_ABOUT_AFTERWORD]." Answer: Daniel Kessler.
    ◦ D5.3 (final): "The spyware reported to [card: E_AFTERGLOW_NET]. My console reports to [card: E_NETWORK_ENDPOINT]. The spyware is [▾ a hacker's / Afterword's / the police's]." Answer: Afterword's.
• Transition: after D5.3 the LED blinks twice. Marcus: "you've been quiet for a while. everything ok over there?" Corruption → 4. "Chapter 6 — Executor."
Chapter 6 — "Executor" (~45 min)
• Settings: corruption 4, music "Executor". A new folder C:\Afterword_Intake\ appears with 0388_notes.txt.
• Evidence:
    ◦ E_PRIYA_NOTES — 0388_notes.txt (text in Section 11).
    ◦ E_BANGOR_2010 — found by searching "Voss" in Driftwood history: cached Bangor Daily News, Mar 13, 2010, "Suspect in Brandt Disappearance Found Dead in Cell," with a pixel photo captioned "Corrections Officer Marcus Dunleavy" (Wren circled it in red).
    ◦ E_MARCUS_AVATAR — right-click Marcus's avatar in chat → "Pin to Notebook" ("Marcus Hale, Afterword"). Same face shape, older, mustache now gray.
    ◦ E_DOORBELL_109 — Hearth Home Doorbell Cam saved frame, Feb 7, 1:09 AM: figure in a dark rain jacket, face hidden by hood, a steel watch with a mint-colored dial catching the porch light.
    ◦ E_KEYNOTE_WATCH — Driftwood cached afterword.com/blog/five-years: Reel-style video, Kessler handing a steel watch with a mint dial "to Marcus, who's been with me from the very beginning."
    ◦ Also used: E_MARCUS_WESTCOAST (Ch 0), E_MARCUS_SLIP (Ch 2), E_JAIL_REDACTED (Ch 4).
• Lockdown trigger: the first of (open E_PRIYA_NOTES) or (pin E_BANGOR_2010). Marcus switches to capitals:
    ◦ "You opened 0388_notes.txt at [time]."
    ◦ "I'd like you to stay inside the Catalog from here on."
    ◦ "This is for your protection. Some of what's on that machine is upsetting, and people who spend too long with the dead start to see patterns that aren't there."
    ◦ "Priya did."
    ◦ Then the console lockdown set piece (Section 5). The LED stays on for 3 seconds.
• All Ch 6 evidence is reachable without locked tools (Driftwood, Hearth Home, chat and Notebook are never locked).
• Deductions:
    ◦ D6.1: "The officer on duty when Eli Voss died [card: E_BANGOR_2010] is the same man as [card: E_MARCUS_AVATAR]."
    ◦ D6.2: "The man at Wren's door [card: E_DOORBELL_109] wore the watch Kessler gave Marcus [card: E_KEYNOTE_WATCH], and Marcus was [card: E_MARCUS_WESTCOAST]."
    ◦ D6.3 (final): "Marcus named [card: E_MARCUS_SLIP] before anyone had found it. Marcus Hale [▾ is protecting me / killed Wren / is Priya]." Answer: killed Wren. Plays the Marcus title-bar set piece.
• Transition: corruption → 5. "Chapter 7 — TIDEPOOL."
Chapter 7 — "TIDEPOOL" (~40 min)
• Settings: corruption 5. Music "TIDEPOOL" (near silence).
• Trigger: 20 seconds into the chapter, READ_ME_LISTENER.txt and a shortcut tidepool appear on the desktop (set piece 7). The shortcut opens the mount dialog directly, so Show Hidden isn't needed.
• The four fragments (none require locked tools):
    1. REYES — Waveline: open LOW TIDE\Assets\lowtide_outro.wav, toggle Spectrogram.
    2. 17 — Snapshots: IMG_0917.png ("the jetty, 2025" in the Port Ellery Research album). Snapshots' built-in Info button (native to the app, not the Console) shows GPS 44.38812, -68.20417. Last two digits of the longitude: 17.
    3. LANTERN — first letters of Season 2 Episodes 1–7 (titles in Section 11).
    4. 749 — days.xlsx.
• Password: REYES17LANTERN749. Mounting plays a music-box resolution and mounts drive T:.
• Contents: callie_testimony.wav (38:12 long; the player hears the key 6-minute excerpt in Section 11; the rest can be skimmed), dossier.pdf (Wren's 6-page evidence summary as an in-game PDF viewer with pixel-styled pages), hi.mp4 (Wren's video).
• Wipe trigger: when hi.mp4 ends (or 3 minutes after mounting, whichever first), Marcus, in capitals: "I'm sorry it came to this. It isn't personal." Then the remote wipe starts: 5:00 real-time countdown (set piece 8). Everything outside drive T: and Postbox Drafts gets deleted in visible batches.
• Player options during the wipe are listed in Section 10.
• Secret: clicking Aftie in the console header 5 times (Aftie's hollow eyes blink normally once) opens This Device.
10. Endings
Five endings: one false ending (Ch 5) and four in Ch 7. Each ending is an epilogue sequence of "news notifications" and short text cards, then credits, then return to the main menu with the ending added to the Endings gallery. Each ending autosaves a "cleared" flag that unlocks Chapter Select.
Player actions during the wipe (Ch 7)
Action
How
Result
Do nothing / timer hits 0:00
—
Ending A
Hand it over
Console button "Submit recovered materials to Trust & Safety" (Aftie smiling, glowing mint)
Ending A
Leak to the press
Driftwood: cached portlandtribune.com/tips page has a working "Submit a tip" form; attach any files from T: and submit
Ending B (whatever is attached)
Send to Owen
Postbox Drafts → "Episode 9 — for Owen" → drag callie_testimony.wav onto it (or Attach → browse to T:) → Send
Ending C, or D if secret conditions met
Sending to Owen without the testimony attached shows a dialog in Wren's voice blip: "he needs to hear her. attach the recording." and doesn't send. Postbox and the Drafts folder are never deleted by the wipe (Marcus's 1:47 AM script missed it then and the wipe skips it now; this is canon, note it in dossier.pdf: "they never check Drafts").
E0 — "Closed" (false ending, Ch 5)
• Marcus: "Thank you, 0419. Really. We'll take it from here."
• Notifications: "Podcast Producer Arrested; Revealed to Be Missing Maine Teen" → "Case EXEC-0419 closed. Device wiped."
• Silent black card: Callie's recording was never found.
• Short credits. Then a menu card: "Something about this didn't sit right. [Return to Chapter 5]" which reloads the autosave from the start of Ch 5.
A — "Gentle Goodbye"
• Marcus: "You did right by her, kid." A toast: "$500 diligence bonus added to your contractor account."
• Notifications: "Low Tide Episode 9 Will Not Air, Family Says" → "Tess Albright leaves Portland" → "Owen Brandt sworn in as Hancock County Sheriff." If flaggedDevan: "Line cook questioned in podcaster's death; no charges."
• Final shot: desktop gone black. In the bezel, the webcam LED turns on and stays on for one full second. Credits with Aftie's lantern red.
B — "Dead Air"
• Wipe continues to 100% anyway. Notifications over 30 seconds: "Late Podcaster's Notes Accuse Tech CEO" → "Afterword: 'Baseless theories from a troubled woman'" → "Kessler attorneys threaten suit" → (if testimony was attached) "Anonymous audio's authenticity disputed" → "Afterword announces leadership transition" → "Former Afterword staffer Marcus Hale could not be reached."
• Final card: Some of it got out. Not enough. Callie stayed hidden. Credits, Aftie's lantern flickering between yellow and red.
C — "Low Tide" (main good ending)
• On Send: the wipe bar freezes at 97%, glitches, and stops. Marcus's chat window shows typing… then closes on its own.
• Ending C set piece (Section 5): windows close one by one, the tide comes in, night turns to dawn.
• Notifications, paced 4s apart: "Hancock County reopens 2009 drowning of union organizer Tomás Reyes" → "Jail log in 2010 death of Eli Voss unsealed" → "Former corrections officer arrested at Portland airport" → "Afterword CEO Daniel Kessler resigns" → "Woman missing since 2009 walks into Port Ellery sheriff's office."
• Final audio sequence: Low Tide S2E9 "The Lantern" in Reel: pixel art of a mic in a dim room, Tess's voice blips (now labeled "Callie"), music "The Lantern". Transcript: "My name is Callie Brandt. This episode was supposed to be Wren's. So let me tell it the way she would have." Then 3 more lines (Section 11). Credits, Aftie's lantern warm yellow.
D — "Afterword" (secret ending)
• Conditions: all 3 of Priya's notes read (priyaNotesFound === 3), killedOwnAfterglow true (via This Device → End Process on afterglow_svc.exe) before sending, and the Owen email sent with the testimony.
• Plays all of Ending C, then, after the credits: one last chat bubble arrives even though the window was closed: Marcus: "Smart. She'd have liked you." The chat window fades for good.
• New email in a plain contractor inbox: from unknown sender, subject "0388": "I'm alive. They moved me to a 'special project' in Maine and I walked out. Thank you for finishing it. — P.N. (0388)"
• Last screen: Wren's beach wallpaper at full dawn, high tide, birds back, no UI. Hold 8 seconds. Fade to the title "AFTERWORD" in Pixelify, Aftie beside it with his lantern, normal and cute again.
Priya's three notes (for Ending D)
1. C:\Afterword_Intake\0388_notes.txt (Ch 6).
2. 0388_scratch.txt in the Recycle Bin, deleted Mar 15, 2026 by "svc_trustsafety" (visible from Ch 1; restorable with Recovery Ch 1–5): "1:47 deletions weren't sync. look at the process list."
3. A cell comment on days.xlsx row Day 749 (visible from Ch 3): "her count matters. someone should finish this. — P".
The Notebook shows a small counter "Priya: 1/3" once the first is found, so completionists know to look.
11. Content manifest
The game's length and emotional weight come from Wren feeling like a real person. Write all filler content in-world and in-character: Wren is funny, self-deprecating, a little chaotic, loves her mom, misses her cat, takes her sobriety seriously, and is a dogged reporter. About 70% of her files should be ordinary life (groceries, karaoke, podcast logistics, recovery milestones, bad dating-app screenshots, recipes she'll never make), so the important 30% hides in plain sight. Never put a clue in a file that exists only for that clue.
Volume targets
Content
Count
Emails (Postbox)
~180, across Inbox/Sent/Drafts/Junk/Archive, Jun 2025–Feb 2026
Messages (Relay)
~400 across 7 threads: Tess, Devan, Mom, Dr. Lena Okafor, Sam (neighbor, cat-sitter), "low tide crew" group (Wren, Tess, Jules the audio intern), unknown number (2 spam texts)
Photos (Snapshots)
~140, with captions and EXIF
Audio (Waveline)
Season 2 Ep 1–8 rough cuts (Ep 1–4 ~5 min of transcript each, Ep 5–8 ~3 min), 10 voice memos, callie_lanternnight.wav, lowtide_outro.wav, callie_testimony.wav, tomas_union_1999.wav (Reyes at a union meeting, 1 min)
Notes
~25 notes (episode outlines, grocery lists, gratitude lists, interview questions, "things Professor did")
Driftwood cached pages
~20 (listed below) plus history of ~150 entries
Calendar
~120 events Jun 2025–Feb 2026, including weekly recovery meetings (Tue/Thu 7 PM)
Pulse
daily HR and sleep data for Dec 1, 2025–Feb 7, 2026 (generated, with canon points fixed)
Season 2 episode titles (canon)
1. "Lights on the Water" (Sep 9, 2025)
2. "After the Festival" (Sep 23)
3. "Nobody Saw Anything" (Oct 7)
4. "The Drifter" (Oct 21)
5. "Eli" (Nov 4)
6. "Rumors" (Nov 18)
7. "Northbound" (Dec 2)
8. "The Other Body" (Dec 16) — about Tomás Reyes
9. "The Lantern" (scheduled Feb 10, 2026; never released)
File system (key paths)
C:\Users\wren\
  Desktop\            READ_ME_LISTENER.txt (Ch7), tidepool (shortcut, Ch7), sticky note
  Documents\
    LOW TIDE\
      S1 - Harrow Street Fire\     (finished season: scripts, notes)
      S2 - The Lantern Girl\       (deleted 1:47, restored Ch1; audio indexing until Ch2)
        episodes\  ep01–ep08 .wav
        scripts\   ep01–ep08 scripts .pdf incl. ep06_script_TA_edits.pdf
        research\  Voss_jail_log.pdf, reyes_obituary.pdf, festival_map.png
      Assets\                      lowtide_outro.wav, lowtide_logo.png
    recovery\         days.xlsx, gratitude lists, step work (kept tasteful, not explicit)
    taxes, recipes, apartment lease, etc.
  Downloads\          LosslessPlayer_setup.exe, callie_lanternnight.wav, press kit
  Music\ Pictures\ Videos\
  .cache\tp\          (hidden) callie_age_progression.png, tidepool.vol
C:\Afterword_Intake\  0388_notes.txt (Ch6)
T:\                   (TIDEPOOL, Ch7) callie_testimony.wav, dossier.pdf, hi.mp4
Driftwood cached pages
lowtidepod.com (episode list), Pixelgram @devan.cooks, Portland Tribune death article (Feb 9, 2026), Portland Tribune tips page, Bangor Daily News 2009 "Port Ellery Teen Missing After Lantern Night", Bangor Daily News 2010 Voss article, Port Ellery town site (Lantern Night history: lanterns floated off Wharf Row every Oct 17 since 1902), kesslerseafood.com/about, afterword.com (home, pricing, team page with Marcus Hale headshot, blog/five-years), meddrop.health, hearthhome.com support, a fan forum "Tidewatchers" thread speculating about Callie (theories include "she ran"), a recovery meeting finder, a cat memorial page Wren made for Professor, a recipe blog, a karaoke bar's events page.
Hearth Home lock log (exact)
HEARTH Home — Front Door — Activity
Feb 6  11:02 PM  Locked          Keypad (Wren)
Feb 7  01:12 AM  Unlocked        Desktop App (WREN-MBP)
Feb 7  01:41 AM  Locked          Manual
Feb 7  02:14 AM  Unlocked        Keypad (Tess)
Feb 7  02:31 AM  Locked          Manual
Feb 8  10:05 AM  Unlocked        Master Key (Landlord)
Add ordinary entries for the preceding two weeks (Wren leaving for meetings, Sam feeding nothing since Professor died but checking mail, deliveries) so the night of Feb 7 doesn't stand out until you read it.
Key texts (use exactly)
lantern_keeper email (Oct 3, 2025, 10:22 PM):
Subject: a tape from 2009 I was there in 2009. I've had this for years and never knew who to give it to. Listen to this. You'll need the lossless player, the file's too big for normal ones. Please don't say my name on the show. — a friend of Port Ellery
Session notes — T (Nov 9), decrypted:
T told me tonight. All of it. She's Callie. I knew from the photo but hearing it… She was under the Wharf Row pier on Lantern Night. Saw Tomás Reyes and a young guy arguing at the end of the jetty. Then the young guy held him under. She says she'll never forget his face because she'd seen it on the cannery billboard her whole life. D.K. She ran because everyone she could tell worked for his father. Recorded it on the Zoom recorder, NOT the laptop. Keeping it off the laptop. Ep 9.
Tess's voicemail (Feb 7, 2:52 AM):
[Rain. Car engine idling. Breathing.] Wren. Wren, I'm sorry. I'm so sorry. I should have called, I know, I know I should have — but if they print me, it's over, they'll know who I am and then he'll know where I am. You know that. You're the only one who knows that. [long pause] I left you there. I left you on the floor. [click]
0388_notes.txt:
EXEC-0388 — working notes — Mar 13 deletions at 1:47 were remote. not sync. TOD is 1:00–1:40. asked Hale about it. he got weird. asked what else I'd opened. if I'm reassigned it's because of this. whoever's next: don't ask him. just keep going. she left something, I can feel it.
READ_ME_LISTENER.txt:
hey. if you're reading this, the spyware just lost admin rights, which means someone at Afterword got nervous and locked down the machine. which means you found something. good.
I'm going to assume I'm dead. that's a weird sentence to type on a tuesday.
I didn't remove their program because they'd have known I'd found it. so I hid things in places a program won't look. programs are very good at finding files. they're bad at listening to music, and looking at pictures, and counting.
four pieces, in this order, no spaces:
1. what my outro says when you look at it instead of listening.
2. the last two numbers of where the jetty is (the photo knows).
3. the first letter of the first seven.
4. how many days I made it.
the shortcut's on the desktop. you've been living in my stuff for hours. you already know most of this.
— W
p.s. the cat in IMG_2231 is named Professor and he was the best boy.
hi.mp4 transcript (Wren on her couch, Feb 3):
Hi. Hey. Okay. [laughs, wipes eyes] I've done like nine takes of this. So. If you're watching this, you probably work for Afterword. Which means they sent you to bury me. I know that's what the job is. Close the accounts, save the photos for my mom, wipe the rest. I get it. It's a job.
But you don't have to. You've seen enough by now to know what's true. The girl in that recording has been hiding for sixteen years because nobody would believe her. I believed her. I need one more person to.
Owen's email is in Drafts. They never check Drafts. Attach her recording and hit send. That's it. That's the whole favor.
Okay. That's— [reaches for camera] tell my mom the karaoke videos are non-negotiable. She has to keep those.
callie_testimony.wav (key excerpt the game plays in full):
WREN: Whenever you're ready. You can stop any time. CALLIE: [long pause] I was under the pier because I wasn't supposed to be out. And I heard them yelling, and it was Mr. Reyes, the union guy, the one who gave all the kids those little flashlights at the strike. And Danny Kessler. And then there wasn't yelling. There was just— splashing. And then there wasn't splashing. CALLIE: He looked right at my bike. He didn't see me. He saw my bike. CALLIE: I didn't go home. I knew if I went home I'd have to tell someone, and everyone I could tell worked for his dad. WREN: Where did you go? CALLIE: North. A woman from the shelter in Ellsworth drove me to the border and didn't ask my name. I was Callie until the bridge. [pause] Then I wasn't anybody for a long time. CALLIE: And then they said Eli did it. And then Eli was dead. And I was in Halifax watching it on a library computer, and I knew it was my fault for running. WREN: It wasn't your fault. CALLIE: [quiet] Say it again. WREN: It wasn't your fault, Cal.
Episode 9 "The Lantern" (Ending C/D):
CALLIE: My name is Callie Brandt. This episode was supposed to be Wren's. So let me tell it the way she would have. CALLIE: It starts with a girl who wasn't supposed to be out. CALLIE: And it ends with a woman who went through every single thing somebody left behind, and paid attention. CALLIE: This is Low Tide. Thanks for listening.
dossier.pdf (6 pages, summarize in Wren's voice): p1 the 2009 timeline; p2 Reyes and the union dispute with Kessler Seafood; p3 Eli Voss's arrest and death, officer Dunleavy, the redaction; p4 Dunleavy → Kessler Seafood security → "Marcus Hale" at Afterword (photo comparison); p5 afterglow_svc and its server, Afterword's "intake agent"; p6 "what I need": Owen to reopen Reyes, and "they never check Drafts."
12. Milestones, testing and acceptance
Build in this order. Each milestone must build, pass tests and run before the next starts. Commit at the end of each.
1. Scaffold: Electron + Vite + React + TS, IPC save/load, logical-stage scaling, fonts bundled, tokens.css, README, GitHub Actions workflow, npm run dist:win producing both exes (even if the game is just a boot screen).
2. OS shell: desktop, wallpaper canvas, icons, taskbar, start menu, window manager with all animations, context menus, dialogs, toasts, custom cursors, all pixel sprites.
3. Audio engine: buses, all SFX recipes, music sequencer with all 7 tracks, ambience, voice blips, settings sliders.
4. Core systems: game state, saves (autosave + 3 slots), trigger bus, virtual filesystem, search, Notebook (pinning, deductions, People, Timeline), hints, chat system, Executor Console with all tools, debug menu, main menu, settings.
5. Apps: all 16 apps plus TIDEPOOL, the PDF viewer, Reel video player, Waveline with real STFT spectrogram.
6. Content Ch 0–3: all files, messages, emails, photos, audio transcripts and triggers for these chapters, fully playable through D3.3.
7. Content Ch 4–7 + endings: fully playable to all 5 endings.
8. VFX and corruption: all corruption levels, all set pieces, LED blinks, glitch, Reduce Flashing/Motion variants.
9. Polish pass: play the full game start to finish via normal UI (not debug) at least once per ending. Fix every rough edge: timing, hover states, sound levels, typos, overlaps at 1280×720 and 2560×1440.
Automated tests (Vitest)
• Canon consistency: a test that loads all content and checks every timestamp tied to a canon event matches canon.ts (e.g. no file says the door unlocked at any time other than 1:12 AM).
• Reachability: for every deduction, every required evidence ID is (a) defined, (b) visible in or before that chapter, and (c) obtainable with the tools unlocked at that point. For Ch 6–7, also obtainable with the lockdown tools disabled.
• Deductions: each has exactly one correct solution; wrong answers are rejected.
• Passwords: Lockbox, Decryptor and TIDEPOOL accept the listed variants and reject near-misses.
• Spectrogram: the generated lowtide_outro.wav buffer (sample rate 48000Hz) shows REYES: average energy in lit letter cells is at least 10× the surrounding background in the 14–17kHz band.
• Saves: serialize → deserialize round-trip equals original state; corrupted save file shows a friendly error and falls back to the previous autosave.
• Endings: a scripted run through the store API reaches each ending with the right conditions; Ending D is unreachable if any condition is missing.
• No placeholders: a test that fails if any content string contains "TODO", "lorem", "placeholder", "xxx" or "TBD".
Performance targets
• Cold start to boot screen under 3 seconds on a mid-range laptop.
• Idle CPU under 5% on the desktop (wallpaper paused when covered; animations via requestAnimationFrame only when visible).
• Stable 60fps when dragging windows with 8 windows open.
• Packaged installer under 150 MB.
Acceptance checklist (all must be true)
[ ] npm run dist:win (or the GitHub Action) produces Afterword Setup 1.0.0.exe and Afterword-1.0.0-portable.exe; both launch on Windows 10/11 x64 with no network.
[ ] A first-time player can finish the game in 4–5 hours using only in-game evidence and hints.
[ ] All 9 twists land in order, each discoverable before it's revealed.
[ ] All 5 endings reachable; Endings gallery and Chapter Select work.
[ ] Every app, tool and file in this document exists, opens and has real content.
[ ] All canon values match Section 3 exactly.
[ ] Cutesy-horror art direction implemented: pastel pixel desktop, Aftie, corruption levels 0–5, all set pieces.
[ ] All sounds and music are synthesized; every interaction has audio feedback; volume settings work.
[ ] Reduce Motion, Reduce Flashing, text size and CRT settings all work and persist.
[ ] Saves persist across restarts; autosave works; Alt+F4 prompts and saves.
[ ] Debug menu works and is hidden in normal production launches.
[ ] No console errors, no unstyled browser defaults, no placeholder text, no emoji glyphs (use pixel icons instead).
[ ] README explains how to build and run.
When everything above is done, write PLAYTEST_NOTES.md listing any design decisions you made where this document left room, and anything you'd want a human playtester to check.