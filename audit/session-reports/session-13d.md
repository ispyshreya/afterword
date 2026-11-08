# Session 13d report (fix round 13, helper d)

Scope: v2 roadmap items 2 and 4 only: AW-052 (cached video and voicemail
playback; matrix rows G4, G6, G8, G16 and the confidential cross-app
comparison row) and AW-055 (recording speaker selection, matrix row E8).

What changed (by component and mechanic):
- Speaker dispatch (AW-055, E8): transcripts are parsed for speaker labels
  at line starts and mid-line, and for bracketed stage directions. Each
  stretch of a line speaks in its own speaker's existing blip recipe; a line
  without a label continues the previous speaker, else the recording's
  default voice; stage directions are silent (only the bed plays). The
  archive recording now uses its separately specified tape recipe. Speakers
  who have no recipe of their own (interviewees, hosts, narrators) share one
  new neutral guest voice, pitched per name. Waveline's live transcript and
  every other transcript surface (Reel captions, Relay voice messages) use
  this dispatch. Synthesis, buses, mix levels and limiter are unchanged.
- test:audio: two new offline renders dispatch real transcripts speaker by
  speaker (voice alone, and with every slider at 100). Both pass: voices sit
  above the music and nothing clips.
- Reel (AW-052, G16): plays any video item from a content video profile
  (frames per caption, captions, default voice, bed, mark). Frames change
  with the caption line; captions are proportional across the transcript;
  each caption speaks in its speaker's voice. What can play is checked
  against what the player can see now (chapter, mounted drive), so nothing
  plays early; an unknown or not-yet-available file shows a styled
  "can't be played" state. Items in Reel can be pinned by drag or context
  menu like anywhere else. The drive video keeps its playback report and
  Finish button, so the timed sequence after it is unchanged.
- Driftwood (G8): a cached page with a clip shows one shared player card
  (poster frame from the procedural scene renderer, play badge, length);
  clicking it opens the clip in Reel. Three ordinary cached pages carry clips
  too, with short ordinary transcripts, so the card never marks a page as
  special. Two new procedural scenes were added for clip frames.
- Relay (G4): the 33 existing "[Voice memo]" messages and the voicemail now
  render as voice bubbles: play/pause, position slider, elapsed / length,
  and the transcript, with the heard part marked while playing. Playback
  uses the procedural voice synthesis and the recording bed; only one plays
  at a time; scrubbing does not start a pin drag. Evidence and ordinary voice
  bubbles produce identical markup (the evidence content itself is
  byte-unchanged; its length lives in the media profile).
- Ordinary video files carry video kind, length and scene metadata and open
  in Reel from the file explorer.
- Tests: tests/speaker-voices.test.ts (11) and tests/media-playback.test.ts
  (14) cover label parsing, per-line and mid-line voice selection, guest
  voices, the archive recipe, video item -> Reel dispatch from the explorer,
  visibility gating, Reel rendering for every video item, the shared page
  card, the cross-app frame comparison, and voice message -> player. The
  evidence-markup test now compares voice bubbles with voice bubbles.
  test:environment now plays a page clip in Reel, opens an ordinary video
  file in Reel and plays a Relay voice message. No existing selectors
  changed, so the route scripts needed no edits.
- Story-specific notes are in audit/SPOILERS_DEV_NOTES.md (Session 13d).

Commits: 56186e9 (AW-055), 9761527 (AW-052), then this report.

1. Roadmap/bug IDs completed
   - v2 roadmap item 2: AW-052 (G4, G8, G16, cross-app comparison row)
   - v2 roadmap item 4: AW-055 (E8; also the Waveline part of G6)

2. Tests: counts before and after, all passing yes/no
   - npm test before: 506 tests in 36 files, all passing
   - npm test after: 531 tests in 38 files, all passing (yes)
   - npm run build: passing
   - npm run test:audio, test:shell, test:environment, test:a11y: all pass
   - npm run test:ui with AFTERWORD_ENDING=E0, A, B, C, D: all five endings and epilogues
     verified, zero renderer errors
   - Tracked screenshots under audit/screenshots/ untouched

3. Anything not finished, by ID
   - None.

4. Anything Shreya needs to do (decisions, installs), in plain words
   - Nothing. The new voices and clips have not been listened to by a
     person; the listening review already planned for later covers them.
