/**
 * The game's one AudioContext (BUILD_SPEC section 6, "Audio engine").
 *
 * Buses sfx, ui, music, ambience and voice each run through their volume
 * slider, a duck stage and a mix trim into a glue compressor, the master
 * gain, a short limiter and a final ceiling, so nothing clips even with
 * every slider at 100. Music, ambience and beds are scheduled ahead in
 * audio time from one pump, which also lets scripts/verify-audio.ts render
 * the same graph offline.
 */
import {
  Bus,
  buses,
  busTrimDb,
  ceilingCurve,
  CROSSFADE_SECONDS,
  dbToGain,
  Duck,
  duckSchedule,
  glue,
  limiter,
  VOICE_DUCK,
} from "./mix";
import {
  mulberry32,
  soundTestTracks,
  TrackId,
  trackParams,
  trackSpecs,
} from "./music";
import { recipes, SfxParams, soundTestSfx } from "./sfx";
import { AmbienceLayer, ambienceMix, soloMix } from "./ambience";
import { blipVoice } from "./voiceBlips";
import {
  AmbienceRunner,
  FestivalBed,
  impulse,
  MusicPlayer,
  playBlip,
  playRecipe,
  Pumpable,
  TypingClicks,
} from "./synth";

export type { Bus } from "./mix";
export type Track = TrackId;

/** How far ahead the pump schedules, and how often it runs (live). */
const LOOKAHEAD = 0.6;
const PUMP_MS = 100;

export type Preview =
  | { kind: "track"; index: number }
  | { kind: "ambience"; layer: AmbienceLayer }
  | { kind: "ui" };

export class AudioEngine {
  ctx: BaseAudioContext | null = null;
  buses = {} as Record<Bus, GainNode>;
  private ducks = {} as Record<Bus, GainNode>;
  private duckList = {} as Record<Bus, Duck[]>;
  master: GainNode | null = null;
  compressor: DynamicsCompressorNode | null = null;
  limiter: DynamicsCompressorNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private voiceReverb: ConvolverNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private player: MusicPlayer | null = null;
  private fading: MusicPlayer[] = [];
  private ambience: AmbienceRunner | null = null;
  private extras = new Set<Pumpable>();
  private typingClicks: TypingClicks | null = null;
  private previewing: {
    ambience?: AmbienceRunner;
    timers: ReturnType<typeof setTimeout>[];
  } | null = null;
  private rng = mulberry32(1);
  private lastPlayed: Record<string, number> = {};
  /** What the game wants playing (the Sound Test can override it). */
  track: Track = "Low Tide";
  tension = 0;
  watched = false;
  volumes: Record<string, number> = {
    master: 60,
    music: 32,
    sfx: 55,
    ambience: 30,
    voice: 45,
    ui: 55,
  };

  /** Create the live context on the first click. */
  start() {
    if (this.ctx) {
      if (this.ctx instanceof AudioContext) void this.ctx.resume();
      return;
    }
    this.attach(new AudioContext());
    this.timer = setInterval(() => this.pump(), PUMP_MS);
  }

  /** Build the mix graph on any context (live or offline). */
  attach(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const now = ctx.currentTime;
    this.compressor = ctx.createDynamicsCompressor();
    for (const [key, value] of Object.entries(glue))
      (this.compressor[key as keyof typeof glue] as AudioParam).value = value;
    this.master = ctx.createGain();
    this.limiter = ctx.createDynamicsCompressor();
    for (const [key, value] of Object.entries(limiter))
      (this.limiter[key as keyof typeof limiter] as AudioParam).value = value;
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = ceilingCurve();
    this.compressor
      .connect(this.master)
      .connect(this.limiter)
      .connect(ceiling)
      .connect(ctx.destination);
    for (const bus of buses) {
      const gain = ctx.createGain(),
        duck = ctx.createGain(),
        trim = ctx.createGain();
      trim.gain.value = dbToGain(busTrimDb[bus]);
      gain.connect(duck).connect(trim).connect(this.compressor);
      this.buses[bus] = gain;
      this.ducks[bus] = duck;
      this.duckList[bus] = [];
    }
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = "lowpass";
    this.musicFilter.Q.value = 0.4;
    this.musicFilter.connect(this.buses.music);
    this.setVolumes(this.volumes, 0);
    this.ambience = new AmbienceRunner(
      ctx,
      this.buses.ambience,
      ambienceMix(this.level(), this.watched),
      now,
    );
    this.playTrack(this.track, this.tension, 1.5);
    this.applyTension(0);
  }

