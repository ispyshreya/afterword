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

## Session 2 — stop pointing at the clues (roadmap 1.4, 1.5, 2.8, S-7), 2026-11-06

### Pinning model
- `src/content/pins.ts`: anything pins. Authored content resolves via
  `contentById`; anything else (chat bubbles, process rows, Hearth log rows,
  Pulse day sheets, Corkboard planning cards, synthetic items) is stored as a
  `pinCards` snapshot in the save. Cap 60 (`MAX_PINS`). Deductions still only
  accept their exact evidence ids, so non-evidence pins are simply never right.
- Chat-line evidence (`E_MARCUS_WESTCOAST`, `E_MARCUS_SLIP`) can be pinned only
  if a chatLog entry carries that `evidenceId`. Bubble ids are `chat:N`; pinning
  a bubble that carries an evidence id stores the evidence id.
- `E_MARCUS_AVATAR`: right-click (or click/drag) the avatar → shared context
  menu. No dedicated pin action.

### Chat delivery (`chatDeliveries` in pins.ts)
- WESTCOAST: reply to the one-time "How long have you been at Afterword?"
  question. The question stays available every chapter until asked (was only
  Ch0–4, which made D6.2 unreachable for a player who never asked). Ch7 hides it.
- SLIP: from Ch2, opening `episode2` (Waveline) or `script2` (My Files PDF)
  schedules it 35 s of play later (stored in `pendingChats`, survives saves);
  playing episode 2 past 75 s sends it at once. Was: only when the 300 s
  episode played to the very end. Spec: "send it while an episode transcript
  is playing" — 75 s is mid-transcript.
- `marcusSlipSent` flag is no longer used.

### Evidence rendered like everything else
- Reader: no pin button; illustration rule is content-driven (image files,
  the printed newspaper photo, the profile picture, the doodled script);
  Snapshots items no longer repeat their photo in the reader (E_TESS_PHOTO and
  E_DOODLE_2009 used to be the only photos shown twice).
- Evidence files now get `kind` from their extension like ordinary files
  (My Files "Type" column showed "text" for evidence images/recordings; evidence
  audio lacked the "Open in Waveline" button).
- Relay: every message is one `RelayMessage` bubble (evidence used to render
  as a full document with a heading). "Sent via" shows for every message once
  Metadata Inspector is available (was only messages with meta).
- Calendar: removed the "Feb 7 · Tess's rideshare receipt →" shortcut and the
  evidence-only `shared-event` highlight. The shared layer now holds 14
  ordinary Tess events (studio, dentist, edits, mastering…) plus the receipt
  from Ch5; all shared events share the butter colour. "Ep 9 — The Lantern"
  (Feb 10) is a normal Wren event now, not a special label.
- Processes: removed `.suspicious-process` styling; four ordinary processes
  and three ordinary network connections, all openable.
- Pulse: every day opens a sleep sheet (synthetic for ordinary days; Dec 14
  uses the evidence sheet from Ch2, Feb 7 the HR sheet from Ch3).
- Hearth Home: one chronological, data-driven log (`hearthLog` in
  smarthome.ts) where ordinary and evidence entries are identical buttons.
  Ordinary entries: daily keypad in/out Jan 24–Feb 5, Feb 6 23:02 Wren lock,
  01:41 and 02:31 manual locks, Feb 8 landlord; lights routine Feb 3–5 only
  (deliberately nothing new on the night of Feb 6–7). Doorbell frames are one
  clickable gallery; saved-frame count is dynamic.
- Corkboard: every card opens a reader (planning cards as `cork_*` items).
- Tally: "Pin Day 749" removed; the days.xlsx reader stays (it is the file and
  carries the Lockbox hint line).

### Notebook
- Pages appear only when one of the page's card answers is pinned
  (`pageRevealed`); before that the Questions tab shows `Deduction.question`
  (neutral, in deductions.ts). Card slots are drop targets (mouse) or
  Enter → list of all pinned cards (keyboard); never filtered to the
  chapter's pool. Word dropdowns unchanged.
- 3 wrong solves on a page → 20 s pause (`cooldowns`, play seconds), Professor
  hint button pulses.
- Hint tier 3 strings still state answers (unchanged, spec "exact step").

### Tests
- `tests/pinning.test.ts`, `tests/evidence-markup.test.ts`; leaks test now
  also renders the Questions tab at each chapter's first-minute state.
- Mutation-checked: re-adding a Tally pin button, an evidence-only class in
  the reader, an evidence-only Relay element, always-revealed pages, and
  removing the chat-line rule all fail the suite.

## Session 3 — safety nets (roadmap 1.9, 1.6, 1.7, 1.8), 2026-11-06

### Reachability (`tests/reachability.test.ts`, `src/content/visibility.ts`)
- Progression model: per chapter, tools = `toolsForChapter(c, solved)`;
  flags = fixpoint of `flagSources` (vaultUnlocked ch>=1, recovered needs
  Recovery, threadTagged ch>=2, showHidden ch>=4 + Show Hidden tool,
  sessionDecrypted needs Decryptor i.e. D5.1, listenerAppeared ch7). Flags
  earned before lockdown persist into the lockdown run.
- A card counts if visible in its own `app` at any chapter <= its deduction.
  Chat-line cards (WESTCOAST, SLIP) count if their delivery can fire:
  reply question open (ch<7) or a trigger file visible.
- Lockdown rerun covers D6.x. The Processes cards (D5.3) are the negative
  control: reachable at ch6 normally, unreachable under lockdown.
- Final chapter inputs checked by id: outro, photo_jetty, episode1-7,
  E_DAY749, listener (spec section 9 fragment list).
- Observation (not changed): Tally renders E_DAY749 regardless of chapter,
  so days.xlsx (ch1 item, Lockbox hint line) is readable from Ch0. Not a
  story leak, but it lets a Ch0 player open Lockbox early. Candidate for
  Session 4 when chapter gating moves into rule tables.

### chapterStartState (`src/engine/state/startAtChapter.ts`)
- Order per earlier chapter: greeting; threadTagged line (ch2); WESTCOAST
  question+answer (ch0); SLIP (ch2, its fromChapter); nudge (ch0-4); then
  each deduction's cards pinned (pin reactions: DELETED_147, AFTERGLOW_PROC,
  BANGOR lockdown line) and solved (D4.2 Marcus line, D3.3 notebook line).
