/**
 * The ending cutscene player's pure side: shot timing for the current
 * settings, which frame a shot shows, when a speaker blinks, and the voice
 * blips a spoken line makes with the mouth frame that goes with each one.
 * Shot lists themselves are content (src/content/cutscenes.ts); the art is
 * src/art-next/cutscenePainters.ts; the component is
 * src/apps/Endings/Cutscene.tsx.
 *
 * Reduce Motion: no pans, travel or walk cycles. Every shot is one held
 * frame (its `keyMs` moment), mouths and eyes hold their resting frame, and
 * shots cross-fade in 80 ms. Reduce Flashing: lights that would alternate
 * (sirens, camera flashes) hold one steady colour, and every change of shot
 * is a 600 ms cross-fade, so the screen never jumps in brightness. With
 * both, the gentle 600 ms fade wins (as for the crash screens).
 */
import { blipVoice } from "../audio/voiceBlips";

/** How a shot moves with full effects (Reduce Motion holds every kind). */
export type ShotMotion = "still" | "pan" | "walk" | "idle";

export type Shot = {
  /** Stable id: tests and the route scripts follow shots by it. */
  id: string;
  /** The painter that draws it (art-next/cutscenePainters.ts). */
  scene: string;
  /** How long the shot holds, in ms. */
  ms: number;
  /** The caption: what is seen or said. Every shot has one. */
  caption: string;
  /** A news headline shown with the shot. */
  headline?: string;
  /** Shown only when this run flag is set. */
  when?: string;
  /** What moves with full effects. */
  motion: ShotMotion;
  /** The moment Reduce Motion holds (a settled pose, never mid-stride). */
  keyMs: number;
  /** Lights in the shot that would alternate (sirens, camera flashes). */
  lights?: boolean;
};

export type CutsceneSettings = {
  reduceMotion: boolean;
  reduceFlashing: boolean;
};

/** Frames per second the painters redraw at: pixel art holds discrete frames. */
export const CUTSCENE_FPS = 12;
/** Cross-fade between shots with full effects. */
export const SHOT_FADE_MS = 400;
/** Cross-fade with Reduce Flashing: no sudden change of brightness. */
export const GENTLE_FADE_MS = 600;
/** Cross-fade with Reduce Motion alone. */
export const STILL_FADE_MS = 80;
/** Logical canvas every cutscene paints on (16:9, integer upscale). */
export const CUTSCENE_W = 160;
export const CUTSCENE_H = 90;

export const shotFadeMs = (s: CutsceneSettings) =>
  s.reduceFlashing
    ? GENTLE_FADE_MS
    : s.reduceMotion
      ? STILL_FADE_MS
      : SHOT_FADE_MS;

/** The shots a run sees: conditional shots only for runs that earned them. */
export const shotsFor = (shots: readonly Shot[], flags: readonly string[]) =>
  shots.filter((s) => !s.when || flags.includes(s.when));

/**
 * The shots a gallery replay plays: the shared shots, plus exactly the
 * run-dependent ones recorded when the ending was first reached.
 */
export const shotsRecorded = (
  shots: readonly Shot[],
  recorded: readonly string[] = [],
) => shots.filter((s) => !s.when || recorded.includes(s.id));

export type PlannedShot = Shot & {
  /** "animated" redraws on the clock; "held" is one frame. */
  frames: "animated" | "held";
  /** "alternating" lights, "steady" ones, or none in the shot. */
  lightMode: "alternating" | "steady" | "none";
  fadeMs: number;
};

/** The shots with their frame and light policy for the settings. */
export function planShots(
  shots: readonly Shot[],
  flags: readonly string[],
  settings: CutsceneSettings,
): PlannedShot[] {
  return planSelected(shotsFor(shots, flags), settings);
}

/** Frame and light policy for shots already chosen. */
export function planSelected(
  chosen: readonly Shot[],
  settings: CutsceneSettings,
): PlannedShot[] {
  const fadeMs = shotFadeMs(settings);
  return chosen.map((s) => ({
    ...s,
    frames: settings.reduceMotion || s.motion === "still" ? "held" : "animated",
    lightMode: !s.lights
      ? "none"
      : settings.reduceFlashing
        ? "steady"
        : "alternating",
    fadeMs,
  }));
}

export const totalMs = (shots: readonly { ms: number }[]) =>
  shots.reduce((sum, s) => sum + s.ms, 0);

