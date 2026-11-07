/**
 * Web Audio graph builders for the recipes in music.ts, sfx.ts,
 * ambience.ts and voiceBlips.ts. Everything here takes a BaseAudioContext
 * and schedules in audio time, so the same code plays live and renders
 * offline (scripts/verify-audio.ts).
 */
import {
  decayAt,
  loopBeats,
  loopEvents,
  mulberry32,
  NoteEvent,
  parseBar,
  secondsPerBeat,
  TrackSpec,
  trackParams,
} from "./music";
import { dbToGain, Layer, Recipe } from "./sfx";
import {
  AmbienceMix,
  BIRD_SWEEP,
  dropletsPerSecond,
  FAN_HZ,
  FOGHORN_HZ,
  RAIN_HIGHPASS,
  ROOM_TONE_CUTOFF,
  ROOM_TONE_DB,
} from "./ambience";
import { BlipVoice, BLIP_DB } from "./voiceBlips";

export type Ctx = BaseAudioContext;
export type Rng = () => number;

/** Anything that schedules sound ahead of time from a pump loop. */
export interface Pumpable {
  pump(until: number): void;
  stop(at?: number): void;
  done?: boolean;
}

export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const SILENT = 0.0001;

// --- Noise ------------------------------------------------------------------

type NoiseColor = "white" | "pink" | "brown";
const noiseCache = new WeakMap<Ctx, Record<NoiseColor, AudioBuffer>>();

/** Four seconds of white, pink and brown noise per context, RMS about 0.5. */
export function noiseBuffers(ctx: Ctx) {
  const cached = noiseCache.get(ctx);
  if (cached) return cached;
  const length = Math.floor(ctx.sampleRate * 4);
  const rng = mulberry32(7);
  const make = (fill: (d: Float32Array) => void) => {
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    fill(d);
    let sum = 0;
    for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
    const scale = 0.5 / Math.sqrt(sum / d.length || 1);
    for (let i = 0; i < d.length; i++) d[i] *= scale;
    // Fade the loop seam.
    const seam = Math.min(256, d.length >> 2);
    for (let i = 0; i < seam; i++) {
      d[i] *= i / seam;
      d[d.length - 1 - i] *= i / seam;
    }
    return buffer;
  };
  const buffers = {
    white: make((d) => {
      for (let i = 0; i < d.length; i++) d[i] = rng() * 2 - 1;
    }),
    pink: make((d) => {
      // Paul Kellet's economy pink filter.
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = rng() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = b0 + b1 + b2 + w * 0.1848;
      }
    }),
    brown: make((d) => {
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = (last + 0.02 * (rng() * 2 - 1)) / 1.02;
        d[i] = last;
      }
    }),
  };
  noiseCache.set(ctx, buffers);
  return buffers;
}

/** A looping noise source started at `at`. */
function loopNoise(ctx: Ctx, color: NoiseColor, at: number, rng: Rng) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffers(ctx)[color];
  src.loop = true;
  src.start(at, rng() * 3);
  return src;
}

/**
 * Exponentially decaying noise: a reverb impulse response. Mono by
 * default, which halves the convolution work.
 */
export function impulse(ctx: Ctx, seconds: number, seed = 3, channels = 1) {
  const rng = mulberry32(seed);
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(channels, length, ctx.sampleRate);
  for (let ch = 0; ch < channels; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++)
      d[i] = (rng() * 2 - 1) * Math.pow(1 - i / length, 3) * 0.5;
  }
  return buffer;
}

/** A waveshaper curve that quantizes to `bits` (a bit-crusher). */
function crushCurve(bits: number) {
  const steps = 2 ** bits / 2,
    curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.round(x * steps) / steps;
  }
  return curve;
}

/** Remove nodes once a sound has finished (live contexts only). */
function cleanup(source: AudioScheduledSourceNode, nodes: AudioNode[]) {
  source.onended = () => {
    for (const n of nodes) n.disconnect();
  };
}

function panned(
  ctx: Ctx,
  node: AudioNode,
  pan: number | undefined,
  dest: AudioNode,
) {
  if (pan === undefined || !ctx.createStereoPanner) {
    node.connect(dest);
    return [] as AudioNode[];
  }
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  node.connect(p).connect(dest);
  return [p];
}

// --- SFX --------------------------------------------------------------------