- Ch7 start therefore has lockdownAt set (Bangor pin in ch6) and all
  lockdown tools locked; Ch6 start does not. listenerAppeared is left to the
  19 s chapter timer, as in play. Priya notes and own-afterglow kill are not
  seeded (secret-ending collectibles stay the player's choice).
- Select runs: slots `select` / `select5`; E0 "Return to Chapter 5" loads
  the checkpoint of the run it came from.

## Session 4 — story rule engine (roadmap 2.4, AW-022, AW-023), 2026-11-06

### Where things live now
- `src/content/rules.ts` — event/condition/action types, `matches`, `meets`,
  `chapterRules(n, …)` (default scope = that chapter; `{min,max}` ranges).
- `src/content/chapters/ch0..ch7.ts` — rule tables + surface tasks
  (`doneWhen` predicates where cheap) + Notebook intro pages (ch0, ch7).
  `chapters/index.ts`: names, corruption, tools + `toolRequirements`,
  lockdown order, `CHECKPOINT_CHAPTER`, `flagsEarnedIn`, `musicFor`, `gates`
  (named UI conditions so components never compare chapters/flags).
- `src/content/chat/ch0..ch7.ts` — beats (lines, 2–3 replies setting flags,
  `closes`, standing `offer` beats), `persona(chapter)`, `endingChat`.
- `src/content/media.ts` — every per-item presentation special case that
  used to sit in components (portrait seeds, doorbell figure, page URLs,
  draft send action, audio profiles incl. tape laugh cue / outro
  spectrogram, video profiles, day-count comment id).
- `src/content/setpieces.ts` — D4.2 `sameScar`, D6.3 `twoNames`, `flicker`,
  `newFile` (listener chime + 10 s duck).
- Engine: `engine/systems/rules.ts` (runner, logs each fired rule as a
  `rule` bus event → debug trigger log), `chatPacer.ts` (typing indicator,
  35 ms/char 600–3500, pace steps, `holdAfter` silence, ghost typing).

### Beat map (rule → beat)
- ch0: newGame emits chapterStarted 0 → `ch0.notebook`; small talk
  (westcoast evidence, 0388 → "Priya! great kid", advice) one-time each;
  5th Keep-for-Family → `ch0.photosDone`; queue done → chapter 1.
- ch1: greeting; flagSet vaultUnlocked → `ch1.recovery` + objective
  "Restore family photos"; Recovery toolUsed → recovered (+ scratch note
  read when value = priya_scratch); pin DELETED_147 → `ch1.deletions`.
- ch2: greeting + indexing toast; first Relay tag → threadTagged +
  `ch2.metadata`; open DEVAN_THREAT/WREN_0304 (ch2–4) → `ch2.devan`;
  Devan tagged Sensitive → flaggedDevan; SLIP via deliveries (unchanged).
- ch3: greeting; Processes opened → diagnosticsRun; first open
  AFTERGLOW_PROC → LED; open HEARTH_UNLOCK_112 → door sfx, first time LED +
  saw_unlock + `ch3.unlockReact`; pin AFTERGLOW_PROC → `ch3.firstCrack`
  (install-date reply: 9 s typing, 2.5 s stop, typing, "clock drift,
  probably.", 120 s silence); days_comment opened → cell note; D3.3 note.
- ch4: greeting; D4.2 → sameScar + `ch4.flagAudio` ("Sure." sets
  toldMarcusTruth; "I'll keep reviewing…" sets keptRecordingsToSelf and the
  "suit yourself :)" reply waits 3 s).
- ch5: greeting + checkpoint; report tess/callie in ch5 → E0; marcus/kessler
  → bounce toast; others → "got it, forwarded :)" + Notebook line; D5.1 →
  Decryptor; D5.3 → LED ×2.
- ch6: `ch6.quiet` ("you've been quiet…") on start; open PRIYA_NOTES →
  intake note; lockdown (either trigger, once): 4 separate lines, `{file}` =
  0388_notes.txt or the Bangor URL, `{clock}` = in-game clock (AW-031/032),
  toast, LED held 3 s; D6.3 → twoNames + 6 s ghost typing (nothing sent).
- ch7: greeting + LED; 20 s → listener; wipe at 180 s mounted or when the
  hi video reaches its end (Reel reports playback); wipe line; press tip
  with attachment → pressTestimony; This Device opened → flag.
- Ending C/D finale: a small chat window with Marcus D. typing for 4 s,
  then it closes. Ending D last bubble text from `endingChat.lastWord`.

### Behaviour changes worth knowing
- Hearth Home scrubber opens whatever visible log entry it crosses on the
  night (ordinary or evidence), so a fast drag can't skip 1:12; before Ch 3
  nothing story-related fires from it any more (it used to set saw_unlock
  and blink the LED at any chapter).
- Nudge is now idle-based (6 min since last pin/solve/chapter start),
  Ch 0–4, with a per-chapter line.
- Chapter Select replays the run through the same rule tables with a quiet
  host (no sfx/toasts/saves); start-at-chapter test compares it with a real
  store playthrough (clock times normalised).

## Session 5 — fidelity and app depth (Appendix C, S-8, 2.5–2.7), 2026-11-06

### Appendix C / S-8, item by item
- toldMarcusTruth and the Ch3 9 s typing beat were already done in Session 4
  (ch4.flagAudio "Sure." sets it; ch3.firstCrack pace) — verified, unchanged.
- Lockdown: `lockdownRoutine(file)` in chapters/ch6.ts is the only routine;
  both triggers (open 0388_notes.txt, pin Bangor 2010) use it. Speech is the
  four spec lines with `{clock}` = in-game clock at trigger time; Bangor
  trigger names its URL via `pageUrlFor`. New engine event `toolLocked`
  (store tick, `toolsLockingAt`) → rule `ch6.tileLocked` = sfx + the
  "Permissions updated by Trust & Safety" toast per tile; tiles get a
  sliding padlock (`.padlocked`).
- Endings: order lives in `content/endingSteps.ts`. A: Marcus line → $500
  toast → news (+Devan card) → LED blackout shot (light on exactly 1 s) →
  red-lantern credits. B: wipe runs to 100% → 6 news over 30 s with the
  disputed-audio card 4th (was appended last) → final card → flickering
  credits. C: wipe freezes 97% + glitch → Marcus D. chat typing then closes
  → windows close one by one (App `closeWindowsInSequence`, 450 ms stagger,
  was all at once on ending start) → 20 s dawn → news 4 s apart → Episode 9
  as a Reel scene (dim mic room, CALLIE label, Callie blips, progress bar)
  → yellow credits. D: all of C, then last chat bubble fading, Priya's
  inbox mail, dawn hold 8 s then AFTERWORD title. E0: Marcus line → news →
  silent black card → short credits → "didn't sit right" + Return.
- Climax gate: `gates.finalActions` now requires `{ wiping: true }`
  (new condition reading `wipeSeconds`). Owen send / press tip / hand-over
  before the wipe starts show the "paused" toast. Wipe still starts on
  hi.mp4 end or 180 s after mount.
- Portraits: new generator `engine/procedural/portrait.ts` (fillRect only),
  identities in `content/portraits.ts`. Tess (dyed near-black bob, earrings,
  flat mouth) and the age-progression print (`CallieAged`: natural brown
  long hair, muted grey "forensic print" card) share the `heart` face rows
  and the 5-pixel #E8A0A8 crescent through the viewer-left brow; never
  pixel-identical. Callie 2009 (People card from ch3) is a round younger face
  with bangs covering both brows, so no scar shows there (avoids an early
  giveaway). Marcus / Dunleavy share `square`; Dunleavy younger, dark hair
  and dark moustache, navy uniform; Marcus receding grey, grey moustache,
  mint polo with logo pixel; MarcusAfter loses highlights and smile.
  E_AGEPROG reader + sameScar reveal use `CallieAged`. Previously every
  Tess/Callie seed (incl. the Callie People card) drew the same face — that
  was itself a leak of D4.2 from ch3. PNGs:
  audit/screenshots/SPOILERS/portraits/ (scripts/render-portraits.ts).
- Day count: canon fixes Day 749 = Feb 6 2026 and sobriety 2024-01-19, so
  the sobriety date is Day 0. E_DAY749 now says "Day 0 was January 19,
  2024"; Tally already counted from 0.
- E_DEVAN_JUNK: "Sam was there" → "The whole kitchen saw me."
- AW-028: the ordinary memo_2025-12-30 duplicate is removed; its fuller
  dialogue merged into E_NO_PILLS (spec line first). 9 ordinary + 1 = 10.
- S-8 lockEvents: routine keypad days Jan 24–Feb 5 only; test asserts no
  Wren keypad entry after 23:02 Feb 6.

### Hearth Home
- Front Door log = `lockEvents` in order, evidence entries resolved to
  their evidence items, shown from Ch 0 (spec: "it was always in the log").
  This makes the 1:12 and 2:14 rows readable before Ch 3/4; their beats
  remain chapter-scoped rules. Log is oldest-first.
- Scrubber spans Feb 6 00:00–Feb 8 23:59; `crossedEntries` reports every
  entry passed (fast drags), each via openEvidence, so ch3 door sfx/LED/chat
  fire on crossing 1:12. Device cards show door/lights/doorbell/thermostat
  state at the slider from the log.

### Objectives (2.5)
- Every ObjectiveDef has `counter: { of: Counter, target }`; counters:
  opened / seen (opened or tagged) / closed / flags / tagged / keptPhotos.
  New flags: reportFiled (any report Ch5+), handedOver (finishAttempt
  handover). Ch3 smart-home task counts `hearth:<device>` opens (device
  tabs). Ch6 "Stay inside the Catalog: review every folder" = catalog_*.

### Route script
- Epilogue loop: clicks on "Continue →" now time out after 1.5 s and the
  loop re-checks; previously a click could target a button that unmounted
  as the sequence auto-advanced into a button-less step (dawn/title card)
  and then wait the 30 s default — the likely Session 4 D-route timeout.

## Session 8 (correspondence rewrite, AW-016/AW-017)
- Relay data lives in `src/content/relayThreads.ts` (bursts), mail in
  `src/content/mailThreads.ts`; builders in messages.ts / emails.ts.
- Ordinary Devan texts end Dec 8, before the forged 3:04 AM Dec 14 reply, so
  nothing ordinary contradicts the forged-stalker timeline. The old template
  thread ran cordial Devan texts to Dec 26.
- No ordinary Wren activity (texts, mail, browsing) between ~1 AM and 5 AM,
  so the 3:04/3:11 AM and 2:40 AM laptop events stay anomalous.
- Existing foreshadowing lines kept near their original dates: Lena "a friend
  told me something hard" (Sep 15), Tess "stop recording" (Dec 9), Tess
  lantern-drawing scan (Nov 22), crew backups/originals offline (Dec 9).
- Story-adjacent mail kept verbatim in meaning: unwanted parcel (Dec 30),
  Episode 9 logistics (now all Feb 4, last reply 3:58 PM, before the 4:15 PM
  scheduling), Cloudnest remote-deletion line, press-photo scar line,
  archive lantern-notebook line.
- Browser history: only research pages with an obvious reason (town site,
  2009/2010 articles, forum, union archive, MedDrop after the parcel) are
  visited; Afterword, Hearth support and the tips page are never in history.
  Uncached history addresses avoid every gated name (tested).
- Trip dates used across apps: Tucson Jul 10–14, Maine Aug 15–19 (archive
  Tue Aug 19, flight home that night), Devan breakup Sep 7 (bench).

### Session 8 continuation (ordinary correspondence made clue-free)
Manager review: several ordinary lines echoed clues or added story facts.
The rule now is that a clue only ever lives in its evidence file. Evidence
items are untouched. The earlier note above that some story-adjacent lines
were "kept" is superseded by the list below.

Mail (`mailThreads.ts`):
- Press photographs (Tess, Jul 23-24): removed the scar/eyebrow lines AND the
  "Fish Crimes" studio-photo reference, which pointed straight at E_TESS_PHOTO
  (IMG_1980 caption). Now a farmers-market cabbage photo joke.
- The house key (Sam, Aug 20): removed "Tess has the door code" (keypad
  holder is a door-log fact, E_TESS_CODE_214). Now the cardigan catalog.
- Cloudnest (Nov 19-20): removed remote-deletion activity line and "original
  recordings on separate storage" (1:47 deletion, offline USB confession).
  Subject is now "Storage almost full": duplicate sunset photos and a shared
  album for Mom.
- Low Tide Hosting renewal (Jun 18): removed "preserve original recordings
  offline" / "Originals stay offline". Now a free statistics package.
- Port Ellery Historical Society (Aug 5-20): removed school notebooks, the
  lantern-drawing notebook (E_DOODLE_2009 is "from the school archive") and
  the volunteer who "remembers the family". Now newspaper volumes, town
  photographs and payroll ledgers; the volunteer just knows the shelves.
- A correction (listener, Sep 10-12): jetty vs inner pier dispute replaced by
  a misspelled hardware store name (Dunne's on Front Street); also removed
  "whether he saw the girl". Boot-shop follow-up kept.
- Season 2 trailer captions (Jules, Aug 26): removed "Wharf Row" as the
  unclear place name (WharfRow2009 is the session-notes key) and the bicycle
  bell (the bike at the jetty). Now "lobster roll" in an accent, gulls and a
  foghorn.
- Guest consent form (Nora Bell): "cannery shifts" -> ferry schedule (the
  cannery is the Kessler link).
- Lunch after the recording (Tess, Nov 3): "Recorder's away" -> "Headphones
  are off" (recorder near the Nov 9 confession).
- An unwanted parcel (Lena, Dec 30): the whole pharmacy/parcel/"I didn't order
  it"/"I don't keep medicine here" thread duplicated E_NO_PILLS and the
  MedDrop order outside evidence. Now "New Year's Eve": cards in the community
  room, consistent with the Dec 31/Jan 1 texts and NYE fireworks search.
- Episode 9 logistics (Tess, Feb 4): removed "we can still stop if you want
  to stop", "recording light", "no recorder" and "one more thing I need to
  send" (foreshadowed the confession tape and the 4:15 PM Owen scheduling).
  Now artwork/feed logistics; last line is a show-notes typo. Times kept.
- Fan art (Jan 13): "tide pool" logo -> "little harbor" (TIDEPOOL), and the
  crabs are named after soups, not episode titles (LANTERN acrostic).
- Small wording: "junk mail" -> "takeout menus"; "deleting" -> "cutting";
  "invited remotely" -> "invited by phone".
- Timestamps: listener mail 2025-12-19 01:47 -> 00:26 and phishing junk
  2025-07-19 02:14 -> 02:06, so no ordinary item sits on a canon night time.

Relay (`relayThreads.ts`):
- Tess Aug 12 "archive sent a photograph of the jetty / original location
  data" (IMG_0917 GPS fragment) -> photocopy invoice filed with date first.
- Tess Nov 22 "another lantern drawing in the scan ... she had homework"
  -> upside-down newspaper scan with a pie recipe on the back.
- Tess Dec 9 "stop recording whenever you want / recorder in the bag"
  (confession foreshadow) -> take tomorrow off, edit waits until Thursday.
- Tess Oct 19 "a day without talking about this season" -> "about work".
- Tess Feb 3 and crew Feb 3: "levels checked" / "mastering pass done"
  -> trailer; a finished master on Feb 3 also clashed with the Feb 4 "we have
  not agreed on the final cut".
- Lena Sep 15 "a friend told me something hard ... she needs time"
  (confession foreshadow) -> Marjorie's dog at the vet.
- Mom Aug 16 "Lock the door" -> "Eat something warm. Then sleep."
- Crew Jun 5 "a rule created to contain a specific threat" (mail-rule echo)
  -> "a rule invented to contain one specific person".
- Crew Sep 15 "two different locations / full-resolution original in the
  research album" (photo location data) -> two different years on a print.
- Crew Dec 9 "original recorder files remain offline" -> invoices filed.

Notes (`library.ts`, Session 8 notes only):
- Panel notes "Keep the originals" -> "Date everything".
- Mailbag "Does Tess exist?" (identity joke) -> the 14:02 dog.
- Thanksgiving "the bit of kitchen the camera can see" -> "that shows up on
  the call" (webcam vocabulary).
- Books: Tess's "about you, sort of" for A Field Guide to Getting Lost
  -> "good on a bus".

Browser history (`browser.ts`):
- Aug 9 "phone photos without losing location" -> "free up space".
- Aug 16 mainetides.info/wharf-row (uncached, crime-scene tides) -> lighthouse
  search. Aug 26 "wharf row pronunciation" -> lobster roll search.
- Jan 13 "tide pool crabs drawing" -> printing a drawing for the fridge.
- Kept research visits that open existing cached pages; dates checked: town
  page Aug 3, 2009 article Aug 6, 2010 arrest Sep 10, forum Oct 28 (= page
  date), union archive Dec 1 (= page date, before Ep 8 Dec 16), MedDrop Dec 30
  (after the Dec 27 order and Dec 29 delivery, so it never implies Wren used
  the service first).

Regression: `tests/repetition.test.ts` "ordinary content avoids reserved clue
vocabulary" checks every non-evidence Relay/Postbox/Notes/Driftwood body, all
mailThreads subjects/correspondents/bodies, all Relay lines and every uncached
history address against a reserved-term regex (scar, eyebrow, lantern, doodle,
door code, keypad, remote, delete, offline, USB, sleeping pill, zolpidem,
MedDrop, telehealth, pharmacy, webcam, camera, junk, mail rule, forged,
spyware, afterglow, lossless, confess, real name, identity, tide pool,
location data, GPS, the gated surnames, jetty, pier, Wharf). Exempt by ID:
pre-Session-8 authored research notes note_12/13/15/16/18/21/24 and cached
research pages web_lowtide/town/2009/voss/team/hearth/meddrop/forum/union.

## Session 13b (AW-014 restored-file contents, AW-029 research path)
- AW-029: the missing section 11 research node was Voss_jail_log.pdf. It is
  E_JAIL_REDACTED (Corkboard, chapter 4). filesystem.ts maps it into
  S2\research and visibleFiles lists it from appItems("Corkboard"), so it
  appears exactly when the corkboard card does and pins the same evidence.
  The evidence item itself is unchanged (protected digest).
- AW-014: content/seasonTwo.ts authors the 296 non-episode batch files. They
  are chapter 0, app "My Files", visible only once restored, and pass the
  shared reserved-vocabulary regex plus a name check (no Marcus/Hale/
  Afterword/Tomas/Daniel/Nand). Deliberate avoidances: no Callie/Tess link,
  Tess is never placed in Port Ellery, no Nova Scotia/Halifax/border/north
  route detail, no Zoom recorder, no flashlights (Reyes motif), no tide times
  for Oct 17 2009 (tide table is the wrong-station print), no stringer with a
  2009 recorder (would read as the lantern_keeper), ep05-08 drafts/notes stay
  production-only (no jail, union, runaway content), ep09 title withheld.
- Interviews dated before Aug 15 2025 are marked "by phone" to fit the Relay
  travel texts (Wren flew out Aug 15). Field tape Aug 12-14 filenames predate
  the trip; logs describe sound only.
- Episodes/scripts keep their chapter gating via the existing indexing card;
  that card is now the only non-reader state in FileViewer.
- Restored entries leave the bin. The Details-view batch header stays
  (showing "312 items · N restored") so E_DELETED_147 is still pinnable after
  Restore All; route scripts pin it after restoring.

## Session 13c (AW-053)
- System Log: the five original lines (spyware install, remote unlock,
  intake delete, Drafts-excluded cancel, previous-executor reassignment) now
  live in content/processes.ts systemLog, timestamps from canon where canon
  has them. They show only with the Process & Log Viewer (Ch 3, closes in
  lockdown). Filler lines are routine housekeeping dated Oct 2025 - Feb 6
  2026 08:03, deliberately nothing inside the Feb 6 22:00 - Feb 7 04:00
  night window except the canon lines, and nothing after Feb 7 except the
  original reassignment line. The Feb 6 08:02 boot / 08:03 update lines match
  the process start times and updater network row.
- Log filter is not reported to the search trigger bus (no story rule can
  fire from typing in it).

## Session 13d (AW-052, AW-055)
- Keynote clip (E_KEYNOTE_WATCH, Driftwood, Ch 6) now plays in Reel from a
  player card on the cached page. Frames per caption line: stage (title
  card), Kessler portrait (KESSLER line), "handover" close-up (stage
  direction line), Marcus portrait (MARCUS line). The handover painter uses
  the same steel #c8ccd1 band/border and mint #bde8d4 dial as the doorbell
  frame's .watch-dial, so D6.2's comparison works on the pictures, not only
  the text. Title card line is silent; KESSLER/MARCUS lines use their own
  recipes (Marcus "in recordings" square voice).
- Clue neutrality: three ordinary cached pages also carry clips with the
  identical card (moonrabbitpdx.com/events, almostdinner.blog/lemon-chickpeas,
  roomtone.audio/guide), all chapter 0, transcripts are new but ordinary
  (HOST/NARRATOR, guest voice). The karaoke clip reuses the "stage" scene so
  the keynote's first frame is not unique. Test asserts one shared card shape.
- E_TESS_VOICEMAIL is now a playable voice message in Relay (48 s, rain bed,
  Tess voice from the thread sender; leading "[Rain. Car engine idling.
  Breathing.]" and "[long pause]"/"[click]" are silent). The evidence object
  itself is unchanged (protected digest): its audio length lives in
  media.ts voiceMessageSeconds. The 33 ordinary "[Voice memo · m:ss]" Relay
  messages became the same kind of voice bubble, so the voicemail is one of
  many audio bubbles (identical markup, markup test compares voice-to-voice).
- hi.mp4 plays through the same profile path (Wren default voice, 160 s,
  still reports playback "hi" for the wipe trigger; drive gate via
  playableVideo/myFilesItems requires mount). Captions now proportional
  across sentences instead of 8 s per sentence (old timing never reached
  the last sentences in 160 s).
- AW-055: testimony WREN lines now Wren's voice (CALLIE lines keep the
  shared Tess/Callie recipe, as specified); union_tape defaults to the
  Reyes tape recipe; episode 8's inline "[Tape noise.] REYES:" switches to
  Reyes mid-line; episode 6 TESS lines use Tess; FOUNDER (onboarding) maps
  to Kessler. Interviewees/hosts/narrators without a recipe share a new
  neutral "Guest" triangle voice pitched by name hash (never a character's
  recipe, so no voice match implies an identity).

## Session 13e — wipe deletion across app views (AW-025), 2026-11-08

- One rule for every app: `survivesWipe(item, wipeSeconds)` (content/index.ts),
  hash of the item id → batch 0-14, one batch per 20 s. Exempt: folder "T:"
  (callie_testimony.wav, hi.mp4, dossier.pdf), folder "Drafts" (the Owen
  draft, so endings C/D stay reachable to 0:01), `web_tips` (the press tip
  form for ending B), and `listener` / `tidepool_volume` /
  `tidepool_shortcut` (moved from filesystem.ts WIPE_EXEMPT into the shared
  `wipeExemptIds`). Postbox's desktop icon stays (existing rule).
- Per-app policy table: `WIPE_POLICY` in content/visibility.ts. Kept (not
  device data): Notebook pinned cards (pinned evidence stays readable, incl.
  pins of wiped files), Chat (Marcus's console channel, so the wipe line and
  the ending C/D typing window still work), Processes/System Log (live
  table; This Device / afterglow kill for ending D is a console surface and
  is untouched).
- Waveline now lists `appItems("Waveline")` + the mounted testimony; at 60 s
  left the open list shows 2 rows (1 library item + testimony), matching the
  Session 12 model. A window opened on a wiped recording shows "no longer
  here" and stops playback instead of jumping to another file.
- Pulse: the final night (Feb 7, E_HR_ZERO_130) and the Dec 14 sheet go with
  their batches like every other day; replay stops if its day is wiped.
- MedDrop: order card hides when E_MEDDROP_ORDER's batch goes. Tally: the
  E_DAY749 sheet (with the Priya cell comment) goes with its batch, so Priya
  note #3 can't be read late in the wipe; endings only need the three notes
  read before (D condition unchanged).
- Corkboard: cards leave by `corkItem(id)` id (jaillog card by
  E_JAIL_REDACTED), the jetty photo by "cork_photo".
- Driftwood history: visits to cached pages follow their page; uncached
  visits hash their own `visit_N` id. Recycle Bin batch entries hash
  DELETED_N ids; priya_scratch goes with its own batch.
- Runtime check (test:environment → scripts/verify-wipe-views.ts): ch7 save
  at 100 s, Waveline and Snapshots opened before the 80 s and 60 s edges;
  recordings 6 → 2 observed live.

## Session 14a — card matching, bin batch record, mail headers (A1, A2, A6), 2026-11-09

### Accepted cards per blank (source of truth: `accepts` in src/content/deductions.ts)
Every blank accepts its `answer`; the alternatives below are the only extra
cards. Everything else is exact. Audited by tests/card-accepts.test.ts.

| Blank | Answer | Also accepted | Why it is the same fact |
|---|---|---|---|
| D1.1 {0} sober days | E_DAY749 (days.xlsx) | `tally:day:749` (the sheet's last row, pinned from the Tally grid); `memo_8` ("memo_2026-02-06.m4a — Day 749") | Same day count (749) from the sheet row and the voice memo recorded that day |
| D1.2 {0} deletion time | E_DELETED_147 (batch summary row) | every file of the 1:47 AM batch (`deletionBatchCardIds` in recycle.ts): bin rows as `file:<original path>`, restored files as their content id (`rb_*`, `episode1-8`, `script1-8`) and `rb_*` ids | All 312 share the one deletion time; bin and restored-file cards and Properties show it |
| D3.1 {0} the spyware | E_AFTERGLOW_PROC | E_AFTERGLOW_NET | Same process (afterglow_svc), Network tab instead of Processes |
| D3.1 {1} installed from | E_LANTERN_EMAIL | `lossless` (LosslessPlayer_setup.exe) | The installer the email delivered; its install log names afterglow_svc |
| D1.2 {0} deletion time (R3) | E_DELETED_147 | also `priya_scratch` (0388_scratch.txt in the bin: "1:47 deletions weren't sync") | States the same 1:47 deletion time |
| D1.2 {2} time of death (R3) | E_POLICE_REPORT | E_PRIYA_NOTES (0388_notes.txt: "TOD is 1:00–1:40") | Same 1:00–1:40 window. Not also accepted for {0}, although it states 1:47 too: one card may not fill two blanks of a page (a test forbids it), and the scratch note already covers {0} |
| D2.2 {1} deep sleep (R3) | E_SLEEP_DEC14 | `pulse_2025-12-14` (the Dec 14 day sheet Pulse shows before Ch2) | Same "Deep sleep: 2:40–3:50 AM" line |
| D5.2 {3} founder (R3) | E_ABOUT_AFTERWORD (Console Settings → Help → About) | `web_team` (afterword.com/team, "Daniel Kessler — Founder and CEO") | Same founder fact |
| D6.1 {1} Marcus's face (R3) | E_MARCUS_AVATAR | E_KEYNOTE_WATCH (anniversary page; its Reel video has a Marcus portrait frame and the page names him) | Same face today. It stays D6.2 {1}'s answer too; R7 keeps it active until D6.2 is solved |
| all other card blanks | (answer only) | none | |

R3 audit (Round 15, 15-0): every blank's fact was searched across all
content, Pulse day sheets, Hearth Home's lock log, the System Log and chat
deliveries. Not added, with reasons:
- dossier.pdf, testimony, hi.mp4 (T: drive, Ch7): they restate several facts
  but only exist after every page is solved.
- System Log lines (1:12 remote unlock, 1:47 batch delete, afterglow_svc
  install) are one `<pre>` block, not pinnable cards.
- `lossless` for D3.1 {0}: it is already D3.1 {1}'s alternative (one card,
  one blank per page).
- episode1/script1 mention "a lantern in the margin" of the 2009 notebook but
  not the crooked handle and three rays; not the matching detail.
- afterword.com/team has no headshot picture (the dossier's "team headshot"
  line refers to the chat avatar in practice); D6.1 uses the avatar and the
  anniversary video frame.

Considered and rejected (would weaken the deduction):
- D5.1 {1} "Tess arrived at": E_TESS_CODE_214 (2:14 door code) is not
  accepted; the page exists to send the player to the shared-calendar
  rideshare (left her phone, arrival 2:12), and the door code is already
  D4.1's card.
- D3.3 {1}: the lantern email itself is not accepted for the IP blank; only
  the Received headers card carries the Port Ellery IP. Likewise the headers
  card is not accepted for D3.1's email blank (message and headers stay two
  distinct cards; a test forbids one blank accepting both).
- D3.3 {0}: E_MEDDROP_ORDER (order without metadata) does not show the
  placing device.
- D1.2 {0}: E_OWEN_DRAFT's "schedule cancelled 01:47" is a different event,
  not the file deletion.

The owner's checkpoint pinned three batch files from the bin (`file:` ids)
and memo_8; all now count. tests/fixtures/checkpoint-pins.json keeps those ids.

### A2 (Postbox message vs headers)
Could not reproduce the "headers card again" report on the current build in
six scripted orders (row menu, open body menu, drags). Most likely cause in
play: the headers row's title began with the sender ("lantern_keeper ·
Received headers") and the D3.1 hint said "search lantern_keeper", so the
headers row read as the email. Changes: the hint now names "the Received
headers of lantern_keeper's email"; the email's open body shows a separate
"Received headers" block (with the Metadata Inspector) that pins only the
headers card; Properties for the email lists the header rows and has both
"Pin to Notebook" (email) and "Pin <headers title>" buttons. The evidence
title was left unchanged because the protected-content baseline covers it.
The link lives in `detailCards` (src/content/pins.ts).

## Session 14b (A3 + G1-G4 strict progression)

### What the owner's save actually shows (A3 root cause)
- The read-only checkpoint (chapter5.json, 2026-11-08) DOES contain
  E_MARCUS_SLIP: chat index 10, chapter 2, at 2186 = 35 s after she last
  opened episode2 (2151). It arrived in the same second as the "metadata
  inspector" line (she was tagging a Relay thread), with the chat closed.
  So in her run SLIP was delivered, silently, next to another line.
- The line that is really missing from her save is E_MARCUS_WESTCOAST: her
  log has no "You" lines at all, so she never asked "How long have you been
  at Afterword?". D6.2 needs that card, and its hint tier 3 speaks of "the
  west-coast chat" as if it had been said. Nothing ever told her to ask.
  That is the Ch6 softlock.
- The manager's in-memory reproduction of SLIP not arriving could not be
  reproduced: from newGame/advance and from chapterStartState(2), opening
  episode2 and ticking 35 s delivers it. (A state without `started: true`
  never ticks, which would look like non-delivery.)

### The fix
- `MustDo` (content/rules.ts) per chapter, `mustDoFor` (chapters/index.ts):
  - Ch0: WESTCOAST must be said (asked from the chat). ch0.queueDone now
    needs it; ch0.held toasts once. Note: "I don't know the first thing
    about Marcus... maybe I should ask him something in the chat."
  - Ch2: SLIP must be said. Note: "I feel like I'm missing something from
    that podcast... maybe I should go back to Waveline."
- SLIP triggers (`episodeMaterial(2)` in pins.ts): episode2, script2, and
  the restored production copies ep02_mix_master.wav, ep02_script_v1/v2.docx,
  ep02_cold_open.txt (each schedules +35 s), plus episode2 playback >= 75 s.
- Store (engine/state/progression.ts): chapters with pages advance only
  when readyToAdvance (pages + must-do). Solving the last page with an item
  missing toasts and the Notebook shows `heldNotes`; tick advances as soon
  as the item is done. Lines already pending hide their note.
- G3 `repairMissingLines` on load and on autosave hydration: for each
  chapter < save.chapter, each must-do line not in the log is inserted:
  timed lines at (last open of a trigger file in that chapter + delay),
  before anything said at or after that second; asked lines (WESTCOAST) at
  the end of that chapter, preceded by the player's question, with the
  choice key and its flag recorded. chat:N pins at/after the insertion shift.
  The owner's checkpoint gets WESTCOAST (+question) after her last Ch0 line
  (index 3); SLIP keeps its neighbours. Ch5 and Ch6 then solve to Ch7.
- tests/fixtures/checkpoint-chat.json: her chat skeleton (chapter, at, who,
  evidence id only) and the episode open times, for CI.

## Session 14d (Notebook and guidance, owner decisions D1, D2, D5)

### D1: the west-coast line
- E_MARCUS_WESTCOAST body is now Marcus's aside after the five photos:
  "I'll sign them off for the archive in a bit. sorry if I'm slow today,
  inbox is still a disaster from my west coast trip in early feb lol.
  family thing. bear with me :)". It is the second line of the
  `ch0.photosDone` beat (after "5 for mom..."), delivered when the fifth
  photo is tagged Keep for Family (a required prologue task).
  Consistent with canon: present is 2026-03-23, Marcus says he is in Boston,
  the murder is Feb 7 in Portland OR (Pearl District).
