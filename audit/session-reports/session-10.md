# Session 10: audio

## 1. Roadmap/bug IDs completed

- Roadmap **3.5** (audio pass) and **Requirements Matrix Group E** PARTIAL
  rows **E4, E5, E6, E7** and **E9**:
  - **E5 music**: the seven tracks are rebuilt in `src/engine/audio/music.ts`
    from written note patterns. Voices per BUILD_SPEC section 6: music box
    (sine plus a 2nd harmonic at -12 dB, long release), pad (two detuned
    saws through a 900 Hz low-pass), toy piano (triangle, short decay) and
    sub bass, plus a low drone, a heartbeat and a filtered noise rise where
    the spec asks for them. Every melodic track has 16 or more bars of
    melody over a chord progression before it loops, and each pass through
    the loop is arranged differently (four variations: octave echo, late pad
    entry with arpeggios, walking bass, neighbor-note turns) with humanized
    timing and velocity. Tension (corruption level / 5) maps pad detune
    0 to 25 cents, low-pass cutoff 2.2 kHz to 700 Hz, wrong-note chance
    0 to 1/8 and tempo x1.0 to x0.85.
  - **E6 transitions and silences**: track changes cross-fade over 3 s; a
    track that stays the same follows new tension without restarting. The
    four silent moments in the spec hold music fully down. Ducking is now a
    combined model, so a short duck (for example a voice line) can no longer
    lift a longer set-piece silence early.
  - **E4 SFX**: every one of the 24 recipes in the section 6 table is
    implemented as layered data in `src/engine/audio/sfx.ts` and wired to its
    moment (newly wired: double-click, window close, minimize, error on a
    wrong password, notification chime on toasts, chat in and out, typing
    clicks while the typing indicator shows, heartbeat with the monitor
    beeps, a pitch-falling tick and a crumple for each wipe batch).
  - **E7 ambience**: room tone, laptop fan, birds (levels 0-1), rain with
    droplets (level 3+, heavier per level, and under the recording that
    asks for it), and a distant foghorn (levels 4-5, every 60-90 s).
  - **E9**: the field-recording bed now has crowd murmur, a tape-filtered
    brass march, fireworks pops and wind; the timed cue uses five rising
    voice blips. Voice blips follow the spec's per-character table.
  - **Mix**: per-bus trims (voices on top, music under them, UI subtle), a
    glue compressor, a short master limiter (2 ms attack, 20:1) and a final
    ceiling at -0.7 dBFS. Nothing clips with every slider at 100.
  - **Sound Test** in Settings with neutral labels only: Track 1-7,
    Ambience A-E, UI sounds.
- Check scripts: `npm run test:environment` now honors
  `AFTERWORD_ENVIRONMENT_SCREENSHOTS`, so no check needs to write into
  `audit/screenshots/`. New `npm run test:audio` renders the real audio graph
  offline in Electron and checks levels.

## 2. Tests

- Unit tests: **386 before, 418 after** (23 files before, 24 after), all
  passing. New `tests/audio-mix.test.ts`: melody length and full bars,
  layered voices per track, loop variation, tension mapping endpoints and
  tempo, wrong-note rates, the in-tune reprise, the falling-apart pulse
  track, near-silent note spacing, every SFX recipe and its parameters,
  ambience by level, voice blip table, bus order and limiter settings,
  ceiling curve, duck combining, cross-fade timing and no-restart on a
  fake audio context, Sound Test handover, neutral labels, the silent
  set-piece wiring, and that every recipe is called by the game.
- `npm run build`: passing.
- `npm run test:audio` (offline render, OfflineAudioContext in Electron):
  all checks pass. Worst case with everything playing at once and every
  slider at 100: peak -1.7 dBFS. Voice blips sit 4.8 dB above the music at
  equal sliders and 9.3 dB above at default sliders. UI click peak
  -23 dBFS against a -16 dBFS median effect. Cross-fade never drops out.
- `npm run test:shell`: all checks passed.
- `npm run test:windows`: all checks passed; drag frame rate with 8 windows
  **56.2 fps** on the final run
  (57.7 to 58.0 on three earlier runs after the audio CPU fix; threshold 55;
  the previous session measured 58.1). With audio fully disabled the same
  machine measured 57.1 to 57.7, so the remaining audio cost is about
  1 fps or less and within run-to-run noise.
- `npm run test:environment`: all checks passed, no renderer errors.
- `npm run test:ui` with E0, A, B, C and D: all five reached and verified
  their ending and epilogue, no renderer errors.
- All check screenshots went to a scratch folder outside the repository.

## 3. Anything not finished

- Nothing in roadmap 3.5 or Group E is left open by code. **E11**
  (subjective audio quality and balance) still needs human ears; see the
  listening guide below.

## 4. Anything Shreya needs to do

Open Settings, scroll to **Sound Test**, and press each button (press again
or Stop to end it; leaving Settings stops it too). Please try laptop
speakers and headphones, at your usual volume and once with every slider at
100. Tell us anything that sounds harsh, too loud, too quiet or wrong.

- **Track 1**: bright and sweet, music box over a soft pad, in a major key.
  Listen for a clear 16-bar tune, and for it changing a little each time it
  comes round.
- **Track 2**: warm and lo-fi, toy piano with a pad, sub bass and faint
  vinyl crackle. Its tune deliberately never quite settles at the end of
  the loop.
- **Track 3**: slower and minor, in three, with a music box. Now and then a
  note is a semitone off on purpose. It should feel uneasy, not broken.
- **Track 4**: very sparse: a low drone, a wobbling detuned pad and a few
  music-box notes. It should feel cold and empty.
- **Track 5**: near silence: a single music-box note every 4 to 7 seconds
  with a long echo. Silence between notes is correct.
- **Track 6**: a fast low pulse with a heartbeat and a rising hiss, and a
  slow music-box tune that drifts further out of tune the longer it plays
  (give it a few minutes).
- **Track 7**: slow, in tune, music box and pad; the only track whose tune
  comes to rest on its home note.
- **Ambience A**: low room hum. Should be barely there.
- **Ambience B**: a quiet laptop fan that drifts up and down.
- **Ambience C**: occasional bird chirps.
- **Ambience D**: rain on a window with droplet ticks.
- **Ambience E**: a distant low horn; the first comes after about half a
  second, then every 60 to 90 seconds, so wait for a second one.
- **UI sounds**: plays every interface and effect sound once, about one
  per second (29 sounds, about 27 seconds). Some are meant to be almost
  inaudible (a tiny tick, the hover sound). Nothing should make you jump
  except by design, and clicks should stay soft.
