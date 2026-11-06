# AFTERWORD playtest notes

This file contains story and ending spoilers. The README is spoiler-free.

## What was verified

- 39 Vitest tests cover collection sizes, content completeness, canonical event records, password variants, all sixteen deduction solutions and wrong answers, evidence availability, save serialization, lockdown survival, ending conditions, recovery of gallery discoveries, and the 300-tick wipe timeout.
- A real 48 kHz outro signal encodes REYES in the 14–17 kHz band. The FFT/Hann STFT energy test passes the required 10:1 threshold. The word was visually checked in Waveline.
- Full normal-UI automated runs reached E0, A, B, C and D. They opened apps, collected evidence, filled deduction pages and used the real ending controls. No renderer errors were recorded. E0 returned to its Chapter 5 checkpoint. D read the scratch note, cell comment and intake note, terminated the local simulated process, and attached the testimony to Owen's draft.
- The Owen form rejected a send without the recording before accepting it with the attachment.
- Electron IPC checks passed concurrent atomic writes, all three slots, corrupted-autosave fallback, settings changes and cancellation of the native close dialog. A local cold launch reached the renderer in about 0.9 seconds; this is a host measurement, not a cross-hardware guarantee.
- The packaged app fit 1280×720 and 2560×1440 logical display checks, kept eight apps open during a drag check, and ran with 130% text and reduced effects. Production debugging stayed hidden during an ordinary launch. `-- --debug` enabled it.
- `npm run dev` started Vite and Electron successfully after fixing the development-origin network guard. The packaged guard allows local resources only.
- Both unsigned Windows targets were produced below 150 MB. The installer bootstrap was opened without performing an installation. The portable EXE extracted and launched the contractor portal successfully.

Reports and screenshots are generated in `build/`; UI runs use isolated temporary save profiles. Automated UI scripts know the answers and advance epilogue cards, so their elapsed time is not a completion-time estimate.

## Design choices

- Ordinary correspondence is organized as small conversations, often quoting the preceding email. The archive includes everyday finances, the studio, meals, karaoke, Mom's lemons, Professor, recovery, and Wren's work with Tess and Jules.
- Photos use seeded scene families and a shared portrait painter. Tess and Callie share a face and eyebrow scar; the two Marcus portraits share facial features and differ in hair color. The lantern doodle uses the same painter in both sources.
- PDFs are local, read-only paginated documents rendered inside Bramble OS. Audio and video use procedural scenes, live synthesis, transcripts, transport controls and readable full transcripts. Transcript speed controls the live caption reveal.
- The TIDEPOOL key accepts case, spaces and hyphens as specified. Its administrator restriction prevents an early guessed key from starting the final wipe before Chapter 7.
- The wipe removes ordinary records in visible batches. Drafts, the recovered T: materials and the press submission route remain reachable. Evidence already in the private Notebook remains available during lockdown and deletion.
- Manual load and the false-ending checkpoint retain gallery discoveries and current accessibility settings. Saves keep a previous atomic version. The save writer queues concurrent requests per slot.
- Wren's task queue and the private Notebook are separate. Surface tasks guide browsing; deductions gate investigative chapters. The prologue requires its four tasks.
- The finale supports automatic epilogue pacing, pause and manual advancement. Good endings include the dawn transition, Episode 9 and credits; the secret route adds Priya's message and the quiet beach hold.
- Build preparation excludes the macOS symlinks in the Windows resource-editor archive, avoiding an administrator requirement. The tool download is checksum-pinned. No signing certificate is used.

## Human acceptance checks still needed

1. Have a new player finish without the build brief or known answers. Measure the requested four-to-five-hour target and record where browsing becomes repetition or where a deduction needs clearer evidence. Collection size alone does not prove pacing.
2. Review Wren's voice, ordinary correspondence, speaker attribution, chronology and the emotional balance around recovery and grief. Check whether the nine intended twists arrive in the right emotional order, even when evidence is found early.
3. Listen on laptop speakers and headphones. Balance UI sounds, synthesized voices, room tone, rain, the festival bed and the seven music patterns; check whether silence has enough impact.
4. Watch every reveal and ending without advancing the cards manually. Review the webcam scares, portrait comparison, lockdown, live deletions, twenty-second dawn transition and final eight-second hold with both accessibility modes.
5. Read long email threads, messages, scripts and PDFs at 100%, 115% and 130%. Inspect long filenames, search results, context menus, window resizing and dragging with a full taskbar.
6. Benchmark idle CPU and sustained dragging frame rate on representative mid-range hardware. The eight-window check confirms behavior, not a measured 60 fps guarantee.
7. Complete installation, shortcut creation, relocation, restart, save retention and uninstall on clean Windows 10 and Windows 11 profiles. The current host checks did not perform a full install/uninstall cycle.
8. Check both first-launch SmartScreen behavior and portable extraction under ordinary Windows account permissions. Builds are intentionally unsigned.

This is a playable release candidate with mechanically verified routes. The duration, performance and experiential targets above remain unverified until those human checks are completed.