- `ChatDelivery.inBeat` ("ch0.photosDone") replaces `reply`. The prologue no
  longer waits for the small-talk question. "How long have you been at
  Afterword?" still exists; its reply is plain text ("since the very
  beginning! Danny and I go way back...") and never repeats the trip.
- Must-do note (rarely seen now): "I feel like Marcus was in the middle of
  telling me something... maybe I should look at the chat again."
- `ch0.asideCatchUp`: a save inside Ch0 whose photos were already kept
  before this change hears the line 2 s after its next tick.
- Repair (progression.ts `exchangeEnd`): an inBeat line missing from a save
  past Ch0 goes right after the last Ch0 occurrence of "5 for mom...", same
  `at`, no question; without that line, at the end of Ch0. The owner's
  checkpoint has "5 for mom" as its last Ch0 line (index 2), so the line
  lands at index 3, as before, now without her question in front.
- D6.2's card blank now reads "a message".

### D2
- E_PORT_ELLERY_IP title: "Received headers · a tape from 2009".
- Baseline: evidence hash updated; `evidenceOutsideOwnerEdits` proves only
  WESTCOAST.body and PORT_ELLERY_IP.title changed.

### B2 card kinds, B3 facts
- Round 15 (R8) replaced these kinds: labels now name the source kind of
  every accepted card (content/sourceKinds.ts; mixed sets read "a source").
  D1.1 source/recording; D1.2 source/document; D2.1 message/web page; D2.2
  message/log entry; D2.3 email/settings page; D3.1 log entry/source; D3.2
  log entry/log entry; D3.3 log entry/email; D4.1 log entry/web page; D4.2
  photo/photo/photo/document; D5.1 log entry/calendar entry/voicemail; D5.2
  document/web page/source; D5.3 log entry/settings page; D6.1 web
  page/source; D6.2 photo/web page/message; D6.3 message.
