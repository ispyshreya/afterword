/**
 * The mix: bus trims, the glue compressor, the master limiter, crossfade
 * timing and ducking. Pure values and functions so they can be tested.
 *
 * Signal path: source -> bus (volume slider) -> duck -> trim ->
 * glue compressor -> master gain -> limiter -> ceiling -> speakers.
 */
export type Bus = "sfx" | "ui" | "music" | "ambience" | "voice";
export const buses: Bus[] = ["sfx", "ui", "music", "ambience", "voice"];

/**
 * Trims applied after each volume slider, in dB, so the buses sit in the
 * right order at equal slider positions: voices on top, then effects, music
 * underneath, ambience as a bed, and UI clicks kept subtle.
 */
export const busTrimDb: Record<Bus, number> = {
  voice: 0,
  sfx: -3,
  music: -9,
  ambience: -4,
  ui: -8,
};

/** Gentle glue compression on the summed buses (spec: master compressor). */
export const glue = {
  threshold: -20,
  knee: 12,
  ratio: 3,
  attack: 0.01,
  release: 0.25,
};

/** A short, fast limiter after the master gain. */
export const limiter = {
  threshold: -3,
  knee: 0,
  ratio: 20,
  attack: 0.002,
  release: 0.08,
};

/**
 * The last safety stage: a waveshaper that is linear below `knee` and
 * curves smoothly into `ceiling`. Nothing can leave it louder than the
 * ceiling, so the output never clips even at maximum volume.
 */
export const CEILING = 0.92;
const KNEE = 0.7;
export function ceilingCurve(points = 4097) {
  const curve = new Float32Array(points);
  const room = CEILING - KNEE;
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1,
      a = Math.abs(x);
    const y = a <= KNEE ? a : KNEE + room * Math.tanh((a - KNEE) / room);
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}

/** Tracks cross-fade over this many seconds on a change. */
export const CROSSFADE_SECONDS = 3;

/** How far voice blips push the music down while someone is talking. */
export const VOICE_DUCK = { amount: 0.45, ms: 260 };

export const dbToGain = (db: number) => Math.pow(10, db / 20);

/** A request to hold a bus down by `amount` (0-1) until `until` (seconds). */
export type Duck = { amount: number; until: number };

/** The duck level (0-1 multiplier) at time `t` given the active ducks. */
export function duckLevel(ducks: Duck[], t: number) {
  let deepest = 0;
  for (const d of ducks) if (d.until > t) deepest = Math.max(deepest, d.amount);
  return 1 - deepest;
}

/**
 * The level changes a bus needs from `now` on: one point now, and one at
 * each moment a duck ends. A short duck never lifts a longer, deeper one.
 */
export function duckSchedule(ducks: Duck[], now: number) {
  const points = [{ at: now, level: duckLevel(ducks, now) }];
  const ends = [...new Set(ducks.map((d) => d.until))]
    .filter((t) => t > now)
    .sort((a, b) => a - b);
  for (const at of ends) {
    const level = duckLevel(ducks, at);
    if (level !== points[points.length - 1].level) points.push({ at, level });
  }
  return points;
}
