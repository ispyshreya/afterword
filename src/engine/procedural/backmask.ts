import { seededRandom } from "./random";

/**
 * A recording made to be heard another way (content/recovered.ts, Chapter 3).
 * A voice-like sound is synthesised in code: syllables that start sharply and
 * fade (as speech does), on a low, gently falling pitch. It is then "sped up"
 * (written at half the sample rate it is played at, so it runs twice as fast
 * and an octave high) and reversed. Played as recorded it squeaks and every
 * syllable swells and cuts off; reversed at half speed it is a voice again.
 *
 * The analysis below listens the same way a person does: are syllables
 * sharp at the front and soft at the back, and is the pitch where a speaking
 * voice sits? tests/backmask.test.ts holds that only reversed + 0.5x passes.
 */

export const SAMPLE_RATE = 48000;
/** How fast the voice was sped up before it was flipped. */
export const SPEED_UP = 2;

/** One syllable as spoken: length in seconds, pitch, vowel colour. */
type Syllable = { start: number; dur: number; f0: number; f1: number; f2: number };

/** The spoken voice's syllable plan over `seconds` (words, pauses, phrases). */
function plan(seconds: number, seed: string): Syllable[] {
  const rnd = seededRandom(seed),
    out: Syllable[] = [];
  let t = 0.35,
    phrase = 0;
  while (t < seconds - 0.6) {
    // A phrase of a few words, its pitch falling towards the end.
    const words = 3 + Math.floor(rnd() * 5);
    for (let w = 0; w < words && t < seconds - 0.6; w++) {
      const syllables = 1 + Math.floor(rnd() * 3);
      for (let s = 0; s < syllables; s++) {
        const dur = 0.13 + rnd() * 0.15,
          fall = (w / words) * 24;
        out.push({
          start: t,
          dur,
          f0: 196 - fall + (rnd() - 0.5) * 14,
          f1: 420 + rnd() * 420,
          f2: 1100 + rnd() * 1000,
        });
        t += dur + 0.03 + rnd() * 0.05;
      }
      t += 0.12 + rnd() * 0.12;
    }
    t += 0.45 + rnd() * 0.35;
    phrase++;
  }
  return out;
}

/** A two-pole resonator (a formant), run over `x` in place into `y`. */
function resonate(
  x: Float32Array,
  y: Float32Array,
  freq: number,
  bandwidth: number,
  rate: number,
  gain: number,
) {
  const r = Math.exp((-Math.PI * bandwidth) / rate),
    a1 = 2 * r * Math.cos((2 * Math.PI * freq) / rate),
    a2 = -r * r,
    g = (1 - r) * gain;
  let y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = g * x[i] + a1 * y1 + a2 * y2;
    y2 = y1;
    y1 = v;
    y[i] += v;
  }
}

/** The voice as Wren spoke it, at `rate` samples per second. */
export function spokenVoice(seconds: number, rate: number, seed = "backmask") {
  const out = new Float32Array(Math.round(seconds * rate));
  for (const s of plan(seconds, seed)) {
    const n = Math.round(s.dur * rate),
      at = Math.round(s.start * rate),
      attack = Math.round(0.012 * rate),
      src = new Float32Array(n),
      voiced = new Float32Array(n);
    // Glottal pulses: a falling sawtooth at the syllable's pitch.
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const f = s.f0 * (1 - (0.06 * i) / n);
      phase += f / rate;
      phase -= Math.floor(phase);
      src[i] = 1 - 2 * phase;
    }
    resonate(src, voiced, s.f1, 90, rate, 3.2);
    resonate(src, voiced, s.f2, 140, rate, 1.6);
    // Sharp onset, then a fade: the shape of a spoken syllable.
    for (let i = 0; i < n && at + i < out.length; i++) {
      const env =
        i < attack ? i / attack : Math.exp((-4.2 * (i - attack)) / (n - attack));
      out[at + i] += voiced[i] * env * 0.32;
    }
  }
  return out;
}

let cached: Float32Array | null = null;
/**
 * The file as recorded, at SAMPLE_RATE: the voice sped up SPEED_UP times
 * and reversed. Lasts `seconds`.
 */