- Kinds per blank before Round 15: D1.1 record/recording; D1.2 timestamp/document; D2.1
  message/web page; D2.2 message/record; D2.3 message/timestamp; D3.1
  program/message; D3.2 timestamp/timestamp; D3.3 record/record; D4.1
  timestamp/document; D4.2 photo/photo/photo/document; D5.1
  timestamp/timestamp/message; D5.2 document/web page/document; D5.3
  record/record; D6.1 document/person; D6.2 photo/web page/message; D6.3
  message.
- Facts live in deductions.ts `facts`, with times from canon (`at(event)`)
  except D5.1's 2:12 AM rideshare drop-off, which a test checks against the
  rideshare card. Each fact contains its word answers (tested).
- First hint tier now names the app(s); a test checks each names an app
  holding one of the page's accepted cards.

## Round 15 (helper 15-0)

### R2 deduction wording
Every card blank now reads "the <thing> in [card]" so each sentence says
what is compared with what (tests/notebook-pages.test.ts). Slot order,
answers and word options are unchanged; placeholders stay in order so tab
order and the "answer N" labels are unchanged. D4.2 now reads "The face in
{0} and the face in {1} share the same {2}. The doodle in {3} matches the
doodle in {4}. Tess Albright is {5}." D5.2 avoids naming Kessler before the
word blank ("The vice president in {2} is the same man as the founder in
{3}").

### R1 TIDEPOOL piece 3
- READ_ME_LISTENER line 3 (canon.texts.readme) now reads "the first letter
  of each of my season's first seven episodes, in order." (owner request).
  Key unchanged: REYES + 17 + LANTERN + 749. Preservation fixture: new
  `canon` hash plus `canonBeforeRound15`; a test undoes the one line and
  matches the old hash. Content-cut tests undo the two rewordings
  (tests/round15-rewording.ts) before comparing pre-cut hashes.
- lowtidepod.com (web_lowtide) already listed the season numbered; it now
  has an "Episodes, in order:" line above the list. Waveline already showed
  "ep0N.wav — Title" for every episode (rows contiguous, in order); no
  change needed.
- New Professor hints (ch7.ts `tidepoolHints`, saved as hintTiers.TIDEPOOL,
  counted in hintsUsed): tier 1 points at the Season 2 episode list on the
  Low Tide home page in Driftwood; tier 2 explains piece 3 and names where
  the other three pieces are; tier 3 gives each step (spectrogram of
  lowtide_outro.wav, last two GPS digits of IMG_0917, initials of episodes
  1-7, last day in days.xlsx) without printing the key. Shown in the Ch7
  Notebook intro until mounted, and under the TIDEPOOL password form.
- tests/volume-key-clue.test.ts proves the initials of canon episodes 1-7
  are the key's third piece in place (and episodes 2-8 are not).

### R4 visual clues
- Padlock: no overlay element exists in Snapshots (grid tiles and the large
  view are only the scene canvas plus caption; a new test checks the tiles).
  The "padlock" the owner saw was the pre-cb1a3aa doodle painter (a stroked
  rectangle plus an arc), which cb1a3aa replaced with paintNotebook /
  paintLantern; the existing photo-art test guards against it. No real
  photo state exists to badge, so nothing moved to a corner badge.
- IMG_0874 (E_DOODLE_2009) and ep06_script_TA_edits.pdf (E_DOODLE_SCRIPT)
  draw the same paintLantern pixels (crooked handle, three rays, flame); the
  script puts it in the right margin. Verified by render.
- Scar: SCAR_COLOR #e8a0a8 was nearly the skin's luminance (about 1.05:1)
  and hard to see; now #b4566a (dark rose, about 2.3:1 on the shared
  producer skin), same pixels, both portraits. Test: >= 2:1.
