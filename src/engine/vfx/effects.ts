/**
 * Every presentation effect in the game, with what Reduce Motion and Reduce
 * Flashing do to it (BUILD_SPEC section 5). Components read their timings
 * and variants from here, so the two accessibility settings have one
 * answer per effect and a test can check that none is missing.
 *
 * Reduce Motion: durations shrink to 0–80 ms, bounces and travel go away;
 * holds and silences (which are timing, not motion) stay.
 * Reduce Flashing: flicker, chromatic aberration and glitch bursts are
 * replaced by gentle colour shifts.
 */
export type EffectVariant = {
  /** What the full effect does. */
  full: string;
  /** With Reduce Motion on. */
  reduceMotion: string;
  /** With Reduce Flashing on. */
  reduceFlashing: string;
};

export const effects = {
  boot: {
    full: "Black, Aftie fades in, the wordmark types on, hearts bounce along the progress bar, the shell opens, the login tile, then the desktop slides up.",
    reduceMotion:
      "Each stage cross-fades in 80 ms; no bouncing hearts, no shell hinge, no slide.",
    reduceFlashing: "Unchanged: nothing in the boot flashes.",
  },
  chapterCard: {
    full: "A title card fades and rises in between chapters, holds, then fades out.",
    reduceMotion: "The card appears and leaves with an 80 ms fade.",
    reduceFlashing: "Unchanged.",
  },
  pinFlight: {
    full: "The pinned card flies to the Notebook tab with a paper-flutter rotation, then sparkles.",
    reduceMotion: "No flight: a short sparkle on the Notebook tab only.",
    reduceFlashing: "Unchanged: the sparkle is soft and does not strobe.",
  },
  solvedStamp: {
    full: "The SOLVED stamp thunks down from 2.2x scale and 20 hearts and stars burst out as confetti.",
    reduceMotion: "The stamp appears in place; the confetti is left out.",
    reduceFlashing: "Unchanged.",
  },
  wrongShake: {
    full: "The page shakes horizontally three times, 6 px.",
    reduceMotion: "No shake: the page border tints rose for a moment.",
    reduceFlashing: "Unchanged.",
  },
  tileFlip: {
    full: "A newly unlocked console tile flips over (rotateY 180), glows mint, and Aftie waves.",
    reduceMotion: "No flip or wave: the tile glows mint.",
    reduceFlashing: "Unchanged: the glow fades in and out once.",
  },
  filmGrain: {
    full: "2% animated noise over the stage from corruption level 3.",
    reduceMotion: "The grain is still (not animated).",
    reduceFlashing: "The grain is still (not animated).",
  },
  flicker: {
    full: "One frame where the wallpaper turns darker, rarely, from level 1.",
    reduceMotion: "Unchanged: a single frame is not motion.",
    reduceFlashing: "Replaced by a slow, gentle dimming of the wallpaper.",
  },
  glitchBurst: {
    full: "120–300 ms: the stage slices into 6–10 horizontal strips offset by 8–30 px with an RGB split and a burst of static.",
    reduceMotion: "Unchanged in length; it is part of the horror pacing.",
    reduceFlashing:
      "Replaced by a gentle colour shift of the stage, with the static sound only.",
  },
  chromaticAberration: {
    full: "A 1 px red/cyan split on Marcus's messages from level 4, and on the whole stage during glitch bursts.",
    reduceMotion: "Unchanged: it does not move.",
    reduceFlashing: "Replaced by a soft plum tint on the text.",
  },
  iconDrift: {
    full: "Rarely (at most once per 10 minutes) from level 4, an icon away from the pointer slides one grid cell. Clicking it snaps it back.",
    reduceMotion: "The icon moves without sliding.",
    reduceFlashing: "Unchanged.",
  },
  doorUnlock: {
    full: "The house icon's door swings open with a soft clunk; the webcam light blinks once.",
    reduceMotion: "The door is shown open without the swing.",
    reduceFlashing: "Unchanged: the webcam light is a single soft blink.",
  },
  heartReplay: {
    full: "The heart-rate line traces 1:20–1:30 at 60x, slows and flattens; only the beeps sound; the title bar greys for 2 s.",
    reduceMotion:
      "Unchanged: the line is the data being replayed. The grey title bar appears without a fade.",
    reduceFlashing: "Unchanged.",
  },
  sameScar: {
    full: "Split screen: the two portraits slide together, the scar pixels light up pink, the doodles draw stroke by stroke, 2 s of silence, then the SOLVED stamp.",
    reduceMotion:
      "The portraits start side by side, the doodles appear whole; the silence and the stamp keep their timing.",
    reduceFlashing: "The scar highlight is a steady outline, not a pulse.",
  },
  twoNames: {
    full: "In the chat window the old photo slides in beside the avatar, the title bar changes one letter at a time, then the typing indicator stays for 6 s and nothing is sent.",
    reduceMotion:
      "The photo appears in place; the letters still change one at a time (that is the moment).",
    reduceFlashing: "Unchanged.",
  },
  lockdown: {
    full: "Each tool tile greys out as a padlock slides in, with a Trust & Safety toast.",
    reduceMotion: "The tile greys and the padlock appears without sliding.",
    reduceFlashing: "Unchanged.",
  },
  newFile: {
    full: "A new desktop icon fades in with a soft chime, the only sound; Aftie turns to look at it.",
    reduceMotion: "The icon appears with an 80 ms fade; Aftie looks without turning.",
    reduceFlashing: "Unchanged.",
  },
  wipe: {
    full: "A console-style bar with a red flame and a 5:00 countdown; files vanish from open windows in batches, desktop icons vanish one by one from the bottom right, glitch bursts every 20–30 s.",
    reduceMotion:
      "Files and icons are removed with an 80 ms fade; the flame does not flicker.",
    reduceFlashing: "Glitch bursts become gentle colour shifts.",
  },
  dawn: {
    full: "The wipe stops at 97%, windows close in sequence, the tide comes back in and night turns to dawn over 20 s.",
    reduceMotion:
      "The tide and light change over 1.5 s instead of 20 s; windows close without the scale.",
    reduceFlashing: "The 97% freeze does not jitter.",
  },
  credits: {
    full: "White text on bruise scrolls up; Aftie stands at the bottom holding his lantern.",
    reduceMotion: "The credits are shown still, centred; Aftie does not bob.",
    reduceFlashing: "A flickering lantern holds one colour.",
  },
} satisfies Record<string, EffectVariant>;

export type EffectId = keyof typeof effects;

/** Longest animation Reduce Motion allows. */
export const REDUCED_MS = 80;

/** An animation duration, shortened under Reduce Motion. */
export const motionMs = (ms: number, reduceMotion: boolean) =>
  reduceMotion ? Math.min(ms, REDUCED_MS) : ms;
