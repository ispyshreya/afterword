/**
 * Character voice blips (BUILD_SPEC section 6, "Voices"): one short synth
 * blip per syllable while a transcript types on. Pure data.
 */

export type BlipVoice = {
  wave: OscillatorType;
  /** Base pitch in Hz. */
  base: number;
  /** Random pitch spread per syllable (0.08 = +-8%). */
  jitter: number;
  /** Syllable length in ms. */
  ms: number;
  filter?: { type: BiquadFilterType; freq: number; q?: number };
  /** Breathy noise layered at this level relative to the blip (dB). */
  breathDb?: number;
  /** Extra partials as frequency ratios (a pad-like stack). */
  stack?: number[];
  /** Send to the voice reverb. */
  reverb?: boolean;
  /** Old tape: band-pass 300-3000 Hz with wow and flutter. */
  tape?: boolean;
  /** End pitch as a ratio of the start (a drawl). */
  glide?: number;
  /** Hard-clipped and clipped short. */
  clipped?: boolean;
};

export const blipVoices: Record<string, BlipVoice> = {
  Wren: { wave: "triangle", base: 520, jitter: 0.08, ms: 55 },
  Tess: { wave: "sine", base: 440, jitter: 0.05, ms: 70, breathDb: -24 },
  Marcus: {
    wave: "square",
    base: 180,
    jitter: 0,
    ms: 65,
    filter: { type: "lowpass", freq: 1000 },
  },
  Devan: {
    wave: "sawtooth",
    base: 260,
    jitter: 0.06,
    ms: 42,
    filter: { type: "lowpass", freq: 1400 },
    clipped: true,
  },
  Owen: { wave: "sine", base: 200, jitter: 0.04, ms: 80, glide: 0.93 },
  Kessler: {
    wave: "sine",
    base: 210,
    jitter: 0.03,
    ms: 75,
    stack: [1, 2, 3],
    reverb: true,
  },
  Okafor: { wave: "triangle", base: 380, jitter: 0.04, ms: 75 },
  Reyes: { wave: "sine", base: 240, jitter: 0.05, ms: 75, tape: true },
  // Anyone without a recipe of their own (interviewees, hosts, narrators).
  // A plain, mid-pitched triangle: clearly not the host, never a character.
  Guest: { wave: "triangle", base: 320, jitter: 0.05, ms: 65 },
};
blipVoices.Callie = blipVoices.Tess;

export const blipVoice = (character: string) =>
  blipVoices[character] ?? blipVoices.Wren;

/** Peak level of a blip before the voice bus (dBFS). */
export const BLIP_DB = -12;