- Reader illustrations (callie_age_progression.png, Bangor photo, Marcus
  avatar in readers) were drawn at 240px (1.5x, blurry single pixels); now
  320px (2x integer, ART_STYLE).
- Doorbell 1:09 frame: the hooded figure was a blob with a 10px pale square
  that did not read as a watch. Now a rim-lit jacket, a raised forearm, a
  steel band, a mint dial and an L hand, the same parts and colours as the
  anniversary handover frame.
- Faces (Bangor 2010 officer vs Marcus avatar): same square face, eyes and
  mustache; fine. The article text says Wren circled the photo in red; the
  picture has no red ring (cosmetic, not fixed). afterword.com/team has no
  headshot although the dossier mentions one (Ch7 text only).
- Jetty photo IMG_0917: clear jetty and tower; GPS in Info. Fine.

### R9 voicemail line and supporting card (owner request)
- canon.texts.voicemail (E_TESS_VOICEMAIL, D5.1 card): "but if they print
  me, it's over, they'll know who I am and then he'll know where I am."
  became "but I can't have them look me up in the system. They'll know I'm
  Callie. And then he'll know where I am." Everything else in the voicemail
  is unchanged. Blip timing and captions are derived from the body (no
  separate caption data quoted the line). Baselines: canon hash updated;
  canonBeforeRound15, evidence and evidenceOutsideOwnerEdits stay as they
  were and the tests undo the rewording (tests/round15-rewording.ts) before
  comparing; content-cut tests do the same. BUILD_SPEC.md still quotes the
  old line (design doc, not changed) and an old leak dump under
  audit/screenshots/SPOILERS is left untouched.
