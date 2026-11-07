/**
 * Procedural music (BUILD_SPEC section 6, "Music"). Pure data and pure
 * functions only: the tracks are written as note patterns, and
 * `loopEvents` turns one pass of a track into timed note events. The synth
 * layer (synth.ts) plays those events with Web Audio voices.
 *
 * Every melodic track is at least 16 bars long before it loops, and each
 * pass through the loop is varied (counter-melodies, arpeggios, walking
 * bass, ornaments, humanized timing and velocity).
 */

/** The synth voices the spec names, plus the layers some tracks add. */
export type MusicVoice =
  | "musicBox"
  | "toyPiano"
  | "pad"
  | "sub"
  | "drone"
  | "heart"
  | "riser";

export type NoteEvent = {
  /** Beat offset from the start of this pass through the loop. */
  beat: number;
  /** Length in beats. */
  beats: number;
  midi: number;
  voice: MusicVoice;
  /** 0-1. */
  vel: number;
  /** Extra detune in cents (a falling-apart music box). */
  detune?: number;
  /** A melody note shifted a semitone by the wrong-note rule. */
  wrong?: boolean;
  /** Which bar of the loop the note belongs to. */
  bar: number;
};

export type TrackSpec = {
  /** The track's name (set from its key in `specs`). */
  id: string;
  bpm: number;
  beatsPerBar: number;
  /** Pitch class of the home note (0 = C). */
  tonic: number;
  /** Natural minor rather than major. */
  minor?: boolean;
  /** One string per bar: "E5:1 G5:.5 r:.5 ..." (note:beats). */
  melody: string[];
  /** One chord per melody bar. */
  chords: string[];
  /** The voice that carries the melody. */
  lead: "musicBox" | "toyPiano";
  /** Relative level of each layer (0 = absent). */
  layers: Partial<Record<MusicVoice, number>>;
  /** Melody bars are stretched by this factor (the slow tune in a fast pulse). */
  stretch?: number;
  /** Baseline chance a melody note slips a semitone (before tension). */
  wrongNoteChance: number;
  /** Baseline pad detune in cents (before tension). */
  padDetune: number;
  /** The pad detune drifts slowly up and down. */
  padWobble?: boolean;
  /** Ignores tension: always in tune, never slowed. */
  inTune?: boolean;
  /** Tempo follows tension (false for tracks with a fixed pulse). */
  tempoFollowsTension: boolean;
  /** Vinyl crackle under the music. */
  crackle?: boolean;
  /** The melody falls apart a little more with every bar played. */
  fallsApart?: boolean;
  /** Reverb send (0-1) and tail length in seconds. */
  reverb: { send: number; seconds: number };
  /** Near-silent tracks: one note every `gap` beats from `scale`. */
  generative?: { gap: [number, number]; scale: number[]; notes: number };
  /** Tension the track usually plays at in the game (used by the Sound Test). */
  nominalTension: number;
  /** Overall loudness trim so every track sits at the same level. */
  gain: number;
};

// --- Notation ---------------------------------------------------------------

const PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** "C#5" -> 73. */
export function noteToMidi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note ${name}`);
  const acc = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + PC[m[1]] + acc;
}

export type BarNote = { midi: number | null; beat: number; beats: number };

/** "E5:1 r:.5 G5:.5" -> notes with beat offsets inside the bar. */
export function parseBar(bar: string): BarNote[] {
  let beat = 0;
  return bar
    .trim()
    .split(/\s+/)
    .map((token) => {
      const [name, len] = token.split(":");
      const beats = Number(len);
      if (!(beats > 0)) throw new Error(`Bad length in ${token}`);
      const note = {
        midi: name === "r" ? null : noteToMidi(name),
        beat,
        beats,
      };
      beat += beats;
      return note;
    });
}

export const barLength = (bar: string) =>
  parseBar(bar).reduce((sum, n) => sum + n.beats, 0);

const QUALITY: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  add9: [0, 4, 7, 14],
};

/** "Bbmaj7", "Dm/C", "Gsus4" -> root, bass and chord-tone pitch classes. */
export function parseChord(symbol: string) {
  const m =
    /^([A-G])(#|b)?(maj7|m7|m|7|sus2|sus4|dim|add9)?(?:\/([A-G])(#|b)?)?$/.exec(
      symbol,
    );
  if (!m) throw new Error(`Bad chord ${symbol}`);
  const pc = (letter: string, acc?: string) =>
    (PC[letter] + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + 12) % 12;
  const root = pc(m[1], m[2]);
  return {
    root,
    bass: m[4] ? pc(m[4], m[5]) : root,
    tones: QUALITY[m[3] ?? ""].map((i) => root + i),
  };
}

// --- Tracks -----------------------------------------------------------------

/** The warm desktop tune. Its last bar never comes home. */
const LOW_TIDE_MELODY = [
  "A4:1 C5:1 F5:1.5 E5:.5",
  "E5:1 C5:1 A4:2",
  "D5:1 F5:1 A5:1.5 G5:.5",
  "G5:2 E5:1 C5:1",
  "A4:1 C5:1 F5:1 G5:1",
  "A5:1.5 G5:.5 F5:1 D5:1",
  "D5:1 F5:1 Bb4:1 D5:1",
  "C5:3 r:1",
  "D5:1 F5:1 A5:1.5 F5:.5",
  "E5:1 C5:1 A4:1 C5:1",
  "D5:1 F5:1 A5:1 C6:1",
  "C6:1.5 A5:.5 F5:2",
  "G5:1 F5:1 D5:1 Bb4:1",
  "D5:1.5 F5:.5 Bb5:2",
  "A5:1 G5:1 F5:1 C5:1",
  "E5:1 G5:1 G5:2",
];
const LOW_TIDE_CHORDS = [
  "F",
  "Am7",
  "Bbmaj7",
  "C",
  "F",
  "Dm7",
  "Gm7",
  "C",
  "Dm",
  "Am",
  "Bbmaj7",
  "F/A",
  "Gm7",
  "Bb",
  "Csus4",
  "C",
];

const specs = {
  "Gentle Goodbye": {
    bpm: 84,
    beatsPerBar: 4,
    tonic: 0,
    lead: "musicBox",
    melody: [
      "E5:1 G5:1 C6:1.5 B5:.5",
      "D6:2 B5:1 G5:1",
      "C6:1 E6:1 A5:2",
      "F5:1 A5:1 C6:1 A5:1",
      "G5:1.5 E5:.5 C5:1 E5:1",
      "G5:1 B5:1 E6:2",
      "D6:1 C6:1 A5:1 F5:1",
      "G5:3 r:1",
      "E5:1 G5:1 C6:1.5 D6:.5",
      "D6:1 B5:1 G5:1 B5:1",
      "C6:2 A5:1 E5:1",
      "G5:1 B5:1 E6:1.5 D6:.5",
      "C6:1 A5:1 F5:1 A5:1",
      "G5:1 E5:1 C6:2",
      "F5:1 A5:1 D6:1 C6:1",
      "B5:2 G5:1 r:1",
    ],
    chords: [
      "C",
      "G/B",
      "Am",
      "F",
      "C",
      "Em",
      "F",
      "G",
      "C",
      "G/B",
      "Am",
      "Em",
      "F",
      "C/E",
      "Dm7",
      "G",
    ],
    layers: { musicBox: 1, pad: 0.55, sub: 0.5 },
    wrongNoteChance: 0,
    padDetune: 4,
    tempoFollowsTension: true,
    reverb: { send: 0.25, seconds: 2.2 },
    nominalTension: 0,
    gain: 0.9,
  },
  "Low Tide": {
    bpm: 72,
    beatsPerBar: 4,
    tonic: 5,
    lead: "toyPiano",
    melody: LOW_TIDE_MELODY,
    chords: LOW_TIDE_CHORDS,
    layers: { toyPiano: 1, pad: 0.6, sub: 0.55, musicBox: 0.35 },
    wrongNoteChance: 0,
    padDetune: 6,
    tempoFollowsTension: true,
    crackle: true,
    reverb: { send: 0.2, seconds: 1.8 },
    nominalTension: 0,
    gain: 1,
  },
  Undertow: {
    bpm: 66,
    beatsPerBar: 3,
    tonic: 2,
    minor: true,
    lead: "musicBox",
    melody: [
      "D5:1 F5:1 A5:1",
      "G5:1.5 F5:.5 E5:1",
      "D5:1 F5:1 Bb5:1",
      "A5:2 C#5:1",
      "D5:1 A5:1 F5:1",
      "G5:1 Bb5:1 D6:1",
      "C#6:1.5 A5:.5 G5:1",
      "F5:2 r:1",
      "A5:1 C6:1 F5:1",
      "G5:1 E5:1 C5:1",
      "D5:1 F5:1 Bb5:1",
      "Bb5:1.5 A5:.5 G5:1",
      "F5:1 E5:1 D5:1",
      "D5:1 F5:1 Bb4:1",
      "Bb4:1 G4:1 E5:1",
      "C#5:2 E5:1",
    ],
    chords: [
      "Dm",
      "Dm/C",
      "Bb",
      "A",
      "Dm",
      "Gm",
      "A7",
      "Dm",
      "F",
      "C",
      "Bb",
      "Gm",
      "Dm/A",
      "Bb",
      "Edim",
      "A",
    ],
    layers: { musicBox: 1, pad: 0.6, sub: 0.6 },
    wrongNoteChance: 1 / 12,
    padDetune: 8,
    tempoFollowsTension: true,
    reverb: { send: 0.35, seconds: 2.8 },
    nominalTension: 0.6,
    gain: 1,
  },
  Executor: {
    bpm: 58,
    beatsPerBar: 4,
    tonic: 2,
    minor: true,
    lead: "musicBox",
    melody: [
      "r:2 A5:2",
      "r:1 F5:1 r:2",
      "r:2 G5:1 Eb5:1",
      "D5:4",
      "r:4",
      "r:1 Bb5:1 A5:2",
      "r:2 G5:2",
      "r:4",
      "F5:2 r:2",
      "r:1 D5:1 Bb4:2",
      "r:2 Eb5:1 G5:1",
      "Bb5:3 r:1",
      "r:4",
      "A5:1 G5:1 r:2",
      "r:1 Eb5:3",
      "r:2 D5:2",
    ],
    chords: [
      "Dm",
      "Dm",
      "Eb/D",
      "Dm",
      "Gm/D",
      "Gm/D",
      "Eb/D",
      "Dm",
      "Bb/D",
      "Bb/D",
      "Eb/D",
      "Eb/D",
      "Gm/D",
      "Gm/D",
      "Eb/D",
      "Dm",
    ],
    layers: { musicBox: 0.9, pad: 0.55, drone: 0.8 },
    wrongNoteChance: 0,
    padDetune: 18,
    padWobble: true,
    tempoFollowsTension: true,
    reverb: { send: 0.45, seconds: 3.5 },
    nominalTension: 0.8,
    gain: 1,
  },
  TIDEPOOL: {
    bpm: 60,
    beatsPerBar: 4,
    tonic: 2,
    lead: "musicBox",
    melody: [],
    chords: [],
    layers: { musicBox: 0.8 },
    wrongNoteChance: 0,
    padDetune: 0,
    tempoFollowsTension: false,
    reverb: { send: 0.8, seconds: 6 },
    // D minor pentatonic across two octaves.
    generative: {
      gap: [4, 7],
      scale: [74, 77, 79, 81, 84, 86, 89, 91, 93],
      notes: 12,
    },
    nominalTension: 1,
    gain: 1,
  },
  Wipe: {
    bpm: 120,
    beatsPerBar: 4,
    tonic: 5,
    lead: "musicBox",
    melody: LOW_TIDE_MELODY,
    chords: LOW_TIDE_CHORDS,
    stretch: 2,
    layers: { musicBox: 0.9, sub: 0.75, heart: 0.8, riser: 0.5 },
    wrongNoteChance: 0.05,
    padDetune: 0,
    tempoFollowsTension: false,
    fallsApart: true,
    reverb: { send: 0.25, seconds: 2 },
    nominalTension: 1,
    gain: 0.85,
  },
  "The Lantern": {
    bpm: 56,
    beatsPerBar: 4,
    tonic: 5,
    lead: "musicBox",
    // The same tune, which this time comes home.
    melody: [
      ...LOW_TIDE_MELODY.slice(0, 15),
      "E5:1 G5:1 E5:1 C5:1",
      "F5:4",
      "r:4",
    ],
    chords: [...LOW_TIDE_CHORDS.slice(0, 15), "C7", "F", "Fadd9"],
    layers: { musicBox: 1, pad: 0.65, sub: 0.45 },
    wrongNoteChance: 0,
    padDetune: 3,
    inTune: true,
    tempoFollowsTension: false,
    reverb: { send: 0.35, seconds: 3 },
    nominalTension: 1,
    gain: 0.95,
  },
} satisfies Record<string, Omit<TrackSpec, "id">>;

export type TrackId = keyof typeof specs;

/** Every track, by name. */
export const trackSpecs = Object.fromEntries(
  Object.entries(specs).map(([id, spec]) => [id, { ...spec, id }]),
) as Record<TrackId, TrackSpec>;

/** The tracks in the spec's order. */
export const trackList: TrackSpec[] = Object.values(trackSpecs);

// --- Tension ----------------------------------------------------------------

/**
 * BUILD_SPEC: tension maps to pad detune (0 -> 25 cents), low-pass cutoff
 * (2.2 kHz -> 700 Hz), chance of a wrong note (0 -> 1/8) and tempo
 * (x1.0 -> x0.85).
 */
export function tensionParams(tension: number) {
  const t = Math.min(1, Math.max(0, tension));
  return {
    padDetune: 25 * t,
    cutoff: 2200 * Math.pow(700 / 2200, t),
    wrongChance: t / 8,
    tempo: 1 - 0.15 * t,
  };
}

/** What a track actually plays with at a given tension. */
export function trackParams(spec: TrackSpec, tension: number) {
  const p = tensionParams(spec.inTune ? 0 : tension);
  return {
    padDetune: spec.inTune
      ? spec.padDetune
      : Math.max(spec.padDetune, p.padDetune),
    cutoff: p.cutoff,
    wrongChance: spec.inTune
      ? 0
      : Math.max(spec.wrongNoteChance, p.wrongChance),
    tempo: spec.tempoFollowsTension ? p.tempo : 1,
  };
}

/** Bars in one pass of the loop. */
export const loopBars = (spec: TrackSpec) =>
  spec.melody.length * (spec.stretch ?? 1);

/** Beats in one pass of the loop (generative tracks: their note gaps). */
export function loopBeats(spec: TrackSpec, events?: NoteEvent[]) {
  if (spec.generative) {
    const last = events?.[events.length - 1];
    return last ? last.beat + spec.generative.gap[0] : spec.generative.gap[1];
  }
  return loopBars(spec) * spec.beatsPerBar;
}

export const secondsPerBeat = (spec: TrackSpec, tension: number) =>
  60 / (spec.bpm * trackParams(spec, tension).tempo);

/** Length of one pass in seconds at a given tension (melodic tracks). */
export const loopSeconds = (spec: TrackSpec, tension: number) =>
  loopBeats(spec) * secondsPerBeat(spec, tension);

/** How far the falling-apart track has fallen by this bar (0-1). */
export const WIPE_DECAY_LOOPS = 4.5;
export function decayAt(spec: TrackSpec, loop: number, bar: number) {
  if (!spec.fallsApart) return 0;
  const bars = loopBars(spec);
  return Math.min(1, (loop * bars + bar) / (bars * WIPE_DECAY_LOOPS));
}

// --- Event generation ---------------------------------------------------------

/** Small deterministic generator so a given loop pass is reproducible. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hashString = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

/** Pitch classes of the track's key (major or natural minor on the tonic). */
function scaleOf(spec: TrackSpec) {
  const steps = spec.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  return steps.map((s) => (s + spec.tonic) % 12);
}

/** The next scale tone above `midi`. */
function stepUp(spec: TrackSpec, midi: number) {
  const scale = scaleOf(spec);
  for (let m = midi + 1; m < midi + 13; m++)
    if (scale.includes(m % 12)) return m;
  return midi + 2;
}

/** Place a pitch class in the octave starting at `low`. */
const inOctave = (pc: number, low: number) =>
  low + ((((pc - low) % 12) + 12) % 12);

/** Number of distinct loop variations before the pattern of variations repeats. */
export const VARIATIONS = 4;

/**
 * One pass through a track's loop as note events (beats relative to the
 * pass). `loop` picks the variation and seeds the humanizing.
 */
export function loopEvents(
  spec: TrackSpec,
  loop: number,
  tension: number,
): NoteEvent[] {
  const rng = mulberry32(hashString(spec.id) ^ Math.imul(loop + 1, 2654435761));
  const params = trackParams(spec, tension);
  const events: NoteEvent[] = [];
  const human = () => 0.88 + rng() * 0.2;
  const push = (e: NoteEvent) => events.push(e);

  if (spec.generative) {
    const { gap, scale, notes } = spec.generative;
    let beat = rng() * 1.5;
    for (let i = 0; i < notes; i++) {
      push({
        beat,
        beats: 3,
        midi: scale[Math.floor(rng() * scale.length)],
        voice: spec.lead,
        vel: 0.55 + rng() * 0.35,
        bar: Math.floor(beat / spec.beatsPerBar),
      });
      beat += gap[0] + rng() * (gap[1] - gap[0]);
    }
    return events;
  }

  const v = loop % VARIATIONS;
  const stretch = spec.stretch ?? 1;
  const span = spec.beatsPerBar * stretch;
  const layers = spec.layers;

  spec.melody.forEach((barText, i) => {
    const start = i * span;
    const bar = i * stretch;
    const chord = parseChord(spec.chords[i]);
    const decay = decayAt(spec, loop, bar);

    // Melody.
    for (const n of parseBar(barText)) {
      if (n.midi === null) continue;
      const beat = start + n.beat * stretch,
        beats = n.beats * stretch;
      if (spec.fallsApart && rng() < 0.35 * decay) continue;
      let midi = n.midi,
        wrong = false;
      if (rng() < params.wrongChance + 0.4 * decay) {
        midi += rng() < 0.5 ? -1 : 1;
        wrong = true;
      }
      const detune = spec.fallsApart
        ? (rng() < 0.5 ? -1 : 1) * (10 + 50 * decay * rng())
        : undefined;
      const late = (rng() - 0.5) * 0.03;
      push({
        beat: Math.max(0, beat + late),
        beats,
        midi,
        voice: spec.lead,
        vel: (layers[spec.lead] ?? 1) * human(),
        bar,
        ...(wrong ? { wrong } : {}),
        ...(detune !== undefined ? { detune } : {}),
      });
      // Variation 1: a quiet music-box echo an octave up on the longer notes.
      if (v === 1 && n.beats >= 1)
        push({
          beat: beat + 0.5 * stretch,
          beats: Math.min(beats, 1.5),
          midi: midi + 12,
          voice: spec.lead === "musicBox" ? "toyPiano" : "musicBox",
          vel: 0.3 * human(),
          bar,
          ...(detune !== undefined ? { detune } : {}),
        });
      // Variation 3: a neighbor-note turn on held notes.
      if (v === 3 && n.beats >= 2)
        push({
          beat: beat + beats - 0.5 * stretch,
          beats: 0.5 * stretch,
          midi: stepUp(spec, midi),
          voice: spec.lead,
          vel: 0.4 * human(),
          bar,
        });
    }

    // Pad: the chord held for the bar (variation 2 lets it in late).
    if (layers.pad && !(v === 2 && i < 4)) {
      const low = v === 3 ? 57 : 53;
      chord.tones.forEach((pc, k) =>
        push({
          beat: start,
          beats: span,
          midi: inOctave(pc, low) + (k > 2 ? 12 : 0),
          voice: "pad",
          vel: layers.pad! * (0.85 + rng() * 0.1),
          bar,
        }),
      );
    }

    // Variation 2: a soft arpeggio of the chord tones in eighth notes.
    if (v === 2 && i >= 4 && !spec.fallsApart && layers.pad) {
      const tones = chord.tones.map((pc) => inOctave(pc, 69));
      for (let b = 0; b < span; b += 1)
        if (rng() < 0.7)
          push({
            beat: start + b + 0.5,
            beats: 0.5,
            midi: tones[Math.floor(b) % tones.length],
            voice: spec.lead === "musicBox" ? "toyPiano" : "musicBox",
            vel: 0.22 * human(),
            bar,
          });
    }

    // Sub bass.
    if (layers.sub) {
      const root = inOctave(chord.bass, 36),
        fifth = inOctave(chord.root + 7, 36);
      if (spec.fallsApart) {
        // A pulse on every beat.
        for (let b = 0; b < span; b++)
          push({
            beat: start + b,
            beats: 0.6,
            midi: b % 4 === 3 && v % 2 ? fifth : root,
            voice: "sub",
            vel: layers.sub * (b % 2 ? 0.7 : 1) * human(),
            bar: bar + Math.floor(b / spec.beatsPerBar),
          });
      } else {
        const pattern: [number, number][] =
          v === 0
            ? [[0, root]]
            : v === 1
              ? [
                  [0, root],
                  [span / 2, fifth],
                ]
              : v === 2
                ? [[0, root]]
                : [
                    [0, root],
                    [span / 2, fifth],
                    [span - 1, root + 12],
                  ];
        pattern.forEach(([b, midi], k) =>
          push({
            beat: start + b,
            beats: k === pattern.length - 1 ? span - b : pattern[k + 1][0] - b,
            midi,
            voice: "sub",
            vel: layers.sub! * human(),
            bar,
          }),
        );
      }
    }

    // Executor's low drone, re-struck every two bars.
    if (layers.drone && i % 2 === 0)
      push({
        beat: start,
        beats: span * 2,
        midi: inOctave(spec.tonic, 38),
        voice: "drone",
        vel: layers.drone * (0.9 + rng() * 0.1),
        bar,
      });

    // Wipe: a heartbeat under the pulse, and a filtered noise rise every 8 bars.
    if (layers.heart)
      for (let b = 0; b < span; b += 2)
        push({
          beat: start + b,
          beats: 0.5,
          midi: 0,
          voice: "heart",
          vel: layers.heart * (0.9 + 0.1 * decay),
          bar,
        });
    if (layers.riser && bar % 8 === 0)
      push({
        beat: start,
        beats: 8 * spec.beatsPerBar,
        midi: 0,
        voice: "riser",
        vel: layers.riser * (0.6 + 0.4 * decay),
        bar,
      });
  });
  return events.sort((a, b) => a.beat - b.beat);
}

/** The order the Sound Test numbers the tracks ("Track 1" ... "Track 7"). */
export const soundTestTracks = Object.keys(specs) as TrackId[];
