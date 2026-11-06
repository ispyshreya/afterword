# Build record

The original brief is preserved in BUILD_SPEC.md. Milestones 1–8 were built, tested, launched, and committed independently. Milestone 9 adds the full UI route checks, fixes they exposed, packaging checks, and the final documentation.

| Milestone | Result |
| --- | --- |
| 1. Scaffold and packaging | Electron/Vite/React/TypeScript; atomic IPC saves; both Windows targets produced |
| 2. OS shell | Pixel beach, icons, window management, taskbar and application menu |
| 3. Audio | Synthesized buses, SFX, seven procedural music patterns, real spectrogram signal |
| 4. Investigation systems | Typed canon/evidence, Notebook, deductions, hints, saves, settings, chat and tools |
| 5. Apps | Sixteen desktop apps, TIDEPOOL, PDF pages, media playback, offline document handoffs |
| 6. Chapters 0–3 and archive | Complete deduction path; authored episodes and ordinary-life collections |
| 7. Chapters 4–7 and endings | All sixteen deductions, encrypted volume, wipe, all five epilogues, Priya route |
| 8. Corruption and presentation | Six corruption levels, portraits, reveal overlays, webcam light, dawn finale, accessibility variants |
| 9. Automated playtest and packaging | All five routes passed through normal UI; packaged layout, portable launch, debug, saves and developer launch checked |

39 automated tests pass. Collection targets: 180 ordinary emails, 400 ordinary messages, 140 generated photos, 25 notes, 120 calendar events, eight episode transcripts and ten voice memos, plus the required evidence and final-drive documents. There are 977 content records with approximately 33,274 words including quoted correspondence and repeated source documents.

The build host runs Windows 11 and Node 24. CI selects Node 20. The supplied Electron/Vite/React major constraints are maintained.

Human acceptance remains necessary for first-play duration, emotional pacing, fine audio balance, sustained frame-rate/CPU targets on representative hardware, Windows 10, and a complete installer install/uninstall cycle. The bootstrap and portable launcher were tested on this Windows host. These checks are separated from the completed mechanical route tests in PLAYTEST_NOTES.md.