- Supporting line: new Corkboard card `missing` ("still missing": Callie
  Brandt is still listed in the 2009 missing-persons records. Open case.
  Nobody ever closed it.), revealed from Ch5, the voicemail's chapter. By
  Ch5 D4.2 (Tess is Callie) is solved, so it reveals nothing early; it
  sits on a new fourth row under the other Ch5 cards (board 860px tall)
  because the free third-row slot is under the jetty photo. Consistent with
  BUILD_SPEC (Ending B/C news: "Revealed to Be Missing Maine Teen", "Woman
  missing since 2009") and canon (lanternNight 2009-10-17; bike card
  10/18/09). Leak table entry `missing: 5`; test checks it matches the
  voicemail's chapter.

## Round 15 (helper 15-1): proof slice S1-S3, S8, D2, D6

### S1-S3, S8 watched desktop (Chapter 3)
- Who watches: the supervisor's intake agent (the "Afterglow" process found
  in Chapter 3). The light is the existing webcam LED. The comments are
  Marcus being friendly about exactly what the player just opened
  (content/chat/ch3.ts `ch3.watch.*`); he never says how he knows. This
  seeds the Chapter 3 "first crack" and the later reveal that he reads the
  laptop live; it does not reveal it.
- Rules (content/chapters/ch3.ts): one per app, once each, after 20 s in
  the chapter, 20 s rest between, not while a scripted long silence runs
  (the `clock drift` 120 s hold), at most 3 including the existing
  smart-home unlock-log reaction, which now starts the watched state
  instead of a one-blink LED. The existing D3.x process LED blink and the
  Chapter 5 two-blink stay one-off blinks (not the watched state).
- S3 line (player voice): "Every time I open something, that little green
  light comes on… and then he has an opinion about it. That isn't a
  coincidence." Must-do `ch3.watchNoticed` holds the chapter until it is
  written; Chapter Select replays a photo then a note.
- S8 tier 1 is the owner's exact line. Note D3.1's own tier 1 already says
  "Professor watches the webcam light"; both read together.
- Later items can build on `watchedUntil` / `isWatched` (re-locking, an
  "away" status, consequences) without new save fields.

### D2 misnamed recording (Chapter 2)
- File: `memo_2026-01-11.txt` in Music\Voice Memos, 2.5 MB, reads as an
  M4A header plus noise. Renamed with any audio ending it becomes
  `memo_2026-01-11.m4a — Note for the edit` in Waveline. Content is
  low-stakes and Chapter 2 safe: an edit note, the recorder habit and a
  coffee line. No canon value touched.
