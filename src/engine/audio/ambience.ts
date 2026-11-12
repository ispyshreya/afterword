/**
 * Ambience (BUILD_SPEC section 6, "Ambience"): five layers whose presence
 * and intensity follow the corruption level. Pure data; synth.ts plays it.
 */

export type AmbienceLayer = "room" | "fan" | "birds" | "rain" | "foghorn";

/** Sound Test order: "Ambience A" ... "Ambience E". */
export const ambienceLayers: AmbienceLayer[] = [
  "room",
  "fan",
  "birds",
  "rain",
  "foghorn",
];

export type AmbienceMix = {
  /** Brown noise, low-passed at 300 Hz, -38 dB, always on. */
  room: number;
  /** Quiet band-passed noise at 220 Hz with slow random modulation. */
  fan: number;
  /** Seconds between chirps [min, max], or null when there are no birds. */
  birds: [number, number] | null;
  /** 0-1 rain intensity (pink noise + droplet ticks). */
  rain: number;
  /** Seconds between foghorn swells [min, max], or null. */
  foghorn: [number, number] | null;
};

export const ROOM_TONE_DB = -38;
export const ROOM_TONE_CUTOFF = 300;
export const FAN_HZ = 220;
export const FOGHORN_HZ = 98;
export const RAIN_HIGHPASS = 1000;
export const BIRD_SWEEP: [number, number] = [3000, 5000];

/** How much harder the fan works while the laptop is being watched. */
export const WATCHED_FAN_BOOST = 0.9;

/**
 * Which layers play, and how strongly, at a corruption level (0-5). While
 * the laptop is watched (engine/systems/watch.ts) the fan hum rises.
 */
export function ambienceMix(level: number, watched = false): AmbienceMix {
  const l = Math.max(0, Math.min(5, Math.round(level)));
  return {
    room: 1,
    // The fan works a little harder as the laptop does.
    fan: 0.8 + 0.08 * l + (watched ? WATCHED_FAN_BOOST : 0),
    // Morning birds at levels 0-1, fewer at 1.
    birds: l === 0 ? [5, 12] : l === 1 ? [10, 24] : null,
    // Rain from level 3, heavier with each level.
    rain: l >= 3 ? (l - 2) / 3 : 0,
    // A distant foghorn at 4-5, every 60-90 s.
    foghorn: l >= 4 ? [60, 90] : null,
  };
}

/** One layer on its own, as the Sound Test plays it. */
export function soloMix(layer: AmbienceLayer): AmbienceMix {
  return {
    room: layer === "room" ? 1 : 0,
    fan: layer === "fan" ? 1 : 0,
    birds: layer === "birds" ? [4, 9] : null,
    rain: layer === "rain" ? 1 : 0,
    foghorn: layer === "foghorn" ? [60, 90] : null,
  };
}

/** Droplet ticks per second at a rain intensity. */
export const dropletsPerSecond = (rain: number) =>
  rain > 0 ? 3 + 14 * rain : 0;