/** The time a shot's painter is asked to draw at `elapsed` ms into it. */
export const paintTime = (shot: PlannedShot, elapsed: number) =>
  shot.frames === "held"
    ? shot.keyMs
    : // Snap to the frame clock so pixel art never moves between frames.
      Math.floor(Math.min(elapsed, shot.ms) / (1000 / CUTSCENE_FPS)) *
      (1000 / CUTSCENE_FPS);

// --------------------------------------------------------------- blinking

/** A blink holds one closed-eye frame for 100 ms, every 3-6 s (ART_STYLE). */
export const BLINK_MS = 100;
const BLINK_GAP: [number, number] = [3000, 6000];

/** Blink start times over `ms`, the same every time for the same seed. */
export function blinkTimes(ms: number, seed = 1): number[] {
  const out: number[] = [];
  let s = seed >>> 0 || 1,
    at = 1200;
  while (at < ms) {
    out.push(at);
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    at += BLINK_GAP[0] + (s % (BLINK_GAP[1] - BLINK_GAP[0]));
  }
  return out;
}

export const eyesClosedAt = (t: number, blinks: readonly number[]) =>
  blinks.some((b) => t >= b && t < b + BLINK_MS);

// --------------------------------------------------------------- speaking

export type Mouth = "rest" | "mid" | "open";

/** One syllable's length on screen: two of the voice's own blips. */
export const SYLLABLE_MS = 150;
/** Mouth fully open after a blip, then half open, then closed. */
export const MOUTH_OPEN_MS = 80;
export const MOUTH_MID_MS = 40;
const WORD_GAP_MS = 60;
const CLAUSE_GAP_MS = 320;
/** Lead-in before the first syllable of a line. */
export const LINE_LEAD_MS = 400;
/** Quiet after the last syllable before the next line starts. */
export const LINE_TAIL_MS = 1200;

const syllables = (word: string) =>
  Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) ?? []).length);

/**
 * When each voice blip of a spoken line plays, in ms from the line's start.
 * One blip per syllable, a short gap between words and a longer one at
 * punctuation. Blips never overlap (each is shorter than a syllable), so a
 * line never stacks voices into a clip.
 */
export function speechSchedule(text: string, character = "Callie"): number[] {
  const out: number[] = [];
  const step = Math.max(SYLLABLE_MS, blipVoice(character).ms + 20);
  let at = LINE_LEAD_MS;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!/[a-z0-9]/i.test(word)) continue;
    for (let i = 0; i < syllables(word); i++) {
      out.push(at);
      at += step;
    }
    at += /[.,;:!?—-]$/.test(word) ? CLAUSE_GAP_MS : WORD_GAP_MS;
  }
  return out;
}

/** How long a spoken line holds: its speech plus a quiet tail. */
export const lineMs = (text: string, character = "Callie", atLeast = 0) => {
  const blips = speechSchedule(text, character);
  const end = blips.length ? blips[blips.length - 1] + SYLLABLE_MS : 0;
  return Math.max(atLeast, end + LINE_TAIL_MS);
};

/** The mouth frame `t` ms into a line, from the blips that line plays. */
export function mouthAt(t: number, blips: readonly number[]): Mouth {
  for (let i = blips.length - 1; i >= 0; i--) {
    const since = t - blips[i];
    if (since < 0) continue;
    if (since < MOUTH_OPEN_MS) return "open";
    if (since < MOUTH_OPEN_MS + MOUTH_MID_MS) return "mid";
    return "rest";
  }
  return "rest";
}

/** The blips due in (from, to]: what a frame tick should play. */
export const blipsBetween = (
  blips: readonly number[],
  from: number,
  to: number,
) => blips.filter((b) => b > from && b <= to);

// ------------------------------------------------------------- advancing

/** What the cutscene does with a key press: let it through, or take it. */
export type KeyVerdict = "pass" | "swallow" | "advance";

/**
 * Space and Enter move to the next shot. A modified key or one pressed on a
 * control (Continue, Pause, Back) is left alone so the control keeps its own
 * action; a held key is swallowed so nothing behind the cutscene sees it,
 * but it does not advance again.
 */
export function advanceKeyVerdict(ev: {
  key: string;
  repeat: boolean;
  modified: boolean;
  onControl: boolean;
}): KeyVerdict {
  if (ev.key !== " " && ev.key !== "Enter") return "pass";
  if (ev.modified || ev.onControl) return "pass";
  return ev.repeat ? "swallow" : "advance";
}

/**
 * One advance per shot position: a second press or click that lands before
 * the screen has moved on is ignored, so one input never skips two shots.
 */
export function createAdvanceGate() {
  let last = "";
  return (position: string) => {
    if (last === position) return false;
    last = position;
    return true;
  };
}
