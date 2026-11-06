# Rules for every session on AFTERWORD

## Spoiler protection (non-negotiable)
Shreya, the owner, will play this game blind. She reads your chat output,
commit messages and reports.
- Before starting, read audit/AFTERWORD_CLAUDE_DESKTOP_HANDOFF.md in full
  (including the Appendix) and audit/AFTERWORD_BUG_REGISTER.md Section 5.
  You need the story details to fix things correctly.
- NEVER write story details anywhere Shreya will see them: chat replies,
  end-of-session summaries, commit messages, PR descriptions, README,
  PLAYTEST_NOTES.md, test names, or console logs. That means no character
  identities or relationships, no solutions, passwords, clue meanings,
  twist descriptions, or ending conditions.
- Describe your work by component and mechanic only, e.g. "Notebook People
  tab now reveals cards from evidence flags" (good), not what any card says.
- If you must record story-specific notes, put them in
  audit/SPOILERS_DEV_NOTES.md (create it if needed). Never summarize that
  file in chat.
- Save any spoiler-bearing screenshots, recordings or dumps only under
  audit/screenshots/SPOILERS/. Never put them anywhere else.

## Source of truth
- BUILD_SPEC.md is the design. Canon values in src/content/canon.ts never
  change unless a task explicitly says so.
- audit/ files describe current defects. Bug IDs (AW-###) and roadmap IDs
  (1.1, 2.4, ...) refer to them.
- Don't rewrite things the handoff (Section 5) says are sound: electron
  main/preload, saves, canon, deductions, endings logic, passwords,
  spectrogram, the visual style, and the authored long-form writing.
  Extend them.

## Quality bar: commercial release
- Every change ships with tests where testable. npm test and npm run build
  must pass before every commit.
- Keep the five UI route scripts (npm run test:ui with
  AFTERWORD_ENDING=E0|A|B|C|D) passing. Update them when the UI changes.
- Commit after each roadmap item with a spoiler-free message:
  "fix(notebook): roadmap 1.1 reveal model (AW-001, AW-004)".
- No placeholders, no TODOs, no emoji glyphs, no unstyled browser defaults.
- Shell note: delete process.env.ELECTRON_RUN_AS_NODE before launching
  Electron from scripts.

## End-of-session report (this exact format, spoiler-free)
1. Roadmap/bug IDs completed
2. Tests: counts before and after, all passing yes/no
3. Anything not finished, by ID
4. Anything Shreya needs to do (decisions, installs), in plain words