export function playLayer(
  ctx: Ctx,
  dest: AudioNode,
  layer: Layer,
  start: number,
  rng: Rng,
) {
  const at = start + (layer.at ?? 0),
    peak = dbToGain(layer.db),
    end = at + layer.dur;
  const amp = ctx.createGain();
  const nodes: AudioNode[] = [amp];
  let head: AudioNode = amp;
  if (layer.filter) {
    const f = ctx.createBiquadFilter();
    f.type = layer.filter.type;
    f.frequency.setValueAtTime(layer.filter.freq, at);
    if (layer.filter.to)
      f.frequency.exponentialRampToValueAtTime(layer.filter.to, end);
    if (layer.filter.q) f.Q.value = layer.filter.q;
    nodes.push(f);
    head = f;
  }
  const tail = ctx.createGain();
  nodes.push(tail);
  amp.connect(tail);
  nodes.push(...panned(ctx, tail, layer.pan, dest));
  if (layer.kind === "tone") {
    const attack = Math.min(layer.attack ?? 0.004, layer.dur / 2);
    amp.gain.setValueAtTime(SILENT, at);
    amp.gain.exponentialRampToValueAtTime(peak, at + attack);
    amp.gain.exponentialRampToValueAtTime(SILENT, end);
    amp.gain.setValueAtTime(0, end + 0.005);
    const oscillators: OscillatorNode[] = [];
    const add = (ratio: number, level: number) => {
      const o = ctx.createOscillator();
      o.type = ratio === 1 ? layer.wave : "sine";
      o.frequency.setValueAtTime(layer.from * ratio, at);
      if (layer.to !== layer.from)
        o.frequency.exponentialRampToValueAtTime(
          Math.max(1, layer.to * ratio),
          end,
        );
      if (layer.detune) o.detune.value = layer.detune;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g).connect(head);
      nodes.push(o, g);
      oscillators.push(o);
    };
    add(1, 1);
    if (layer.harmonic2Db !== undefined) add(2, dbToGain(layer.harmonic2Db));
    if (head !== amp) head.connect(amp);
    if (layer.tremolo) {
      const lfo = ctx.createOscillator(),
        depth = ctx.createGain();
      lfo.frequency.value = layer.tremolo.rate;
      depth.gain.value = layer.tremolo.depth / 2;
      tail.gain.value = 1 - layer.tremolo.depth / 2;
      lfo.connect(depth).connect(tail.gain);
      lfo.start(at);
      lfo.stop(end + 0.02);
      nodes.push(lfo, depth);
    }
    for (const o of oscillators) {
      o.start(at);
      o.stop(end + 0.02);
    }
    cleanup(oscillators[0], nodes);
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffers(ctx)[layer.color];
  let into: AudioNode = head;
  if (layer.crush) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = crushCurve(layer.crush);
    shaper.connect(head);
    into = shaper;
    nodes.push(shaper);
  }
  src.connect(into);
  if (head !== amp) head.connect(amp);
  const shape = layer.shape ?? "decay";
  if (shape === "decay") {
    amp.gain.setValueAtTime(SILENT, at);
    amp.gain.exponentialRampToValueAtTime(peak, at + 0.002);
    amp.gain.exponentialRampToValueAtTime(SILENT, end);
  } else if (shape === "swell") {
    amp.gain.setValueAtTime(SILENT, at);
    amp.gain.exponentialRampToValueAtTime(peak, end - 0.004);
    amp.gain.linearRampToValueAtTime(0, end);
  } else {
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(peak, at + 0.003);
    amp.gain.setValueAtTime(peak, end - 0.01);
    amp.gain.linearRampToValueAtTime(0, end);
  }
  amp.gain.setValueAtTime(0, end + 0.005);
  src.start(at, rng() * 3, layer.dur + 0.01);
  nodes.push(src);
  cleanup(src, nodes);
}

export function playRecipe(
  ctx: Ctx,
  dest: AudioNode,
  recipe: Recipe,
  at: number,
  rng: Rng,
) {
  for (const layer of recipe.layers) playLayer(ctx, dest, layer, at, rng);
}

// --- Voice blips ------------------------------------------------------------