  /** Schedule everything due before `until` (default: now + lookahead). */
  pump(until?: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const to = until ?? ctx.currentTime + LOOKAHEAD;
    this.player?.pump(to);
    this.fading = this.fading.filter((p) => {
      p.pump(to);
      return ctx.currentTime < p.stopAt + 0.5;
    });
    this.ambience?.pump(to);
    this.previewing?.ambience?.pump(to);
    for (const extra of this.extras) {
      if (extra.done) this.extras.delete(extra);
      else extra.pump(to);
    }
  }

  setVolumes(values: Record<string, number>, smoothing = 0.08) {
    this.volumes = { ...this.volumes, ...values };
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const set = (param: AudioParam, value: number) =>
      smoothing
        ? param.setTargetAtTime(value, ctx.currentTime, smoothing)
        : param.setValueAtTime(value, ctx.currentTime);
    set(this.master.gain, this.volumes.master / 100);
    for (const bus of buses)
      set(this.buses[bus].gain, (this.volumes[bus] ?? 50) / 100);
  }

  private level() {
    return Math.round(this.tension * 5);
  }

  /** A recipe from sfx.ts, on its own bus. */
  sfx(name: string, params?: SfxParams, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const make = recipes[name] ?? recipes.click,
      recipe = make(this.rng, params);
    if (recipe.throttleMs) {
      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - (this.lastPlayed[name] ?? -Infinity) < recipe.throttleMs)
        return;
      this.lastPlayed[name] = now;
    }
    playRecipe(
      ctx,
      this.buses[recipe.bus],
      recipe,
      ctx.currentTime + 0.005 + delay,
      this.rng,
    );
  }

  /** Marcus's typing indicator clicks while `on`. */
  typing(on: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!on) {
      this.typingClicks?.stop();
      this.typingClicks = null;
      return;
    }
    if (this.typingClicks) return;
    this.typingClicks = new TypingClicks(
      ctx,
      (at) =>
        playRecipe(ctx, this.buses.ui, recipes.typing(this.rng), at, this.rng),
      this.rng,
    );
    this.extras.add(this.typingClicks);
  }

  /** The laptop is being watched: the fan hum rises (and settles after). */
  setWatched(on: boolean) {
    if (this.watched === on) return;
    this.watched = on;
    if (this.ctx && !this.previewing) this.applyTension(1.2);
  }

  /** The game's music for this moment (cross-fades on a change). */
  setTrack(track: Track, tension = 0) {
    this.track = track;
    this.tension = tension;
    if (!this.ctx || this.previewing) return;
    this.applyTension();
    if (this.player?.spec.id === track && !this.player.done)
      this.player.setTension(tension);
    else this.playTrack(track, tension, CROSSFADE_SECONDS);
  }

  /** Cross-fade to `track` over `fade` seconds. */
  private playTrack(track: Track, tension: number, fade: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicFilter) return;
    const at = ctx.currentTime + 0.02;
    if (this.player) {
      const old = this.player;
      old.stop(at, fade);
      this.fading.push(old);
    }
    this.player = new MusicPlayer(
      ctx,
      this.musicFilter,
      trackSpecs[track],
      tension,
      at,
      fade,
    );
    this.player.pump(at + LOOKAHEAD);
  }

  /** Music cutoff and ambience follow the tension. */
  private applyTension(ramp = 2) {
    const ctx = this.ctx;
    if (!ctx || !this.musicFilter) return;
    const params = trackParams(trackSpecs[this.track], this.tension);
    if (ramp)
      this.musicFilter.frequency.setTargetAtTime(
        params.cutoff,
        ctx.currentTime,
        ramp / 3,
      );
    else
      this.musicFilter.frequency.setValueAtTime(params.cutoff, ctx.currentTime);
    if (!this.previewing)
      this.ambience?.setMix(
        ambienceMix(this.level(), this.watched),
        ctx.currentTime,
        ramp || 0.01,
      );
  }

  /** Hold `bus` down by `amount` (0-1) for `ms`; overlapping ducks combine. */
  duck(bus: Bus, amount: number, ms: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.duckList[bus] = this.duckList[bus]
      .filter((d) => d.until > now)
      .concat({
        amount: Math.min(1, Math.max(0, amount)),
        until: now + ms / 1000,
      });
    this.applyDucks(bus);
  }

  private applyDucks(bus: Bus, attack = 0.06) {
    const ctx = this.ctx!;
    const gain = this.ducks[bus].gain,
      now = ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    duckSchedule(this.duckList[bus], now).forEach(({ at, level }, i) =>
      gain.setTargetAtTime(level, at, i === 0 ? attack : 0.35),
    );
  }

  /** Silence every bus except `keep` for `ms` (set-piece holds). */
  silence(ms: number, keep: Bus[] = []) {
    for (const bus of buses) if (!keep.includes(bus)) this.duck(bus, 1, ms);
  }

  /** Bring a ducked bus straight back (a set piece's own sound is next). */
  restore(bus: Bus) {
    if (!this.ctx) return;
    this.duckList[bus] = [];
    this.applyDucks(bus, 0.02);
  }

  /** One syllable of a character's voice; music dips while they talk. */
  voice(character = "Wren", opts: { pitch?: number; delay?: number } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const v = blipVoice(character),
      f = v.base * (opts.pitch ?? 1) * (1 + (this.rng() - 0.5) * 2 * v.jitter);
    // The voice reverb only exists once a voice that uses it speaks.
    if (v.reverb && !this.voiceReverb) {
      this.voiceReverb = ctx.createConvolver();
      this.voiceReverb.buffer = impulse(ctx, 1.4, 21);
      this.voiceReverb.connect(this.buses.voice);
    }
    playBlip(
      ctx,
      this.buses.voice,
      this.voiceReverb,
      v,
      f,
      ctx.currentTime + 0.005 + (opts.delay ?? 0),
      this.rng,
    );
    this.duck(
      "music",
      VOICE_DUCK.amount,
      VOICE_DUCK.ms + (opts.delay ?? 0) * 1000,
    );
  }

  /** The background under a recording. Returns a stop function. */
  recordingBed(kind: "rain" | "festival" | "room", bus: Bus = "voice") {
    const ctx = this.ctx;
    if (!ctx) return () => {};
    const bed: Pumpable =
      kind === "festival"
        ? new FestivalBed(ctx, this.buses[bus])
        : new AmbienceRunner(
            ctx,
            this.buses[bus],
            soloMix(kind),
            ctx.currentTime,
            17,
            kind === "room" ? 2 : 1.2,
          );
    this.extras.add(bed);
    bed.pump(ctx.currentTime + LOOKAHEAD);
    return () => bed.stop();
  }

  /**
   * Play a rendered buffer (the outro, the flipped memo): generated samples
   * (48 kHz) on the voice bus from `offset` seconds into them, at `rate`
   * (0.5 = half speed, an octave lower).
   */
  playBuffer(samples: Float32Array, offset = 0, rate = 1) {
    const ctx = this.ctx;
    if (!ctx) return null;
    const b = ctx.createBuffer(1, samples.length, 48000);
    b.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = b;
    source.playbackRate.value = rate;
    source.connect(this.buses.voice);
    source.start(0, offset);
    return source;
  }

  // --- Sound Test -----------------------------------------------------------

  /** Play one track, ambience layer, or the UI sounds in place of the game's audio. */
  preview(what: Preview) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.clearPreview();
    this.previewing = { timers: [] };
    this.ambience?.setMix(
      { room: 0, fan: 0, birds: null, rain: 0, foghorn: null },
      ctx.currentTime,
      1,
    );
    if (what.kind === "track") {
      const id = soundTestTracks[what.index];
      const spec = trackSpecs[id];
      this.musicFilter?.frequency.setTargetAtTime(
        trackParams(spec, spec.nominalTension).cutoff,
        ctx.currentTime,
        0.3,
      );
      this.playTrack(id, spec.nominalTension, 1);
      return;
    }
    this.stopMusic(1);
    if (what.kind === "ambience") {
      this.previewing.ambience = new AmbienceRunner(
        ctx,
        this.buses.ambience,
        soloMix(what.layer),
        ctx.currentTime,
        9,
        1,
        true,
      );
      return;
    }
    soundTestSfx.forEach((name, i) =>
      this.previewing!.timers.push(
        setTimeout(
          () => this.sfx(name, { progress: (i % 4) / 3 }),
          400 + i * 900,
        ),
      ),
    );
  }

  /** Length of the "UI sounds" sequence in ms. */
  readonly uiSequenceMs = 400 + soundTestSfx.length * 900;

  private clearPreview() {
    if (!this.previewing) return;
    this.previewing.timers.forEach(clearTimeout);
    this.previewing.ambience?.stop();
    this.previewing = null;
  }

  private stopMusic(fade: number) {
    const ctx = this.ctx;
    if (!ctx || !this.player) return;
    const old = this.player;
    old.stop(ctx.currentTime, fade);
    this.fading.push(old);
    this.player = null;
  }

  /** Back to the game's own music and ambience. */
  stopPreview() {
    const ctx = this.ctx;
    if (!ctx || !this.previewing) return;
    this.clearPreview();
    this.playTrack(this.track, this.tension, CROSSFADE_SECONDS);
    this.applyTension();
  }
}

export const audio = new AudioEngine();
