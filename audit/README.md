# AFTERWORD audit — start here

Independent audit of commit `a4a25cd`, 2026-11-06. No game files were changed.

## Spoiler map (Shreya, read this first)

| File | Safe for Shreya? |
|---|---|
| `AFTERWORD_AUDIT_REPORT.md` | Sections 1–15 yes. **Stop at Section 16.** |
| `AFTERWORD_BUG_REGISTER.md` | Sections 1–4 yes. **Stop at Section 5.** |
| `AFTERWORD_REQUIREMENTS_MATRIX.md` | Groups A–L yes. **Stop at Group M.** |
| `AFTERWORD_IMPROVEMENT_ROADMAP.md` | Yes (spoiler-free) |
| `AFTERWORD_CLAUDE_DESKTOP_HANDOFF.md` | Sections 1–6 yes. **Stop at the Appendix.** Give the whole file to Claude Desktop. |
| `screenshots/*.png` | Yes |
| `screenshots/SPOILERS/` | **No** |
| `test-results/runtime-probe.json` | **No** (contains leaked story text) |
| `test-results/ui-playthrough-C.log` | Mild (lists evidence IDs); avoid |
| `scripts/probe.ts` | Mild; avoid |

## Re-running the evidence
- `npm test`, `npm run build`
- `npx tsx audit/scripts/probe.ts` (needs `npm run build` first; writes to `audit/screenshots` and `audit/test-results`)
- `AFTERWORD_ENDING=C npx tsx scripts/playthrough.ts` (note: overwrites the tracked `build/spectrogram-playtest.png`; restore it with `git checkout -- build/spectrogram-playtest.png`)