export function playBlip(
  ctx: Ctx,
  dest: AudioNode,
  reverb: AudioNode | null,
  v: BlipVoice,
  freq: number,
  at: number,
  rng: Rng,
) {
  const dur = v.ms / 1000,
    end = at + dur,
    peak = dbToGain(BLIP_DB);
  const amp = ctx.createGain();
  const nodes: AudioNode[] = [amp];
  amp.gain.setValueAtTime(SILENT, at);
  amp.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  amp.gain.setValueAtTime(peak * 0.8, end - 0.02);
  amp.gain.exponentialRampToValueAtTime(SILENT, end);
  amp.gain.setValueAtTime(0, end + 0.005);
  let into: AudioNode = amp;
  const chain = (node: AudioNode) => {
    node.connect(into);
    into = node;
    nodes.push(node);
  };
  if (v.filter) {
    const f = ctx.createBiquadFilter();
    f.type = v.filter.type;
    f.frequency.value = v.filter.freq;
    if (v.filter.q) f.Q.value = v.filter.q;
    chain(f);
  }
  if (v.tape) {
    const hp = ctx.createBiquadFilter(),
      lp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 300;
    lp.type = "lowpass";
    lp.frequency.value = 3000;
    chain(lp);
    chain(hp);
  }
  if (v.clipped) {
    const shaper = ctx.createWaveShaper(),
      curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * 2 - 1;
      curve[i] = Math.max(-0.5, Math.min(0.5, x * 2.5)) * 1.6;
    }
    shaper.curve = curve;
    chain(shaper);
  }
  const oscillators: OscillatorNode[] = [];
  (v.stack ?? [1]).forEach((ratio, k) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = v.wave;
    o.frequency.setValueAtTime(freq * ratio, at);
    if (v.glide)
      o.frequency.exponentialRampToValueAtTime(freq * ratio * v.glide, end);
    g.gain.value = 1 / Math.pow(k + 1, 1.4);
    o.connect(g).connect(into);
    nodes.push(o, g);
    oscillators.push(o);
    if (v.tape) {
      // Wow and flutter.
      for (const [rate, cents] of [
        [0.7, 12],
        [9, 4],
      ]) {
        const lfo = ctx.createOscillator(),
          depth = ctx.createGain();
        lfo.frequency.value = rate;
        depth.gain.value = cents;
        lfo.connect(depth).connect(o.detune);
        lfo.start(at - rng() * 0.5);
        lfo.stop(end + 0.02);
        nodes.push(lfo, depth);
      }
    }
  });
  amp.connect(dest);
  if (v.reverb && reverb) {
    const send = ctx.createGain();
    send.gain.value = 0.45;
    amp.connect(send).connect(reverb);
    nodes.push(send);
  }
  if (v.breathDb !== undefined) {
    const src = ctx.createBufferSource(),
      bp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = noiseBuffers(ctx).white;
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 0.6;
    g.gain.value = dbToGain(v.breathDb) * 2;
    src.connect(bp).connect(g).connect(amp);
    src.start(at, rng() * 3, dur + 0.01);
    nodes.push(src, bp, g);
  }
  for (const o of oscillators) {
    o.start(at);
    o.stop(end + 0.02);
  }
  cleanup(oscillators[0], nodes);
}

// --- Music ------------------------------------------------------------------

