# SPOILERS — developer notes (Shreya: do not read)

> Story-specific notes for agents working on AFTERWORD. Never summarize this
> file in chat, commits, or reports.

## Session 1 — leak review (roadmap 1.1–1.3), 2026-11-06

Method: dumped every content item newly visible at each chapter start
(`audit/screenshots/SPOILERS/leak-dump/chN.txt`, script `dump.ts` in the same
folder), grepped for cast names, relationships, drive filenames, and twist
keywords, then read every hit against BUILD_SPEC §9 and the deduction order.
Also reviewed hard-coded component strings (Notebook, AppRouter, Chat, Reel,
App boot card, Calendar, console greetings, Corkboard, Driftwood, Postbox,
My Files).

### Reveal model
- `src/content/reveal.ts` — conditions: chapter / flag / solved / pinned /
  opened (id list, `*` prefix) / any / all.
- `src/content/people.ts` — 12 cards (Dunleavy is a handwritten line on the
  Marcus card after D6.1, not a separate card; Priya is shown as "Priya" only,
  surname never displayed). Per-line conditions; line ids `x.lN`.
- Incident Report lists `reportable` revealed people; values are person ids.
  `submitReport` (store): Ch5 + tess|callie → E0; marcus|kessler → bounce;
  others → "got it, forwarded :)" + Notebook line "…did that feel right?"
  (was a toast; spec says Notebook).
- Wren's sober date (= Lockbox answer) was on her Ch0 card; now gated to
  opening/pinning the chip photo or days.xlsx, or D1.1.
- Notebook header "Priya: n/3" counter removed (revealed the secret-ending
  collectible count and attributed the Ch1 scratch note to Priya).

### Per-chapter checklist (chapter start, max-knowledge state)
| Ch | Item | Problem | Fix |
|---|---|---|---|
| 0 | People tab | Owen = Callie's brother; Kessler = Afterword + Kessler Seafood; Reyes/Voss listed; sober date | Reveal model |
| 0 | Driftwood tips form | Listed T: filenames | Generic Attach… picker, mounted drives only |
| 0 | Reel onboarding video | Contained the five-year keynote watch handover (D6.2 payload, Ch6) and named Kessler | Rewritten as plain onboarding, speaker "FOUNDER" |
| 0 | Boot card | "Daniel Kessler · Founder, Afterword" | "Afterword · Executor onboarding" |
| 0 | `web_team` (afterword.com/team) | Named Daniel Kessler as CEO from Ch0; Kessler Seafood appears in Ch2 episodes → D5.2 guessable at Ch2 | Moved to chapter 5 |
| 0 | Driftwood History panel | Listed URLs of pages not yet cached (later-chapter pages) | Filtered to visible pages |
| 0 | Corkboard | Whole board visible, incl. "Talk to Tess … witness" | Cards gated: Ch0 lantern + 3 planning cards; Ch2 Voss, Reyes; Ch4 bike, jail log, care home, jetty photo; Ch5 session key, Talk to Tess |
| 0 | Postbox Drafts | Toolbar button jumped straight to the Owen draft; Drafts held only that draft | Button opens folder; 4 ordinary drafts added; every draft gets the same composer |
| 0 | My Files | `Afterword_Intake` folder listed from Ch0 | Folder shown only when it has visible contents (Ch6) |
| 1 | Owen draft body | "Your sister has something to tell you" + "Attach → T: / callie_testimony.wav" | Neutral body (asks him to listen to the attachment first); generic picker; Send is "paused" until mounted |
| 2 | episode (ep03 text in `audio.ts`) | "Tess asked me … if Callie survived" | "A listener asked me …" |
| 3 | `note_24` "Ep 9 — promise" | "Ask Owen to listen first" + "I told her she could stop" → Callie-alive testimony for Owen at Ch3; also dated before the Nov 9 confession | Chapter 5, dated 2025-11-10 |
| 3 | `note_16` | Webcam/process note dated Aug 2025 (before spyware install) | Dated 2026-01-31 (continuity) |
| 4 | Ch4 greeting | "good catch on the producer … flag every audio file" at chapter START (refers to D4.2) | Greeting is now only the hidden-folders line; post-D4.2 line fires on solve (`marcusOnSolve`) |
| 6 | Ch6 greeting | "stay inside the Catalog" before lockdown trigger | Spec transition line "you've been quiet for a while…" |

### Reviewed and left as is (fair play / in spec)
- Tess's scar in E_TESS_PHOTO (Ch1) and mail_8_2 (Ch0) — spec plant.
- E_TESS_OBJECTS "go back to Maine" — Wren visited Maine summer 2025.
- Ep 7 (Ch4) "Tess asked whether a person who survived…" — Ch4 is the Tess=Callie chapter.
- E_DOODLE_SCRIPT "leave room for her to have survived" — Ch4 evidence.
- Marcus "Danny and I go way back" (Ch0) — spec fair-play hint.
- Console Network endpoint visible from Ch0 — spec.
- Endings gallery hint lines — spec.
- Chat header/title "Dunleavy"/"D." from Ch7 — post D6.3.
- Calendar shared-layer shortcut button to the rideshare receipt (Ch5) — signposting, not a leak; Session 2 (AW-006) should remove it.

### Not in scope this session (Session 2)
- Chat "Review pinnable messages" view (AW-005), inline pin buttons (AW-006),
  deduction answer options shown at chapter start.

### Tests
`tests/leaks.test.ts` — per chapter start (max-knowledge and first-minute
states): People cards/lines exact allowlists, Incident Report options,
Corkboard cards, attach picker empty until mounted (+ positive control),
Driftwood tips page, every Postbox draft. Names come from `canon.names`,
filenames from `mountedDriveFiles(true)`. Mutation-checked: re-gating
`web_team` to Ch0 and injecting a drive filename into the composer both fail.
