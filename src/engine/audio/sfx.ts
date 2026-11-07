/**
 * UI and SFX synthesis recipes (BUILD_SPEC section 6, "UI and SFX"). Each
 * recipe is plain data: a list of tone and noise layers that synth.ts
 * renders. Randomized recipes take a random source so tests can pin them.
 */

export type FilterSpec = {
  type: BiquadFilterType;
  freq: number;
  q?: number;
  /** Sweep the cutoff to this frequency over the layer. */
  to?: number;
};

export type ToneLayer = {
  kind: "tone";
  wave: OscillatorType;
  /** Start and end frequency in Hz. */
  from: number;
  to: number;
  /** Seconds. */
  dur: number;
  /** Onset in seconds after the sound starts. */
  at?: number;
  /** Peak level in dBFS (before bus gains). */
  db: number;
  /** Add a 2nd harmonic this many dB below the fundamental (music-box timbre). */
  harmonic2Db?: number;
  filter?: FilterSpec;
  /** Amplitude tremolo. */
  tremolo?: { rate: number; depth: number };
  /** Cents. */
  detune?: number;
  /** -1 (left) to 1 (right). */
  pan?: number;
  /** Seconds to reach the peak (default 4 ms). */
  attack?: number;
};

export type NoiseLayer = {
  kind: "noise";
  color: "white" | "pink" | "brown";
  dur: number;
  at?: number;
  db: number;
  filter: FilterSpec;
  /** Quantize to this many bits (a bit-crusher). */
  crush?: number;
  pan?: number;
  /** "decay": loud then fading (default); "swell": the reverse. */
  shape?: "decay" | "swell" | "flat";
};

export type Layer = ToneLayer | NoiseLayer;
export type SfxBus = "ui" | "sfx";
export type Recipe = {
  bus: SfxBus;
  layers: Layer[];
  /** Ignore repeats closer together than this (ms). */
  throttleMs?: number;
};
export type SfxParams = { progress?: number };
export type RecipeFn = (rng: () => number, params?: SfxParams) => Recipe;

const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** One music-box note: sine plus a soft 2nd harmonic at -12 dB. */
const box = (freq: number, at: number, dur: number, db: number): ToneLayer => ({
  kind: "tone",
  wave: "sine",
  from: freq,
  to: freq,
  dur,
  at,
  db,
  harmonic2Db: -12,
  attack: 0.003,
});

const tone = (
  wave: OscillatorType,
  from: number,
  to: number,
  dur: number,
  db: number,
  extra: Partial<ToneLayer> = {},
): ToneLayer => ({ kind: "tone", wave, from, to, dur, db, ...extra });

const noise = (
  dur: number,
  db: number,
  filter: FilterSpec,
  extra: Partial<NoiseLayer> = {},
): NoiseLayer => ({ kind: "noise", color: "white", dur, db, filter, ...extra });

const between = (rng: () => number, a: number, b: number) =>
  a + rng() * (b - a);

/** A paper crumple: three short noise bursts with random band-pass. */
function crumple(rng: () => number) {
  const bursts: NoiseLayer[] = [];
  let at = 0;
  for (let i = 0; i < 3; i++) {
    const dur = between(rng, 0.035, 0.07);
    bursts.push(
      noise(
        dur,
        -20,
        { type: "bandpass", freq: between(rng, 800, 3800), q: 1.4 },
        { at },
      ),
    );
    at += dur + between(rng, 0.015, 0.04);
  }
  return bursts;
}