/** Plays one track, scheduling a little ahead of time from `pump`. */
export class MusicPlayer implements Pumpable {
  readonly out: GainNode;
  private input: GainNode;
  private nodes: AudioNode[] = [];
  private events: NoteEvent[] | null = null;
  private idx = 0;
  private loopStart: number;
  private loopLen = 0;
  private spb = 0.5;
  /** When this player stops scheduling (after a fade-out). */
  stopAt = Infinity;
  private rng: Rng;
  private crackle: AudioBufferSourceNode | null = null;
  loop = 0;
  done = false;
  constructor(
    private ctx: Ctx,
    dest: AudioNode,
    readonly spec: TrackSpec,
    public tension: number,
    startAt: number,
    fadeIn: number,
  ) {
    this.rng = mulberry32(Math.floor(startAt * 1000) + spec.bpm);
    this.loopStart = startAt;
    this.out = ctx.createGain();
    this.input = ctx.createGain();
    const dry = ctx.createGain(),
      send = ctx.createGain(),
      reverb = ctx.createConvolver();
    send.gain.value = spec.reverb.send;
    reverb.buffer = impulse(ctx, spec.reverb.seconds, spec.bpm);
    this.input.connect(dry).connect(this.out);
    this.input.connect(send).connect(reverb).connect(this.out);
    this.out.connect(dest);
    this.nodes.push(this.out, this.input, dry, send, reverb);
    this.out.gain.setValueAtTime(fadeIn > 0 ? 0 : spec.gain, startAt);
    if (fadeIn > 0)
      this.out.gain.linearRampToValueAtTime(spec.gain, startAt + fadeIn);
    if (spec.crackle) this.startCrackle(startAt);
  }
  /** Vinyl crackle: sparse clicks and a little hiss, looped. */
  private startCrackle(at: number) {
    const ctx = this.ctx,
      rng = mulberry32(11),
      length = Math.floor(ctx.sampleRate * 3),
      buffer = ctx.createBuffer(1, length, ctx.sampleRate),
      d = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) d[i] = (rng() * 2 - 1) * 0.015;
    for (let k = 0; k < 30; k++) {
      const p = Math.floor(rng() * (length - 40)),
        size = 0.3 + rng() * 0.7;
      for (let j = 0; j < 30; j++)
        d[p + j] += size * Math.exp(-j / 4) * (j % 2 ? -1 : 1);
    }
    const src = ctx.createBufferSource(),
      hp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    hp.type = "highpass";
    hp.frequency.value = 1200;
    g.gain.value = 0.05;
    src.connect(hp).connect(g).connect(this.out);
    src.start(at);
    this.crackle = src;
    this.nodes.push(src, hp, g);
  }
  setTension(tension: number) {
    // Tempo and wrong notes change from the next pass; detune from the next note.
    this.tension = tension;
  }
  private nextLoop() {
    if (this.events) {
      this.loopStart += this.loopLen;
      this.loop++;
    }
    this.events = loopEvents(this.spec, this.loop, this.tension);
    this.spb = secondsPerBeat(this.spec, this.tension);
    this.loopLen = loopBeats(this.spec, this.events) * this.spb;
    this.idx = 0;
  }
  pump(until: number) {
    if (this.done) return;
    const now = this.ctx.currentTime;
    for (let guard = 0; guard < 4096; guard++) {
      if (!this.events || this.idx >= this.events.length) this.nextLoop();
      const ev = this.events![this.idx];
      const at = this.loopStart + ev.beat * this.spb;
      if (at >= until || at >= this.stopAt) break;
      if (at >= now - 0.02) this.play(ev, at, ev.beats * this.spb);
      this.idx++;
    }
  }
  private play(ev: NoteEvent, at: number, dur: number) {
    const ctx = this.ctx,
      params = trackParams(this.spec, this.tension);
    const nodes: AudioNode[] = [];
    const osc = (type: OscillatorType, freq: number, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      nodes.push(o);
      return o;
    };
    const gain = (value = 1) => {
      const g = ctx.createGain();
      g.gain.value = value;
      nodes.push(g);
      return g;
    };
    const f = midiHz(ev.midi),
      env = gain(0),
      detune = ev.detune ?? 0;
    env.connect(this.input);
    let sources: OscillatorNode[] = [];
    let end = at + dur;
    switch (ev.voice) {
      case "musicBox": {
        // Sine + a soft 2nd harmonic, fast attack, long release.
        const release = Math.min(3.5, Math.max(1.2, dur * 1.5));
        end = at + release;
        const a = osc("sine", f, detune),
          b = osc("sine", f * 2, detune),
          bg = gain(0.25);
        a.connect(env);
        b.connect(bg).connect(env);
        sources = [a, b];
        env.gain.setValueAtTime(SILENT, at);
        env.gain.exponentialRampToValueAtTime(0.2 * ev.vel, at + 0.003);
        env.gain.exponentialRampToValueAtTime(SILENT, end);
        break;
      }
      case "toyPiano": {
        // Triangle with a short decay and a faint bell partial.
        const release = Math.min(1.2, 0.45 + dur * 0.15);
        end = at + release;
        const a = osc("triangle", f, detune),
          b = osc("sine", f * 4, detune),
          bg = gain(0.05);
        a.connect(env);
        b.connect(bg).connect(env);
        sources = [a, b];
        env.gain.setValueAtTime(SILENT, at);
        env.gain.exponentialRampToValueAtTime(0.2 * ev.vel, at + 0.003);
        env.gain.exponentialRampToValueAtTime(0.05 * ev.vel, at + 0.12);
        env.gain.exponentialRampToValueAtTime(SILENT, end);
        break;
      }
      case "pad": {
        // Two detuned saws through a 900 Hz low-pass.
        const spread = params.padDetune / 2,
          a = osc("sawtooth", f, -spread),
          b = osc("sawtooth", f, spread),
          lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 900;
        lp.Q.value = 0.5;
        nodes.push(lp);
        a.connect(lp);
        b.connect(lp);
        lp.connect(env);
        sources = [a, b];
        if (this.spec.padWobble) {
          const lfo = osc("sine", 0.11 + this.rng() * 0.08),
            depth = gain(7);
          lfo.connect(depth);
          depth.connect(a.detune);
          depth.connect(b.detune);
          sources.push(lfo);
        }
        const attack = Math.min(0.7, dur / 3);
        end = at + dur + 0.9;
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(0.035 * ev.vel, at + attack);
        env.gain.setValueAtTime(0.035 * ev.vel, at + dur);
        env.gain.linearRampToValueAtTime(0, end);
        break;
      }
      case "sub": {
        const a = osc("sine", f);
        a.connect(env);
        sources = [a];
        const hold = Math.max(0.05, dur * 0.85);
        end = at + hold + 0.25;
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(0.32 * ev.vel, at + 0.015);
        env.gain.setValueAtTime(0.32 * ev.vel, at + hold);
        env.gain.exponentialRampToValueAtTime(SILENT, end);
        break;
      }
      case "drone": {
        const a = osc("sawtooth", f, -4),
          b = osc("sine", f, 4),
          lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 320;
        lp.Q.value = 1.5;
        nodes.push(lp);
        a.connect(lp);
        b.connect(lp);
        lp.connect(env);
        sources = [a, b];
        end = at + dur + 2;
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(0.1 * ev.vel, at + 1.5);
        env.gain.setValueAtTime(0.1 * ev.vel, at + dur);
        env.gain.linearRampToValueAtTime(0, end);
        break;
      }
      case "heart": {
        // Two thumps, 55 Hz then 50 Hz, 90 ms apart.
        const a = osc("sine", 55),
          b = osc("sine", 50),
          ga = gain(0),
          gb = gain(0);
        a.connect(ga).connect(env);
        b.connect(gb).connect(env);
        env.gain.value = ev.vel;
        for (const [g, t, level] of [
          [ga, at, 0.5],
          [gb, at + 0.09, 0.4],
        ] as const) {
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(level, t + 0.008);
          g.gain.exponentialRampToValueAtTime(SILENT, t + 0.11);
        }
        sources = [a, b];
        end = at + 0.25;
        break;
      }
      case "riser": {
        // Filtered noise rising over the phrase.
        const src = ctx.createBufferSource(),
          bp = ctx.createBiquadFilter();
        src.buffer = noiseBuffers(ctx).white;
        src.loop = true;
        bp.type = "bandpass";
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(300, at);
        bp.frequency.exponentialRampToValueAtTime(3500, at + dur);
        src.connect(bp).connect(env);
        nodes.push(src, bp);
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(0.09 * ev.vel, at + dur);
        env.gain.linearRampToValueAtTime(0, at + dur + 0.08);
        end = at + dur + 0.1;
        src.start(at, this.rng() * 3);
        src.stop(end);
        cleanup(src, nodes);
        return;
      }
    }
    for (const s of sources) {
      s.start(at);
      s.stop(end + 0.02);
    }
    cleanup(sources[0], nodes);
  }
  /** How far the falling-apart track has fallen right now (0-1). */
  get decay() {
    return decayAt(this.spec, this.loop, 0);
  }
  /** Fade out over `fade` seconds from `at`, then stop scheduling. */
  stop(at = this.ctx.currentTime, fade = 0) {
    if (this.stopAt !== Infinity) return;
    this.stopAt = at + fade;
    const g = this.out.gain;
    g.cancelScheduledValues(at);
    g.setValueAtTime(g.value, at);
    g.linearRampToValueAtTime(0, at + fade);
    this.crackle?.stop(at + fade + 0.05);
    this.done = true;
    if (typeof AudioContext !== "undefined" && this.ctx instanceof AudioContext)
      setTimeout(
        () => this.nodes.forEach((n) => n.disconnect()),
        (fade + 4) * 1000,
      );
  }
}