export function backmaskRecording(seconds = 26): Float32Array {
  if (cached && cached.length === seconds * SAMPLE_RATE) return cached;
  // Written at half the playback rate: it plays twice as fast, an octave up.
  const spoken = spokenVoice(seconds * SPEED_UP, SAMPLE_RATE / SPEED_UP);
  // Levelled to a comfortable peak, like the other recordings.
  const peak = spoken.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  for (let i = 0; i < spoken.length; i++) spoken[i] *= 0.5 / peak;
  cached = spoken.reverse();
  return cached;
}

/** The samples in the order they are heard (a reversed copy for Reverse). */
export const forPlayback = (samples: Float32Array, reverse: boolean) =>
  reverse ? samples.slice().reverse() : samples;

// --- Listening -------------------------------------------------------------

/** Loudness over time: RMS in windows of `windowSeconds`. */
export function envelope(
  samples: Float32Array,
  rate: number,
  windowSeconds = 0.005,
): Float32Array {
  const w = Math.max(1, Math.round(windowSeconds * rate)),
    out = new Float32Array(Math.floor(samples.length / w));
  for (let k = 0; k < out.length; k++) {
    let sum = 0;
    for (let i = k * w; i < (k + 1) * w; i++) sum += samples[i] * samples[i];
    out[k] = Math.sqrt(sum / w);
  }
  return out;
}

/**
 * How far into each syllable its loudest moment comes, on average, as a
 * share of the syllable (0 = at the very start). Spoken syllables peak early.
 */
export function attackShare(samples: Float32Array, rate: number): number {
  const env = envelope(samples, rate),
    peak = env.reduce((m, v) => Math.max(m, v), 0),
    floor = peak * 0.05,
    shares: number[] = [];
  let i = 0;
  while (i < env.length) {
    if (env[i] <= floor) {
      i++;
      continue;
    }
    let j = i,
      top = i;
    while (j < env.length && env[j] > floor) {
      if (env[j] > env[top]) top = j;
      j++;
    }
    if (j - i >= 4) shares.push((top - i) / (j - i));
    i = j;
  }
  return shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : 1;
}

/**
 * The voice's pitch in Hz as heard at `rate` samples per second: the
 * strongest autocorrelation lag over the loudest stretches.
 */
export function pitchHz(samples: Float32Array, rate: number): number {
  const frame = Math.round(0.04 * rate),
    minLag = Math.floor(rate / 900),
    maxLag = Math.ceil(rate / 60),
    env = envelope(samples, rate, 0.04),
    peak = env.reduce((m, v) => Math.max(m, v), 0),
    estimates: number[] = [];
  for (let k = 0; k < env.length && estimates.length < 24; k++) {
    if (env[k] < peak * 0.5) continue;
    const at = k * frame;
    if (at + frame + maxLag >= samples.length) break;
    let best = 0,
      bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0;
      for (let i = 0; i < frame; i++)
        sum += samples[at + i] * samples[at + i + lag];
      if (sum > best) {
        best = sum;
        bestLag = lag;
      }
    }
    if (bestLag) estimates.push(rate / bestLag);
  }
  estimates.sort((a, b) => a - b);
  return estimates.length ? estimates[Math.floor(estimates.length / 2)] : 0;
}

/**
 * What a listener hears with this setting: a voice; a squeak (too fast and
 * too high to follow); or a voice at the right pitch whose syllables all
 * run the wrong way.
 */
export type Heard = "speech" | "squeak" | "backwards";
/**
 * Listen to `samples` played with Reverse on or off at `playbackRate`:
 * speech only when syllables start sharply and the pitch is a speaking
 * voice's (roughly 80 to 260 Hz); a squeak when the pitch is above that.
 */
export function listen(
  samples: Float32Array,
  reverse: boolean,
  playbackRate: number,
): Heard {
  const heard = forPlayback(samples, reverse),
    rate = SAMPLE_RATE * playbackRate,
    sharp = attackShare(heard, rate) < 0.3,
    pitch = pitchHz(heard, rate),
    voiceLike = pitch >= 80 && pitch <= 260;
  if (sharp && voiceLike) return "speech";
  return pitch > 260 ? "squeak" : "backwards";
}

/**
 * What `listen` hears in the flipped memo for each setting, without running
 * the analysis (the player's controls use this; the test holds them equal).
 */
export const heardAs = (reverse: boolean, playbackRate: number): Heard =>
  playbackRate === 1 / SPEED_UP ? (reverse ? "speech" : "backwards") : "squeak";