/** Every sound in the spec's table, by the name the game calls it. */
export const recipes: Record<string, RecipeFn> = {
  /** Click: sine 1200 Hz, 18 ms, fast exponential decay, -18 dB. */
  click: () => ({ bus: "ui", layers: [tone("sine", 1200, 1200, 0.018, -18)] }),
  /** Double-click open: two sine blips 880 -> 1320 Hz, 30 ms each, 25 ms apart. */
  doubleClick: () => ({
    bus: "ui",
    layers: [
      tone("sine", 880, 880, 0.03, -18),
      tone("sine", 1320, 1320, 0.03, -18, { at: 0.055 }),
    ],
  }),
  /** Window open: rising triangle glide 520 -> 780 Hz over 90 ms + noise puff (band-pass 3 kHz). */
  open: () => ({
    bus: "ui",
    layers: [
      tone("triangle", 520, 780, 0.09, -16),
      noise(0.06, -28, { type: "bandpass", freq: 3000, q: 1.2 }),
    ],
  }),
  /** Window close: falling glide 700 -> 420 Hz over 80 ms. */
  close: () => ({ bus: "ui", layers: [tone("triangle", 700, 420, 0.08, -17)] }),
  /** Minimize: a short descending three-note music-box arpeggio. */
  minimize: () => ({
    bus: "ui",
    layers: [
      box(midiHz(91), 0, 0.22, -20),
      box(midiHz(88), 0.05, 0.22, -20),
      box(midiHz(84), 0.1, 0.3, -20),
    ],
  }),
  /** Hover: very quiet 2400 Hz tick, 8 ms, -30 dB, at most one per 60 ms. */
  hover: () => ({
    bus: "ui",
    throttleMs: 60,
    layers: [tone("sine", 2400, 2400, 0.008, -30)],
  }),
  /** Error dialog: two square-wave notes, low-passed at 1.8 kHz, a minor second apart. */
  error: () => ({
    bus: "sfx",
    layers: [
      tone("square", midiHz(64), midiHz(64), 0.12, -24, {
        filter: { type: "lowpass", freq: 1800 },
      }),
      tone("square", midiHz(65), midiHz(65), 0.16, -24, {
        at: 0.13,
        filter: { type: "lowpass", freq: 1800 },
      }),
    ],
  }),
  /** Notification: music-box chime C6, E6, G6, 60 ms apart, 0.8 s decay. */
  notification: () => ({
    bus: "sfx",
    layers: [84, 88, 91].map((m, i) => box(midiHz(m), i * 0.06, 0.8, -22)),
  }),
  /** Chat message in: soft bloop, sine 660 Hz dropping to 520 Hz, 70 ms. */
  chat: () => ({ bus: "sfx", layers: [tone("sine", 660, 520, 0.07, -16)] }),
  /** Chat message out: the same, up a fourth. */
  out: () => ({
    bus: "sfx",
    layers: [tone("sine", 660 * (4 / 3), 520 * (4 / 3), 0.07, -18)],
  }),
  /** One click of the typing indicator (played 8-12 times a second). */
  typing: (rng) => ({
    bus: "sfx",
    layers: [
      noise(between(rng, 0.006, 0.012), -34, {
        type: "bandpass",
        freq: between(rng, 2500, 5000),
        q: 2,
      }),
    ],
  }),
  /** Evidence pinned: paper rustle (high-passed noise) + pin "tck". */
  pin: () => ({
    bus: "sfx",
    layers: [
      noise(0.14, -24, { type: "highpass", freq: 2000 }, { shape: "swell" }),
      noise(0.012, -18, { type: "bandpass", freq: 4500, q: 3 }, { at: 0.13 }),
      tone("sine", 2600, 2200, 0.014, -22, { at: 0.13 }),
    ],
  }),
  /** Deduction correct: four ascending music-box notes + a soft stamp thump (sine 90 Hz, 80 ms). */
  solved: () => ({
    bus: "sfx",
    layers: [
      ...[84, 88, 91, 96].map((m, i) => box(midiHz(m), i * 0.07, 0.7, -21)),
      tone("sine", 90, 90, 0.08, -12, { at: 0.3 }),
    ],
  }),
  /** Deduction wrong: low soft buzz, sawtooth 110 Hz low-passed at 600 Hz, 160 ms. */
  wrong: () => ({
    bus: "sfx",
    layers: [
      tone("sawtooth", 110, 110, 0.16, -18, {
        filter: { type: "lowpass", freq: 600 },
        attack: 0.01,
      }),
    ],
  }),
  /** Tool unlocked: sparkly arpeggio over two octaves + shimmer (detuned sines with tremolo). */
  unlock: () => ({
    bus: "sfx",
    layers: [
      ...[72, 76, 79, 84, 88, 91, 96].map((m, i) =>
        box(midiHz(m), i * 0.045, 0.5, -23),
      ),
      ...[-7, 0, 7].map((cents) =>
        tone("sine", midiHz(96), midiHz(96), 0.9, -30, {
          at: 0.3,
          detune: cents,
          tremolo: { rate: 9, depth: 0.6 },
          attack: 0.08,
        }),
      ),
    ],
  }),
  /** File deleted: paper crumple, three short noise bursts with random band-pass. */
  deleted: (rng) => ({ bus: "sfx", layers: crumple(rng) }),
  /** File recovered: the crumple reversed, then a chime. */
  recovered: (rng) => {
    const bursts = crumple(rng);
    const end = Math.max(...bursts.map((b) => (b.at ?? 0) + b.dur));
    return {
      bus: "sfx",
      layers: [
        ...bursts.map((b) => ({
          ...b,
          at: end - (b.at ?? 0) - b.dur,
          shape: "swell" as const,
        })),
        box(midiHz(91), end + 0.02, 0.6, -20),
        box(midiHz(96), end + 0.08, 0.7, -22),
      ],
    };
  },
  /** Door unlock: low thud (sine 70 Hz, 60 ms) + metallic click (noise 4 kHz, 15 ms) + servo whirr (saw 180 -> 140 Hz, 300 ms, low-passed). */
  door: () => ({
    bus: "sfx",
    layers: [
      tone("sine", 70, 70, 0.06, -12),
      noise(0.015, -16, { type: "bandpass", freq: 4000, q: 4 }, { at: 0.04 }),
      tone("sawtooth", 180, 140, 0.3, -26, {
        at: 0.07,
        filter: { type: "lowpass", freq: 700 },
        attack: 0.03,
      }),
    ],
  }),
  /** Heartbeat: two thumps, sine 55 Hz and 50 Hz, 90 ms apart. */
  heartbeat: () => ({
    bus: "sfx",
    layers: [
      tone("sine", 55, 55, 0.1, -12, { attack: 0.006 }),
      tone("sine", 50, 50, 0.1, -14, { at: 0.09, attack: 0.006 }),
    ],
  }),
  /** ECG beep: sine 1000 Hz, 60 ms. */
  beep: () => ({ bus: "sfx", layers: [tone("sine", 1000, 1000, 0.06, -24)] }),
  /** Webcam LED blink: nearly inaudible high tick (6 kHz, 5 ms, -36 dB). */
  led: () => ({ bus: "sfx", layers: [tone("sine", 6000, 6000, 0.005, -36)] }),
  /** Glitch burst: bit-crushed noise + random square blips, panned randomly, 120-300 ms. */
  glitch: (rng) => {
    const dur = between(rng, 0.12, 0.3);
    const blips: ToneLayer[] = [];
    const count = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < count; i++) {
      const f = between(rng, 180, 2200);
      blips.push(
        tone(
          "square",
          f,
          f * between(rng, 0.7, 1.3),
          between(rng, 0.015, 0.04),
          -28,
          {
            at: rng() * (dur - 0.04),
            pan: between(rng, -1, 1),
            attack: 0.001,
          },
        ),
      );
    }
    return {
      bus: "sfx",
      layers: [
        noise(
          dur,
          -24,
          { type: "lowpass", freq: 6000 },
          {
            crush: 3,
            pan: between(rng, -1, 1),
            shape: "flat",
          },
        ),
        ...blips,
      ],
    };
  },
  /** Console lockdown, per tile: low "chunk" (filtered noise + 120 Hz sine) + a descending tone. */
  lockdown: () => ({
    bus: "sfx",
    layers: [
      noise(0.08, -18, { type: "lowpass", freq: 500 }),
      tone("sine", 120, 120, 0.1, -14),
      tone("triangle", 620, 310, 0.25, -24, { at: 0.06 }),
    ],
  }),
  /** Wipe tick: a dry digital tick whose pitch lowers across the countdown. */
  wipe: (_rng, params) => {
    const f = wipeTickHz(params?.progress ?? 0);
    return {
      bus: "sfx",
      layers: [tone("square", f, f, 0.012, -24, { attack: 0.001 })],
    };
  },
  /** Set piece 7: one soft music-box bell, the only sound at that moment. */
  chime: () => ({ bus: "sfx", layers: [box(midiHz(91), 0, 1.6, -22)] }),
  /** The SOLVED stamp landing. */
  thunk: () => ({
    bus: "sfx",
    layers: [
      tone("sine", 95, 48, 0.2, -12, { attack: 0.002 }),
      noise(0.04, -22, { type: "lowpass", freq: 600 }),
    ],
  }),
  /** A tool tile turning over. */
  flip: () => ({ bus: "ui", layers: [tone("triangle", 700, 1400, 0.12, -22)] }),
  /** A wrong key on the shell lock: one soft music-box note. */
  keyMiss: () => ({ bus: "sfx", layers: [box(midiHz(81), 0, 0.9, -22)] }),
  /** A volume mounting: a music-box cadence that comes home. */
  resolve: () => ({
    bus: "sfx",
    layers: [
      box(midiHz(86), 0, 0.5, -20),
      box(midiHz(83), 0.12, 0.5, -20),
      box(midiHz(79), 0.24, 0.5, -20),
      box(midiHz(84), 0.42, 1.4, -18),
      box(midiHz(72), 0.42, 1.4, -24),
    ],
  }),
};