// --- Ambience ---------------------------------------------------------------

/** The five ambience layers, scheduled ahead from `pump`. */
export class AmbienceRunner implements Pumpable {
  private out: GainNode;
  /** The continuous noise layers that are running (started on demand). */
  private beds: Partial<
    Record<
      "room" | "fan" | "rain",
      { gain: GainNode; src: AudioBufferSourceNode }
    >
  > = {};
  private nextBird = Infinity;
  private nextFog = Infinity;
  private nextDrop = Infinity;
  private nextFan = 0;
  private rng: Rng;
  done = false;
  constructor(
    private ctx: Ctx,
    dest: AudioNode,
    public mix: AmbienceMix,
    at = ctx.currentTime,
    seed = 5,
    /** Overall level (recording beds sit higher than the room). */
    level = 1,
    /** Play the occasional layers (birds, foghorn) right away. */
    private soon = false,
  ) {
    this.rng = mulberry32(seed);
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(0, at);
    this.out.gain.linearRampToValueAtTime(level, at + 1.2);
    this.out.connect(dest);
    this.setMix(mix, at, 0.01);
  }
  /** Start a continuous layer the first time it is needed. */
  private bed(name: "room" | "fan" | "rain", at: number) {
    const existing = this.beds[name];
    if (existing) return existing.gain;
    const [color, type, freq, q]: [
      NoiseColor,
      BiquadFilterType,
      number,
      number,
    ] =
      name === "room"
        ? ["brown", "lowpass", ROOM_TONE_CUTOFF, 0.7]
        : name === "fan"
          ? ["white", "bandpass", FAN_HZ, 2.5]
          : ["pink", "highpass", RAIN_HIGHPASS, 0.7];
    const ctx = this.ctx,
      src = loopNoise(ctx, color, at, this.rng),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.out);
    cleanup(src, [filter, gain]);
    this.beds[name] = { gain, src };
    return gain;
  }
  /** Fade a continuous layer to `value`; a silent layer stops running. */
  private setBed(
    name: "room" | "fan" | "rain",
    value: number,
    at: number,
    ramp: number,
  ) {
    if (value <= 0) {
      const bed = this.beds[name];
      if (!bed) return;
      bed.gain.gain.cancelScheduledValues(at);
      bed.gain.gain.setTargetAtTime(0, at, ramp / 3);
      bed.src.stop(at + ramp * 2 + 0.1);
      delete this.beds[name];
      return;
    }
    const gain = this.bed(name, at);
    gain.gain.cancelScheduledValues(at);
    gain.gain.setTargetAtTime(value, at, ramp / 3);
  }
  /** Change level-dependent layers smoothly over `ramp` seconds. */
  setMix(mix: AmbienceMix, at = this.ctx.currentTime, ramp = 3) {
    const wasBirds = this.mix.birds,
      wasFog = this.mix.foghorn,
      wasRain = this.mix.rain;
    this.mix = mix;
    this.setBed("room", dbToGain(ROOM_TONE_DB) * 2 * mix.room, at, ramp);
    this.setBed("fan", 0.05 * mix.fan, at, ramp);
    this.setBed("rain", 0.045 * mix.rain, at, ramp);
    if (mix.birds && (!wasBirds || this.nextBird === Infinity))
      this.nextBird = at + (this.soon ? 0.3 : 0.4 + this.rng() * 2);
    if (!mix.birds) this.nextBird = Infinity;
    if (mix.foghorn && (!wasFog || this.nextFog === Infinity))
      this.nextFog = at + (this.soon ? 0.5 : 4 + this.rng() * 10);
    if (!mix.foghorn) this.nextFog = Infinity;
    if (mix.rain > 0 && (wasRain === 0 || this.nextDrop === Infinity))
      this.nextDrop = at + 0.1;
    if (mix.rain === 0) this.nextDrop = Infinity;
  }
  pump(until: number) {
    if (this.done) return;
    const ctx = this.ctx,
      rng = this.rng,
      now = ctx.currentTime;
    // The fan drifts slowly.
    while (this.nextFan < until) {
      const at = Math.max(now, this.nextFan);
      this.beds.fan?.gain.gain.setTargetAtTime(
        0.05 * this.mix.fan * (0.6 + rng() * 0.8),
        at,
        1.2,
      );
      this.nextFan = at + 2 + rng() * 2.5;
    }
    while (this.nextBird < until && this.mix.birds) {
      this.chirp(Math.max(now, this.nextBird));
      const [a, b] = this.mix.birds;
      this.nextBird += a + rng() * (b - a);
    }
    while (this.nextFog < until && this.mix.foghorn) {
      this.foghorn(Math.max(now, this.nextFog));
      const [a, b] = this.mix.foghorn;
      this.nextFog += a + rng() * (b - a);
    }
    const rate = dropletsPerSecond(this.mix.rain);
    while (rate > 0 && this.nextDrop < until) {
      this.droplet(Math.max(now, this.nextDrop));
      this.nextDrop += -Math.log(1 - rng() * 0.98) / rate;
    }
  }
  /** Two to five quick sine sweeps between 3 and 5 kHz. */
  private chirp(at: number) {
    const rng = this.rng,
      count = 2 + Math.floor(rng() * 4),
      pan = rng() * 1.6 - 0.8,
      [low, high] = BIRD_SWEEP;
    let t = at;
    for (let i = 0; i < count; i++) {
      const dur = 0.04 + rng() * 0.07,
        up = rng() < 0.6,
        a = low + rng() * 800,
        b = high - rng() * 800;
      playLayer(
        this.ctx,
        this.out,
        {
          kind: "tone",
          wave: "sine",
          from: up ? a : b,
          to: up ? b : a,
          dur,
          db: -34 + rng() * 6,
          pan,
          attack: 0.01,
        },
        t,
        rng,
      );
      t += dur + 0.03 + rng() * 0.06;
    }
  }
  /** A long 98 Hz sawtooth swell through a low-pass. */
  private foghorn(at: number) {
    const ctx = this.ctx,
      lp = ctx.createBiquadFilter(),
      env = ctx.createGain();
    lp.type = "lowpass";
    lp.frequency.value = 360;
    lp.Q.value = 1;
    const a = ctx.createOscillator(),
      b = ctx.createOscillator();
    a.type = b.type = "sawtooth";
    a.frequency.value = FOGHORN_HZ;
    b.frequency.value = FOGHORN_HZ;
    b.detune.value = 9;
    a.connect(lp);
    b.connect(lp);
    lp.connect(env).connect(this.out);
    env.gain.setValueAtTime(0, at);
    // Distant: a swell well under the music.
    env.gain.linearRampToValueAtTime(0.03, at + 2.5);
    env.gain.setValueAtTime(0.03, at + 4.5);
    env.gain.linearRampToValueAtTime(0, at + 8);
    for (const o of [a, b]) {
      o.start(at);
      o.stop(at + 8.05);
    }
    cleanup(a, [a, b, lp, env]);
  }
  private droplet(at: number) {
    const rng = this.rng,
      f = 1800 + rng() * 3800;
    playLayer(
      this.ctx,
      this.out,
      {
        kind: "tone",
        wave: "sine",
        from: f,
        to: f * (0.6 + rng() * 0.3),
        dur: 0.006 + rng() * 0.01,
        db: -44 + rng() * 10 + 8 * this.mix.rain,
        pan: rng() * 2 - 1,
        attack: 0.001,
      },
      at,
      rng,
    );
  }
  stop(at = this.ctx.currentTime, fade = 1.5) {
    if (this.done) return;
    this.done = true;
    this.out.gain.cancelScheduledValues(at);
    this.out.gain.setValueAtTime(this.out.gain.value, at);
    this.out.gain.linearRampToValueAtTime(0, at + fade);
    for (const bed of Object.values(this.beds)) bed.src.stop(at + fade + 0.05);
    this.beds = {};
  }
}