- Teaching: the Notes list "This laptop, a list of grievances" (Chapter 2)
  names the recorder habit and Right-click, Rename; it also seeds D6 ("timed
  notes go by whatever the laptop's clock says"). Opening the file draws a
  dismissive supervisor line and the Notebook line "That memo in My Files
  is far too big to be a few lines of text… it reads like a recording that
  got the wrong name."
- Solution: rename to `.m4a` (or `.wav`/`.mp3`/`.flac`).

### D6 timed note (Chapter 5)
- Note "For tomorrow-me", dated 2026-02-04, closes 2026-02-04 21:00 by the
  laptop clock. Kept off the night of Feb 6-7 so no canon night time is
  touched (canon-regression scan). Content: three ordinary to-dos and
  "Proud of today"; no names beyond Mom.
- Solution: tray clock, Set time automatically off, any date before
  2026-02-04 21:00, Apply, open the note again. Once open it stays open.
- The supervisor's line reuses the Chapter 3 "clock drift" excuse. Story
  time (`inGameClock`), chat times, evidence dates and save times are not
  touched; only the tray and the Date & time panel show the offset.

## Round 15 (helper 15-2): puzzle hooks, payoffs

### D2 misnamed recording (Chapter 2)
- Hook: Marcus surface task "Check Voice Memos in My Files for damaged files"
  (done on opening the memo, or once solved); Wren's laptop-habits note.
- Notebook question: "Why won't that voice memo open properly?"; answer
  says Wren doubted Devan sent the messages and to check when they were sent.
- Payoff (feeds D2.1, also nudges D2.3): the memo now has Wren saying Devan
  swears he never sent the parking message, he was on his live cooking
  stream that night, her phone says 9:41, and he says he wrote to her after
  but she never saw it ("look at where those messages came from, look at the
  times"). Matches E_DEVAN_THREAT (Dec 20 9:41 PM), E_DEVAN_LIVESTREAM
  (9:00-10:30 PM) and the junked plea. Duration 48 -> 81 s.

### D6 timed note (Chapter 5)
- Hook: Marcus surface task "Clear expired notes out of Notes" (done on
  opening the closed card, or once solved); the closed card's new-item dot;
  the laptop-habits note.
- Notebook question: "Why did that note in Notes lock itself before I could
  read it?"; answer points at the session-notes key.
- Payoff (feeds D5.2): new to-do 4 says she locked the session notes with the
  place and year from the first Corkboard card, run together
  (the top-left Corkboard card: Wharf Row, 2009 -> WharfRow2009). The note
  never spells the password.

## Round 15 (helper 15-3): E1 wipe climax

- Stages by seconds into the 300 s wipe (src/engine/vfx/climax.ts): steady
  0-74, unease 75-164, melt 165-244, collapse 245-299. Glitch cadence per
  stage 20-30 / 14-20 / 9-14 / 5-8 s (Reduce Flashing: 20-30 s throughout).
- Marcus all-caps lines during the wipe (beats ch7.climax1-4, rules
  `ch7.climaxN.line`, once each, each only inside its own window so a late
  load gets only the current one): 90 s "CLOSE THE DRIVE, 0419.", 170 s
  "YOU CAN STILL WALK AWAY FROM THIS.", 225 s "STOP. LET IT FINISH.",
  270 s "IT'S ALREADY GONE. ALL OF IT." (dramatic irony: Drafts and T:
  survive; he does not know). They follow the existing "It isn't personal"
  wipe line. New rule condition `wipeElapsed`.
- Melting: only Notes, Snapshots, Relay, Calendar, Corkboard, Hearth Home,
  Pulse, MedDrop windows. Never Postbox (Drafts / Owen send), Driftwood (tips
  form / B), My Files / Waveline / Reel / Document (T:, testimony, hi.mp4),
  Recycle Bin (Priya note 2) or Tally (Priya note 3), Notebook, Chat,
  Processes / This Device (afterglow kill for D), the console (hand-over for
  A). Melting windows drop behind every window, take no pointer, pass focus
  on, and close with a silent exit.
- Exit: `climaxExit(ending, flags)`: ending A without the `handedOver` flag
  (= timer ran out) plays the fake crash (stop screen "REMOTE_WIPE_COMPLETE",
  "The device has been returned to its administrator"), black, reboot card,
  then the normal A sequence (Marcus "You did right by her, kid." ...).
  Hand-over A, B (press), C/D (Owen) and E0 cut straight to their own
  sequences as before (B still opens on its own wipeCompletes step; C/D on
  the 97% freeze). chooseEnding, gates, passwords, canon unchanged.
- Routes: A now lets the timer run out (crash + reboot) after checking the
  hand-over button is usable in the last stage; B/C/D forward into the melt
  stage and act while Notes melts behind them. Hand-over A stays covered by
  tests/climax.test.ts and tests/reading-route.test.ts.

## Round 15 (helper 15-4): E2 ending cutscenes, R5 Episode 9, E3 closure, E4

- Shot lists: src/content/cutscenes.ts (`endingCutscenes`), played by the
  new `cutscene` step in content/endingSteps.ts (replaces the old `news`
  step; every spec headline is kept verbatim, in order, on its own shot).
  Painters: src/art-next/cutscenePainters.ts (160x90, fillRect only).
- E0: chat -> [producer (Tess's dark bob) walked to a police car, laptop
  wipe finishes] -> silent black card (kept) -> short credits -> menu.
- A: chat -> $500 toast -> [empty Low Tide studio, Tess boards a night bus
  north, Owen sworn in as sheriff with Kessler-family flowers up front
  (canon: Kesslers pay his mother's care home), (flaggedDevan) Devan leaves
  the station in the rain] -> red credits -> FINAL camera light (ledShot
  `final: true`): stays on through the closing screen ("Your camera light is
  on." caption, then "The case is closed."). The held light is now rendered
  as a sibling of the notch (it was inside .ending-screen's z-index 1000
  layer, under the notch at 2590, so the old 1 s light never actually showed).
- B: wipe to 100% -> [front page, Afterword podium statement, law-firm
  letter, (pressTestimony) TV panel disputing audio, new name plate on the
  door, Marcus Hale's cleared desk with "away" chat status, closing shot
  Tess/Callie from behind at a rain window with the card line "Some of it
  got out. Not enough. Callie stayed hidden." as its caption] -> flicker
  credits. Headline shots still total 30 s with the conditional one 4th.
- C/D: finale -> [E3 Owen opens Wren's email and presses play (close-up, his
  portrait model), Wharf Row divers (Reyes reopened), jail log bars lift
  (Voss), airport arrest of Marcus (grey receding hair + moustache figure),
  officers carry servers out of Afterword (Kessler resigns), E3 Devan at
  Ember & Salt after close ("The messages were never his, and now everyone
  knows."), Callie (natural brown bob) walks into the Port Ellery sheriff's
  office with Owen holding the door] -> Episode 9 -> yellow credits (D then
  its last chat / Priya mail / title card unchanged).
- R5 Episode 9: `episodeSpeaker` = portraitSpec("Tess") (heart face, skin,
  scar at SCAR_PIXELS) with natural brown hair #684536 (Owen's and the 2009
  photo's colour), brown brows, "small" mouth, lilac cardigan. Not a pixel
  copy of Tess or CallieAged (test). Seated: chair back behind, desk, both
  hands on the script, headphones (band on the crown, lilac cups over the
  ears, scar left clear), boom mic to her right, steady ON AIR sign, lantern.
  Mouth open/mid frames follow `speechSchedule` (one Callie blip per
  syllable, 150 ms apart; the blip itself is 70 ms) and the same schedule
  plays the blips; blinks every 3-6 s. The old 260 ms voice loop and the
  TypedTranscript blips are gone (double voices). Caption: CALLIE + line.
- content/portraits.ts is hash-locked (owner-portrait test), so the
  speaker spec lives in content/cutscenes.ts and spreads portraitSpec("Tess").
- Gallery replay passes no run flags, so replays show no conditional shot
  (Devan station in A, disputed audio in B).

## Round 15 (helper 15-3b): crash on every completed wipe, earlier escalation

- Owner decision 1: `climaxExit(ending)` now crashes for every ending in
  `WIPE_COMPLETES` = A and B, whichever way they were reached: A by the
  timer running out or by the console hand-over (the `handedOver` flag no
  longer matters), B after the press tip (the bar used to run on to 100% in
  B's own `wipeCompletes` opening step; that step kind is gone, the crash's
  stop screen "REMOTE_WIPE_COMPLETE" now carries the moment and B opens
  straight on its cutscene after the reboot). C and D (Owen send, 97%
  freeze) and E0 (Ch 5, no wipe) cut as before. chooseEnding unchanged.
  Gallery replay never crashes (B replay starts on the cutscene).
- Owner decision 2, stages by seconds into the 300 s wipe: steady 0-59,
  unease 60-119, melt 120-269, collapse 270-299 (final 30 s). Steady has no
  random strip bursts; small wallpaper flickers every 6-12 s instead
  (Reduce Flashing: slow dim every 20-30 s), and the wipe start now runs a
  60 s watched state (`{ watch: WIPE_WATCH_SECONDS }` on ch7.wipeStarted:
  LED blinking, tray mascot eyes open, fan up). Bursts 14-20 / 9-14 / 5-8 s
  from unease on. Melts every 7 s, every 4 s in collapse.
- Marcus caps lines moved to 70 s ("CLOSE THE DRIVE, 0419."), 130 s ("YOU
  CAN STILL WALK AWAY FROM THIS."), 200 s ("STOP. LET IT FINISH."), 275 s
  ("IT'S ALREADY GONE. ALL OF IT."). Text unchanged.
- Routes: A still lets the timer run out (crash); B now waits for the crash
  after the tip and both A and B assert exactly one crash once the epilogue
  is up; C/D assert none. verify-climax ends two of its four settings runs
  through the console hand-over and two through the timer.

## Round 15 (helper 15-5): D1 account reset (Ch1), D3 flipped memo (Ch3)

### D1 account reset (Chapter 1)
- Account "Stillwater" (daily sobriety check-in subscription) in Close
  Account, listed from Chapter 1, deliberately not in Lockbox's vault list.
  Content: src/content/accounts.ts.
- Questions and accepted answers (normalized: lower case, no punctuation or
  spaces, accents stripped, a leading the/a/an/my dropped):
  pet -> Professor (also "prof"); sources IMG_2231 photo caption,
  note_1 "Things Professor did", mail_3_0. Mother's first name -> Diane
  (also "Diane Castellano"); sources mail_0_0, mail_0_1, E_POLICE_REPORT
  (Notebook People card too). Thursday nights -> Moon Rabbit (and
  moonrabbitpdx(.com), "Moon Rabbit karaoke/bar", "karaoke at Moon
  Rabbit"); source web_karaoke bookmark in Driftwood. All Chapter 0 or 1.
- Teaching: note_logins "Logins, and the one that isn't" (Notes, Ch1): the
  questions are "the best boy who ever slept on a router, the woman who
  still mails me scarves, and where I am every Thursday night".
  Marcus line: "they're always stuff like pet names lol".
- Payoff (feeds D1.1): stillwater_export.txt (My Files, Documents\recovery):
  streak 749 days at last check-in, check-ins Feb 2-6 (Feb 6 echoes the
  Tally line), no check-in Feb 7/8, and her bad-night plan: nothing in the
  house, no alcohol, no pills of any kind, not even for sleep or NyQuil;
  record a memo for Lena instead. No pharmacy named (MedDrop untouched).
- Notebook answer: the cat, her mom, Thursday nights; she kept no pills.

### D3 flipped memo (Chapter 3)
- memo_backmask "memo_2026-01-31.m4a — cold open, flipped" turns up in
  Waveline at Chapter 3 start (revealFile on chapterStarted; load repair
  adds it to older saves). Its transcript is fake auto-transcript syllables.
- Words item memo_backmask_words (readingOf the file, never listed): Wren,
  the day after finding it (canon spywareDiscovered Jan 30), says there is a
  program she never installed with a cheerful name in the process list, it
  "has a birthday: October third, late, a few minutes after I opened
  something I should never have trusted", compare install time with her
  mail from that night; she won't remove it or they'd know; she speaks
  backwards because "it reads everything I type; I do not think it listens"
  (foreshadows the readme). Feeds D3.1 without naming afterglow or the
  sender.
- Teaching: note_backmask "Cold open idea (probably too much)" (Notes, Ch3)
  names Waveline, Reverse and half speed. Marcus: "chipmunk falling down the
  stairs ... skip it". The watched-desktop Waveline comment skips this memo.
- Solution: Waveline, select memo, Reverse on, 0.5x (setting alone reveals;
  playing is optional).

## Round 15 (helper 15-6): D4 dark photo (Ch4), D5 night string (Ch4)

### D4 dark photo (Chapter 4)
- IMG_2421.png (`snap_darkpage`, Snapshots, folder All, Feb 1 2026 23:48,
  flash off) turns up at Chapter 4 start (revealFile on chapterStarted;
  load repair via startReveals adds it to older Ch4+ saves, marked new in
  Ch4). Painted in engine/procedural/darkPhoto.ts: a ruled notebook page
  shot from above with the lamp off, pencil across a corner. Levels 0-6 of
  255 (paper 5, pencil 3), so as taken it is black; text contrast 1.01:1.
- The writing (5x7 pixel font, in the pixels): KEEP OFF THE SCREEN /
  AGE PROGRESSION: / HIDDEN IN .CACHE\TP / SCHOOL NOTEBOOK SCAN: /
  LANTERNS, EVERY PAGE / COMPARE. DON'T ASK / YET. It points at the hidden
  callie_age_progression.png (path .cache\tp, Show Hidden) and the 2009
  school notebook doodles (IMG_0874), and says "compare", without naming
  Tess, Callie, the scar or the conclusion. Feeds D4.2.
- Solve: writing/page contrast >= 3:1 on the adjusted pixels (brightness is
  exposure, 2^(b/16); contrast is spread around mid-grey, 2^(c/50)). Band:
  brightness about +75 to +90 with contrast +25 or more (brightness +85/+90
  alone just reaches it); contrast alone, darkening, or +100/+100 never.
  Preset when reopened after solving: +80/+50 (6.0:1).
- Payoff item `snap_darkpage_words` (readingOf the photo, shown under it in
  Snapshots once read; transcription of the lines above).
- Teaching: note_nightshots "Night shots" (Notes, Ch4, dated Jan 31): lamp-
  off shots come out black; Snapshots > Adjust, brightness then contrast;
  "Some pages I only photograph with the lamp off now. A laptop can't read
  what it can't see." (fits S4 "waited for the dark"; S4 itself not done).
  Marcus: "just a black square lol. pocket shot ... you can skip it".
- Notebook answer: a page of her notes shot in the dark on purpose; she hid
  the age-progression picture in a hidden folder and wanted it compared
  with an old school notebook, without asking anyone yet.

### D5 night string (Chapter 4)
- The player's own index cards on a strip under Wren's board (Corkboard,
  Ch4+), no times. Cards and canon events, in canon order: own keypad lock
  (wrenLock 11:02 PM, Hearth Home lock log), text to Tess (textTess 12:51
  AM, Relay E_TEXT_TESS_1251), door unlocked from the laptop (unlock 1:12,
  E_HEARTH_UNLOCK_112), heart rate zero (heartZero 1:30, Pulse
  E_HR_ZERO_130), 312 files deleted (deletion 1:47, Recycle Bin
  E_DELETED_147), Tess's keypad code (tessArrival 2:14, E_TESS_CODE_214).
  Left out on purpose: lights 1:13 (too close to 1:12), both manual
  thumb-turn locks 1:41/2:31 (identical cards), doorbell 1:09 (Ch6 clue),
  voicemail 2:52 (Ch5 clue). The order is computed from canon.dates; canon
  unchanged.
- Feedback: only "k of 5 strings run forward in time" on a finished wrong
  string. Solved: cards show their times; "the night, in order (my cards)"
  (`cork_night`) lists them and ends "Tess's code is the last card on the
  string." Feeds D4.1 (she said she last saw Wren Friday afternoon).
- Marcus on first opening: "oh nice, you made cards. legal loves a timeline
  for the closure file ... the times are all in the logs somewhere lol"
  (he can see what the player does; Ch3 watching continues).
- Notebook answer: her own lock, the text to Tess, the door from the
  laptop, her heart stopping, her files deleted, and last Tess's own code;
  "I need to know what Tess has said about that night."

### Chapter 4 spacing
- Both puzzles are met at chapter start (task in Marcus's queue; the photo
  also has a new-item dot). The string feeds D4.1 (small page), the photo
  feeds D4.2 (the big page and the sameScar set piece), so the chapter
  ends on one big page. No deduction was trimmed or changed.

## Round 15 (helper 15-7): D7 previous versions (Ch5), M1 ghost cursor (Ch6)

### D7 earlier save (Chapter 5)
- File: `emergency_contacts.txt` (`doc_contacts`, content/recovered.ts),
  Desktop folder, shown as a desktop file icon and in My Files > Desktop.
  Turns up at Chapter 5 start (revealFile on chapterStarted; load repair
  via startReveals gives it to older Ch5+ saves, marked new only in a Ch5
  save that already had marks).
- Saves (content/versions.ts): first save 2025-11-30 18:05 (Mom, Sam, the
  landlord; "Tess: has the door code."); evening draft 2026-02-06 21:40
  (adds: if I go quiet, Tess is the one who will come, let her in, family I
  picked); last save = canon deletion time 2026-02-07 01:47 (the Tess line
  rewritten to "we are not speaking ... don't give her the door code, and
  don't let her in"). The last save is the intruder's: same minute as the
  1:47 remote deletion, after heartZero 1:30. It frames Tess, matching
  Marcus's Ch5 "the producer lied" bait and E0. No canon value changed; the
  only night time used is canon deletion (21:40 is before the 22:00 scan
  window).
- Solve: Properties > Previous versions, open (or restore) the Feb 6 save.
  Payoff `doc_contacts_draft` (readingOf the file; pinnable from the tab as
  "Pin this version") feeds D5.1 (Tess found her already dead: she came
  because Wren asked/trusted her, not as an intruder). D6 timed note feeds
  D5.2; nothing feeds D5.3, so the chapter ends on its last page alone.
- Teaching: note_versions "Small mercies" (Notes, Ch5): Bramble keeps
  older saves; right-click, Properties, Previous versions; Open/Restore.
  Ties to the existing note about keeping originals and Jules.
- Marcus on first open: "see? even wren didn't want the producer around at
  the end. family gets that file as is, no edits" (he wrote it).
- Notebook seen line: saved at 1:47 the night she died, says not to let Tess
  in, doesn't sound like her. Answer: someone saved over it at 1:47 after
  her heart stopped; her own evening save says Tess has the code and would
  be the one to come.

### M1 ghost cursor (Chapter 6)
- Afterword working the laptop live after the lockdown (consistent with
  the remote 1:47 deletions and the spyware). Fires 30 s after the lockdown
  once the chat is free, once per run; sets the watched state (LED) 20 s.
- Target: the contact list on the desktop (renamed to `~contacts.tmp`, then
  dragged to the bin) - Afterword tidying away the file that shows its
  edit. If that file is pinned: the desktop sticky note (bin only). If both
  pinned: nothing. Never evidence, any deduction card, any desktop-puzzle
  item of the current or a later chapter, drafts, T:, wipe-exempt items.
- Recovery: Recycle Bin restore always works for these (lockdown has taken
  Recovery by then); Previous versions lists "before rename" (restores the
  name). Marcus (Ch6 register): "Intake is tidying the device remotely.
  Nothing for you to do." Notebook: that wasn't my cursor ... the Recycle
  Bin still has it ... Bramble keeps a file's older versions.

## Round 15 (helper 15-8): S4-S7 stealth, tray ghost eyes rule

### Tray ghost eyes (owner rule)
- One rule in every chapter (engine/systems/watch.ts `trayEyesOpen`): eyes
  open exactly while the camera light is on, i.e. the watched state
  (`watchedUntil`) or a one-off `ledBlink` (Ch3 process blink, Ch5 D5.3
  two-blink, Ch6 lockdown 3 s hold, Ch7 greeting). The blink state moved
  from StoryEffects' local state to the fx store (`ledBlink`) so the tray
  can see it. Before this, a one-off blink lit the LED with the eyes shut.

### S4 (Chapter 4) Wren's note "Lights out"
- `note_dark`, Notes, dated 2026-02-01 (after canon `spywareDiscovered`
  2026-01-30; consistent with the listener note "I didn't remove their
  program because they'd have known I'd found it"). Revealed at Ch4 start
  (`ch4.darkNoteArrives`, new-item mark; older saves get it on load). It
  never names who watches. It teaches: the light comes on a few seconds
  after she opens things; wait for the dark before opening what matters;
  sometimes it stays dark for ages "as if whoever it is has stepped away"
  (S6); Professor hides under the desk (echoes the S8 tier-1 hint). No
  reserved vocabulary (no "camera"/"webcam" in the body).
- From Ch4 the light comes on by itself after an opening (no supervisor
  line): `stealth.watch`, 30 s into the chapter, 15 s on, 40 s rest, never
  in a scripted silence or while he is away. Ch3's commented S1 is
  unchanged.

### S6 supervisor away
- Marcus's status: last 45 s of every 150 s of chapter time from Ch4 until
  the lockdown (so never in Ch7, which starts after it, nor in the wipe).
  Any Marcus line since the stretch began brings him back. While away: no
  watch starts, a running watch ends (tick clamps `watchedUntil`), one-off
  blinks stay dark. Chat header shows "away", idle line "Marcus is away.",
  tray tooltip "· away". This is the "good minutes" of Wren's note.

### S5 (Chapter 5 on) being seen
- Watched items (content/chapters/stealth.ts `watchedFor`): Ch5 the
  Afterword-side items (Kessler Seafood about page, About Afterword, the
  console network endpoint, afterword.com and /team, the afterglow process
  and its network view) - mixed evidence and ordinary pages so the
  reaction is not a pure clue marker; Ch6 adds Priya's intake notes, the
  keynote page, the Bangor 2010 article and the 01:09 doorbell frame; Ch7
  adds the listener README, dossier.pdf and the testimony recording.
- Counted only when the light has already been on 2 s (the opening that
  brings it on never counts; one opening reported twice by a list and its
  reader counts once). Consequence in Ch5, Ch6 before the lockdown and Ch7
  before the wipe: Marcus asks a question (ch5 lowercase "what are you
  reading right now?" etc.; ch6 cold "That isn't in the Catalog."; ch7
  "Close that."), never saying how he knows, and the item locks 60 s with a
  "Locked by the device administrator" countdown card in the reader.
  Recordings (testimony) play outside the reader, so they never lock.
- First time in any of Ch5-7: Notebook line "I opened it while that little
  green light was on, and he noticed straight away. Wren waited for the
  dark. I should too."
- Opening Priya's notes under the light before the lockdown starts the
  lockdown as before and is not also counted.

### S7 (Chapters 6-7) late consequences
- After the lockdown has run 5 s: being seen moves `lockdownAt` 30 s
  earlier (no lock card); tools whose step was jumped fire `toolLocked`
  (toast + sound) at once; after all six have locked it changes nothing.
  The ghost cursor (lockdown + 30 s) may come sooner as a result.
- During the wipe: 20 s off `wipeSeconds`, never below 90 s left; capitals
  lines "I SAW THAT." / "PUT IT DOWN." / "THAT WON'T HELP YOU."; nothing
  locks (the endings need T: and Drafts). chooseEnding, gates, canon and
  passwords unchanged.

## Round 15 (helper 15-9): O1 cold open, O2 chapter endings

- Cold open (src/content/coldOpen.ts): seven log times come from canon.dates
  (textTess, doorbell, unlock, lights, heartZero, manualLock, deletion), with
  neutral device events; "removed 6 items" matches the deletion time. Six
  filenames go one by one; the last line is "Connecting to device WREN-MBP...".
- Chapter endings (src/content/chapterStings.ts): LED blinks after Ch0, 2, 4
  (2 blinks), 6; Marcus lines after Ch1 ("ignore any weird pings"), Ch3
  ("really thorough... mostly"), Ch5 ("just checking you're still there").
  All fire on chapterEnded before the next chapter starts.
- Owner repo note: eaad600 (pushed) also contains 72 screenshots under
  audit/screenshots/SPOILERS/cutscenes-15-4/ (staged by the earlier helper).

## Round 16 (helper 16-1): Ch1 Stillwater Thursday question
- Question "Where do you spend your Thursday nights?" accepts Moon Rabbit
  forms (accounts.ts). Existing hooks: note_logins ("where I am every
  Thursday night"), Driftwood bookmark web_karaoke ("Karaoke Thursdays",
  sign-up from 8 PM), the Ch0 note "Moon Rabbit songs (aspirational)"
  ("every single Thursday"), history visit, tier-3 Professor hint.
- Fairness gap: the Calendar shows the Thursday 7 PM recovery meeting, a
  plausible wrong answer, with nothing on the Calendar about after it.
- Fix: calendar.ts appends "Then Moon Rabbit." to the meeting note on six
  Thursdays (2025-06-12, 07-24, 08-28, 10-02, 10-23, 2026-01-08). Skipped
  2025-08-14 (Maine trip) and the last Thursdays before Feb 7 to avoid
  clashing with the smart-home and travel records. meeting_2026-01-08 added
  to the question's sources (account-reset fair-play test checks it says
  the answer and is visible in Ch1). Hash-locked text undone via
  tests/round15-rewording.ts REWORDED_THURSDAY.