/** Wipe tick pitch: 1800 Hz at the start down to 600 Hz at the end. */
export const wipeTickHz = (progress: number) =>
  1800 * Math.pow(600 / 1800, Math.min(1, Math.max(0, progress)));

/** The spec's table, in its order, mapped to recipe names. */
export const specSfxTable: [string, string][] = [
  ["Click", "click"],
  ["Double-click open", "doubleClick"],
  ["Window open", "open"],
  ["Window close", "close"],
  ["Minimize", "minimize"],
  ["Hover", "hover"],
  ["Error dialog", "error"],
  ["Notification", "notification"],
  ["Chat message in", "chat"],
  ["Chat message out", "out"],
  ["Typing", "typing"],
  ["Evidence pinned", "pin"],
  ["Deduction correct", "solved"],
  ["Deduction wrong", "wrong"],
  ["Tool unlocked", "unlock"],
  ["File deleted", "deleted"],
  ["File recovered", "recovered"],
  ["Door unlock", "door"],
  ["Heartbeat", "heartbeat"],
  ["ECG beep", "beep"],
  ["Webcam LED blink", "led"],
  ["Glitch burst", "glitch"],
  ["Console lockdown", "lockdown"],
  ["Wipe tick", "wipe"],
];

/** Order the Sound Test plays the "UI sounds" sequence in. */
export const soundTestSfx = [
  ...specSfxTable.map(([, id]) => id),
  "chime",
  "thunk",
  "flip",
  "keyMiss",
  "resolve",
];

export const dbToGain = (db: number) => Math.pow(10, db / 20);