// --- The festival recording bed --------------------------------------------

/** A brass band march for the festival recording (2/4, tape-filtered). */
const MARCH = [
  "G4:.5 C5:.5",
  "E5:.5 C5:.5",
  "G5:1",
  "E5:1",
  "F5:.5 E5:.5",
  "D5:.5 C5:.5",
  "D5:1",
  "G4:1",
  "G4:.5 C5:.5",
  "E5:.5 G5:.5",
  "A5:.5 G5:.5",
  "E5:.5 C5:.5",
  "D5:.5 E5:.5",
  "D5:.5 B4:.5",
  "C5:1",
  "r:1",
];
const MARCH_BASS = [
  48, 43, 48, 43, 41, 43, 43, 43, 48, 43, 45, 48, 43, 43, 48, 48,
];

/**
 * A field recording at a crowded night festival: crowd murmur, a distant
 * march, fireworks pops and wind.
 */
export class FestivalBed implements Pumpable {
  private out: GainNode;
  private crowd: GainNode;
  private wind: GainNode;
  private sources: AudioBufferSourceNode[] = [];
  private nextMurmur: number;
  private nextGust: number;
  private nextPop: number;
  private nextBar: number;
  private bar = 0;
  private rng: Rng;
  done = false;
  constructor(
    private ctx: Ctx,
    dest: AudioNode,
    at = ctx.currentTime,
  ) {
    this.rng = mulberry32(2009);
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(0, at);
    this.out.gain.linearRampToValueAtTime(1, at + 1);
    // Tape: band-limited.
    const hp = ctx.createBiquadFilter(),
      lp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 120;
    lp.type = "lowpass";
    lp.frequency.value = 5000;
    this.out.connect(hp).connect(lp).connect(dest);
    const chain = (
      color: NoiseColor,
      type: BiquadFilterType,
      freq: number,
      q: number,
    ) => {
      const src = loopNoise(ctx, color, at, this.rng),
        f = ctx.createBiquadFilter(),
        g = ctx.createGain();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.out);
      this.sources.push(src);
      return g;
    };
    this.crowd = chain("pink", "bandpass", 650, 0.8);
    this.wind = chain("brown", "lowpass", 450, 0.5);
    this.nextMurmur = at;
    this.nextGust = at;
    this.nextPop = at + 6;
    this.nextBar = at + 0.5;
  }
  pump(until: number) {
    if (this.done) return;
    const rng = this.rng,
      now = this.ctx.currentTime;
    while (this.nextMurmur < until) {
      const at = Math.max(now, this.nextMurmur);
      this.crowd.gain.setTargetAtTime(0.06 + rng() * 0.07, at, 0.25);
      this.nextMurmur = at + 0.3 + rng() * 0.6;
    }
    while (this.nextGust < until) {
      const at = Math.max(now, this.nextGust);
      this.wind.gain.setTargetAtTime(0.02 + rng() * 0.07, at, 1.5);
      this.nextGust = at + 3 + rng() * 5;
    }
    while (this.nextPop < until) {
      this.pop(Math.max(now, this.nextPop));
      this.nextPop += 6 + rng() * 14;
    }
    const beat = 60 / 112;
    while (this.nextBar < until) {
      const at = Math.max(now, this.nextBar),
        i = this.bar % MARCH.length;
      for (const n of parseBar(MARCH[i]))
        if (n.midi !== null)
          this.brass(n.midi, at + n.beat * beat, n.beats * beat * 0.9, 0.05);
      // Oom-pah.
      this.brass(MARCH_BASS[i] - 12, at, beat * 0.45, 0.07);
      this.brass(MARCH_BASS[i], at + beat, beat * 0.4, 0.04);
      this.bar++;
      this.nextBar = at + 2 * beat;
    }
  }
  private brass(midi: number, at: number, dur: number, level: number) {
    const ctx = this.ctx,
      o = ctx.createOscillator(),
      lp = ctx.createBiquadFilter(),
      hp = ctx.createBiquadFilter(),
      env = ctx.createGain(),
      wow = ctx.createOscillator(),
      depth = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = midiHz(midi);
    wow.frequency.value = 0.6;
    depth.gain.value = 14;
    wow.connect(depth).connect(o.detune);
    lp.type = "lowpass";
    lp.frequency.value = 1600;
    hp.type = "highpass";
    hp.frequency.value = 300;
    o.connect(hp).connect(lp).connect(env).connect(this.out);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + 0.03);
    env.gain.setValueAtTime(level * 0.8, at + dur * 0.8);
    env.gain.linearRampToValueAtTime(0, at + dur);
    for (const s of [o, wow]) {
      s.start(at);
      s.stop(at + dur + 0.02);
    }
    cleanup(o, [o, lp, hp, env, wow, depth]);
  }
  private pop(at: number) {
    const rng = this.rng;
    playLayer(
      this.ctx,
      this.out,
      {
        kind: "noise",
        color: "white",
        dur: 0.35,
        db: -20,
        filter: { type: "lowpass", freq: 1400 },
      },
      at,
      rng,
    );
    playLayer(
      this.ctx,
      this.out,
      { kind: "tone", wave: "sine", from: 70, to: 40, dur: 0.25, db: -16 },
      at,
      rng,
    );
    // The crackle that follows.
    for (let i = 0; i < 6; i++)
      playLayer(
        this.ctx,
        this.out,
        {
          kind: "noise",
          color: "white",
          dur: 0.02,
          db: -34,
          filter: { type: "highpass", freq: 3000 },
          pan: rng() * 2 - 1,
        },
        at + 0.5 + rng() * 0.8,
        rng,
      );
  }
  stop(at = this.ctx.currentTime, fade = 0.6) {
    if (this.done) return;
    this.done = true;
    this.out.gain.cancelScheduledValues(at);
    this.out.gain.setValueAtTime(this.out.gain.value, at);
    this.out.gain.linearRampToValueAtTime(0, at + fade);
    for (const s of this.sources) s.stop(at + fade + 0.05);
  }
}

/** Marcus's typing indicator: soft random clicks at 8-12 per second. */
export class TypingClicks implements Pumpable {
  private next: number;
  done = false;
  constructor(
    private ctx: Ctx,
    private play: (at: number) => void,
    private rng: Rng,
    at = ctx.currentTime,
  ) {
    this.next = at + 0.05;
  }
  pump(until: number) {
    while (!this.done && this.next < until) {
      this.play(Math.max(this.ctx.currentTime, this.next));
      this.next += 1 / (8 + this.rng() * 4);
    }
  }
  stop() {
    this.done = true;
  }
}
