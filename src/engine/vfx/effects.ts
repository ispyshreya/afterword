/**
 * Every presentation effect in the game, with what Reduce Motion and Reduce
 * Flashing do to it (BUILD_SPEC section 5). Components read their timings
 * and variants from here, so the two accessibility settings have one
 * answer per effect and a test can check that none is missing.
 *
 * Reduce Motion: durations shrink to 0–80 ms, bounces and travel go away;
 * a moving effect is replaced by a still equivalent (a brief tint, an
 * instant change of state). Holds and silences (which are timing, not
 * motion) stay. Every entry records what is left of its movement in
 * `reducedMotion`, and tests hold each one to the rule.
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
  /**
   * What is left of the effect's movement with Reduce Motion on: pixels
   * anything still travels, scales or rotates (always 0), and the longest
   * animation or transition left, in ms (0-80; 0 = instant).
   */
  reducedMotion: { travelPx: 0; ms: number };
};

const still = (ms = 0) => ({ travelPx: 0 as const, ms });

export const effects = {
  boot: {
    full: "Black, Aftie fades in, the wordmark types on, hearts bounce along the progress bar, the shell opens, the login tile, then the desktop slides up.",
    reduceMotion:
      "Each stage cross-fades in 80 ms; no bouncing hearts, no shell hinge, no slide.",
    reduceFlashing: "Unchanged: nothing in the boot flashes.",
    reducedMotion: still(80),
  },
  chapterCard: {
    full: "A title card fades and rises in between chapters, holds, then fades out.",
    reduceMotion: "The card appears and leaves with an 80 ms fade.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  pinFlight: {
    full: "The pinned card flies to the Notebook tab with a paper-flutter rotation, then sparkles.",
    reduceMotion: "No flight: a short sparkle on the Notebook tab only.",
    reduceFlashing: "Unchanged: the sparkle is soft and does not strobe.",
    reducedMotion: still(),
  },
  solvedStamp: {
    full: "The SOLVED stamp thunks down from 2.2x scale and 20 hearts and stars burst out as confetti.",
    reduceMotion: "The stamp appears in place; the confetti is left out.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  wrongShake: {
    full: "The page shakes horizontally three times, 6 px.",
    reduceMotion: "No shake: the page border tints rose for a moment.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  tileFlip: {
    full: "A newly unlocked console tile flips over (rotateY 180), glows mint, and Aftie waves.",
    reduceMotion: "No flip or wave: the tile glows mint.",
    reduceFlashing: "Unchanged: the glow fades in and out once.",
    reducedMotion: still(),
  },
  filmGrain: {
    full: "2% animated noise over the stage from corruption level 3.",
    reduceMotion: "The grain is still (not animated).",
    reduceFlashing: "The grain is still (not animated).",
    reducedMotion: still(),
  },
  flicker: {
    full: "One frame where the wallpaper turns darker, rarely, from level 1.",
    reduceMotion: "Unchanged: a single frame is not motion.",
    reduceFlashing: "Replaced by a slow, gentle dimming of the wallpaper.",
    reducedMotion: still(),
  },
  glitchBurst: {
    full: "120–300 ms: the stage slices into 6–10 horizontal strips offset by 8–30 px with an RGB split and a burst of static.",
    reduceMotion:
      "No strips, offsets or RGB split: the stage holds a still colour tint for 80 ms (a softer tint with Reduce Flashing too), with the static sound.",
    reduceFlashing:
      "Replaced by a gentle colour shift of the stage, with the static sound only.",
    reducedMotion: still(),
  },
  chromaticAberration: {
    full: "A 1 px red/cyan split on Marcus's messages from level 4, and on the whole stage during glitch bursts.",
    reduceMotion: "Unchanged: a still 1 px colour edge, it does not move.",
    reduceFlashing: "Replaced by a soft plum tint on the text.",
    reducedMotion: still(),
  },
  iconDrift: {
    full: "Rarely (at most once per 10 minutes) from level 4, an icon away from the pointer slides one grid cell. Clicking it snaps it back.",
    reduceMotion: "The icon moves without sliding.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  doorUnlock: {
    full: "The house icon's door swings open with a soft clunk; the webcam light blinks once.",
    reduceMotion: "The door is shown open without the swing.",
    reduceFlashing: "Unchanged: the webcam light is a single soft blink.",
    reducedMotion: still(),
  },
  heartReplay: {
    full: "The heart-rate line traces 1:20–1:30 at 60x, slows and flattens; only the beeps sound; the title bar greys for 2 s.",
    reduceMotion:
      "The line is the data being replayed (it grows, nothing travels); the chart does not scroll and the grey title bar appears without a fade.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  sameScar: {
    full: "Split screen: the two portraits slide together, the scar pixels light up pink, the doodles draw stroke by stroke, 2 s of silence, then the SOLVED stamp.",
    reduceMotion:
      "The portraits start side by side, the doodles appear whole; the silence and the stamp keep their timing.",
    reduceFlashing: "The scar highlight is a steady outline, not a pulse.",
    reducedMotion: still(),
  },
  twoNames: {
    full: "In the chat window the old photo slides in beside the avatar, the title bar changes one letter at a time, then the typing indicator stays for 6 s and nothing is sent.",
    reduceMotion:
      "The photo appears in place; the letters still change one at a time (that is the moment).",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  lockdown: {
    full: "Each tool tile greys out as a padlock slides in, with a Trust & Safety toast.",
    reduceMotion: "The tile greys and the padlock appears without sliding.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  newFile: {
    full: "A new desktop icon fades in with a soft chime, the only sound; Aftie turns to look at it.",
    reduceMotion:
      "The icon appears with an 80 ms fade; Aftie looks without turning.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(80),
  },
  wipe: {
    full: "A console-style bar with a red flame and a 5:00 countdown; files vanish from open windows in batches, desktop icons vanish one by one from the bottom right, glitch bursts every 20–30 s.",
    reduceMotion:
      "Files and icons are removed with an 80 ms fade, without the jitter or shrink; the flame does not flicker; bursts are the still tint.",
    reduceFlashing: "Glitch bursts become gentle colour shifts.",
    reducedMotion: still(80),
  },
  climax: {
    full: "As the wipe runs, its climax escalates in stages: in the first minute small wallpaper flickers every 6-12 s; from the second minute a deepening tint and glitch bursts closer together (every 14-20 s, then 9-14 s from two minutes, and 5-8 s in the final 30 s), when the wipe banner also shudders by a pixel.",
    reduceMotion:
      "The tint changes instantly at each stage instead of easing; the banner does not shudder; bursts are the still tint.",
    reduceFlashing:
      "Flickers become a slow dimming and bursts gentle colour shifts, at most one every 20-30 s at every stage; the tint is a steady layer that never pulses.",
    reducedMotion: still(),
  },
  windowMelt: {
    full: "Windows of wiped apps sag, stretch and slide off the bottom of the stage in pixel steps over 1.4 s while drips run down their faces, one every 7 s (every 4 s in the final 30 s), furthest back first.",
    reduceMotion:
      "The window fades out in 80 ms where it stands: no sag, slide or drips.",
    reduceFlashing: "Unchanged: nothing in the melt flashes.",
    reducedMotion: still(80),
  },
  fileFlight: {
    full: "At each wipe batch, up to six file sprites arc from open windows into the Recycle Bin, which squashes as each lands; desktop icons the wipe takes fly into the bin too.",
    reduceMotion:
      "No flights or squash: files and icons leave with the wipe's 80 ms fade.",
    reduceFlashing: "Unchanged: the flights do not flash.",
    reducedMotion: still(80),
  },
  crashReboot: {
    full: "When the wipe completes: the screen tears into bands for 0.45 s, a pixel-style stop screen holds, then black, then a reboot card whose blocks light one by one, then the ending.",
    reduceMotion:
      "No torn bands; each screen replaces the last with an 80 ms fade (a 600 ms opacity fade when Reduce Flashing is on as well); the holds keep their timing.",
    reduceFlashing:
      "No torn bands; every change of screen is a 600 ms fade, never a cut.",
    reducedMotion: still(80),
  },
  cutscene: {
    full: "Each ending's epilogue plays as pixel-art shots: figures walk, cameras pan a pixel at a time, lights alternate slowly, and shots cross-fade in 400 ms.",
    reduceMotion:
      "Every shot is one held frame of its settled moment: no walking, panning or drifting; shots cross-fade in 80 ms (a 600 ms opacity fade when Reduce Flashing is on as well).",
    reduceFlashing:
      "Siren lights hold one steady colour, camera flashes are left out, and every change of shot is a 600 ms cross-fade.",
    reducedMotion: still(80),
  },
  episodeSpeaker: {
    full: "The speaker at the mic talks in time with her voice blips and blinks every few seconds; the desk lantern glows in two frames.",
    reduceMotion:
      "The speaker holds her resting face (mouth closed, eyes open) while her voice still plays; the lantern holds its first frame.",
    reduceFlashing: "The lantern holds one colour.",
    reducedMotion: still(80),
  },
  dawn: {
    full: "The wipe stops at 97%, windows close in sequence, the tide comes back in and night turns to dawn over 20 s.",
    reduceMotion:
      "The 97% freeze holds a still tint instead of jittering; windows close with an 80 ms fade; the wallpaper switches to dawn in 80 ms (the step still holds 1.5 s).",
    reduceFlashing: "The 97% freeze does not jitter.",
    reducedMotion: still(80),
  },
  credits: {
    full: "White text on bruise scrolls up; Aftie stands at the bottom holding his lantern.",
    reduceMotion: "The credits are shown still, centred; Aftie does not bob.",
    reduceFlashing: "A flickering lantern holds one colour.",
    reducedMotion: still(),
  },
  windows: {
    full: "Windows spring open from their icon, minimize into the taskbar on an arc, close with a small puff of pixels, and settle with a little bounce after a drag.",
    reduceMotion:
      "Windows fade in and out in 80 ms where they stand: no spring, arc, scale, puff or settle bounce.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(80),
  },
  startMenu: {
    full: "The Start menu springs up and its entries rise in one after another.",
    reduceMotion: "The menu and its entries fade in together in 80 ms.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(80),
  },
  restoreFlight: {
    full: "Restored files fly from the Recycle Bin to their folders and land with a bounce.",
    reduceMotion: "No flight or landing bounce: the files are simply back.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  cursors: {
    full: "The busy cursor spins; from level 4 the arrow drips.",
    reduceMotion:
      "The busy cursor holds its first frame; the arrow does not drip.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
  toasts: {
    full: "Notifications slide in and wobble; chat bubbles pop in; typing dots bounce.",
    reduceMotion:
      "Notifications and bubbles appear in place; typing dots hold still.",
    reduceFlashing: "Unchanged.",
    reducedMotion: still(),
  },
} satisfies Record<string, EffectVariant>;

export type EffectId = keyof typeof effects;

/** Longest animation Reduce Motion allows. */
export const REDUCED_MS = 80;

/** An animation duration, shortened under Reduce Motion. */
export const motionMs = (ms: number, reduceMotion: boolean) =>
  reduceMotion ? Math.min(ms, REDUCED_MS) : ms;

/**
 * How a glitch burst looks for the current settings. Reduce Motion wins:
 * a still tint (soft when Reduce Flashing is on too, by stylesheet). Reduce
 * Flashing alone keeps its gentle colour shift.
 */
export type GlitchVariant = "strips" | "gentle" | "still";
export function glitchVariant(settings: {
  reduceMotion: boolean;
  reduceFlashing: boolean;
}): GlitchVariant {
  if (settings.reduceMotion) return "still";
  return settings.reduceFlashing ? "gentle" : "strips";
}
/** How long the still glitch tint holds. */
export const STILL_GLITCH_MS = REDUCED_MS;
