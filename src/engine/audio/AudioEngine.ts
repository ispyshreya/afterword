export type Bus = "sfx" | "ui" | "music" | "ambience" | "voice";
export const tracks = {
  "Gentle Goodbye": { bpm: 84, notes: [72, 76, 79, 84, 79, 76, 74, 72] },
  "Low Tide": { bpm: 72, notes: [65, 69, 72, 76, 74, 72, 69, 67] },
  Undertow: { bpm: 66, notes: [62, 65, 69, 74, 72, 69, 65, 64] },
  Executor: { bpm: 58, notes: [38, 0, 62, 0, 61, 0, 57, 0] },
  TIDEPOOL: { bpm: 12, notes: [74, 0, 69, 0, 65, 0, 62, 0] },
  Wipe: { bpm: 120, notes: [41, 41, 53, 41, 40, 40, 52, 40] },
  "The Lantern": { bpm: 66, notes: [65, 69, 72, 76, 74, 72, 67, 65] },
};
export type Track = keyof typeof tracks;
export const recipes: Record<
  string,
  [number, number, number, OscillatorType?]
> = {
  click: [1200, 1200, 0.018],
  hover: [2400, 2400, 0.008],
  open: [520, 780, 0.09, "triangle"],
  close: [700, 420, 0.08],
  error: [110, 116, 0.16, "sawtooth"],
  pin: [1800, 2300, 0.04],
  solved: [880, 1760, 0.5, "triangle"],
  wrong: [110, 110, 0.16, "sawtooth"],
  notification: [1047, 1568, 0.8],
  chat: [660, 520, 0.07],
  out: [660, 880, 0.07],
  unlock: [523, 2093, 0.7],
  deleted: [140, 80, 0.12, "sawtooth"],
  recovered: [440, 1047, 0.3],
  door: [70, 140, 0.3, "sawtooth"],
  heartbeat: [55, 50, 0.09],
  beep: [1000, 1000, 0.06],
  led: [6000, 6000, 0.005],
  glitch: [230, 37, 0.2, "square"],
  lockdown: [120, 65, 0.18, "triangle"],
  wipe: [220, 110, 0.035],
  minimize: [880, 440, 0.12, "triangle"],
  /** Set piece 7: one soft bell, the only sound at that moment. */
  chime: [1568, 1568, 1.6],
  /** The SOLVED stamp landing. */
  thunk: [95, 48, 0.2, "triangle"],
  /** A tool tile turning over. */
  flip: [700, 1400, 0.12, "triangle"],
};
class AudioEngine {
  weatherStop: (() => void) | null = null;
  ctx: AudioContext | null = null;
  buses = {} as Record<Bus, GainNode>;
  master: GainNode | null = null;
  compressor: DynamicsCompressorNode | null = null;
  timer: ReturnType<typeof setInterval> | null = null;
  track: Track = "Low Tide";
  step = 0;
  tension = 0;
  lastHover = 0;
  volumes: Record<string, number> = {
    master: 60,
    music: 32,
    sfx: 55,
    ambience: 30,
    voice: 45,
    ui: 55,
  };
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    this.ctx = new AudioContext();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.master = this.ctx.createGain();
    this.compressor.connect(this.master);
    this.master.connect(this.ctx.destination);
    for (const bus of ["sfx", "ui", "music", "ambience", "voice"] as Bus[]) {
      this.buses[bus] = this.ctx.createGain();
      this.buses[bus].connect(this.compressor);
    }
    this.setVolumes(this.volumes);
    this.setTrack(this.track, this.tension);
    this.ambience();
  }
  setVolumes(values: Record<string, number>) {
    this.volumes = { ...this.volumes, ...values };
    if (!this.ctx) return;
    this.master!.gain.setTargetAtTime(
      this.volumes.master / 100,
      this.ctx.currentTime,
      0.08,
    );
    for (const bus of Object.keys(this.buses) as Bus[])
      this.buses[bus].gain.setTargetAtTime(
        (this.volumes[bus] ?? 50) / 100,
        this.ctx.currentTime,
        0.08,
      );
  }
  tone(
    freq: number,
    end: number,
    duration: number,
    bus: Bus = "ui",
    type: OscillatorType = "sine",
    volume = 0.1,
    delay = 0,
  ) {
    if (!this.ctx || freq <= 0) return;
    const at = this.ctx.currentTime + delay,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain(),
      filter = this.ctx.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, end), at + duration);
    o.detune.value =
      bus === "music" ? Math.sin(this.step) * this.tension * 25 : 0;
    filter.type = "lowpass";
    filter.frequency.value =
      bus === "voice" ? 1800 : 5000 - this.tension * 1000;
    g.gain.setValueAtTime(0.00001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    o.connect(filter).connect(g).connect(this.buses[bus]);
    o.start(at);
    o.stop(at + duration + 0.02);
    o.onended = () => {
      o.disconnect();
      filter.disconnect();
      g.disconnect();
    };
  }
  sfx(name: string) {
    if (
      [
        "open",
        "pin",
        "deleted",
        "recovered",
        "door",
        "glitch",
        "lockdown",
        "thunk",
      ].includes(name)
    )
      this.noiseBurst(
        name === "door" ? 4000 : name === "pin" ? 2000 : name === "thunk" ? 600 : 3000,
        name === "glitch" ? 0.2 : 0.045,
        name === "glitch" ? 0.025 : 0.012,
      );
    const r = recipes[name] || recipes.click;
    if (name === "hover") {
      if (performance.now() - this.lastHover < 60) return;
      this.lastHover = performance.now();
    }
    this.tone(
      r[0],
      r[1],
      r[2],
      name === "hover" || name === "click" ? "ui" : "sfx",
      r[3] || "sine",
      name === "hover"
        ? 0.015
        : name === "led"
          ? 0.001
          : name === "chime"
            ? 0.035
            : 0.09,
    );
    if (name === "notification" || name === "solved" || name === "unlock")
      for (let i = 1; i < 4; i++)
        this.tone(
          r[0] * [1, 1.25, 1.5, 2][i],
          r[0] * [1, 1.25, 1.5, 2][i],
          0.65,
          "sfx",
          "sine",
          0.04,
          i * 0.09,
        );
  }
  setTrack(track: Track, tension = 0) {
    this.track = track;
    this.tension = tension;
    if (!this.ctx) return;
    this.weatherStop?.();
    this.weatherStop =
      tension >= 0.6 ? this.recordingBed("rain", "ambience") : null;
    if (this.timer) clearInterval(this.timer);
    this.step = 0;
    this.timer = setInterval(() => {
      const pattern = tracks[track];
      let midi = pattern.notes[this.step++ % pattern.notes.length];
      if (!midi) return;
      if (tension && this.step % 12 === 0) midi--;
      const freq = 440 * 2 ** ((midi - 69) / 12);
      this.tone(freq, freq, 2.5, "music", "sine", 0.06);
      this.tone(freq * 2, freq * 2, 1.2, "music", "sine", 0.012);
      if (this.step % 4 === 0)
        this.tone(freq / 4, freq / 4, 3, "music", "triangle", 0.018);
    }, 60000 / tracks[track].bpm);
  }
  duck(bus: Bus, amount: number, ms: number) {
    if (!this.ctx) return;
    const gain = this.buses[bus].gain;
    gain.setTargetAtTime(
      (this.volumes[bus] / 100) * (1 - amount),
      this.ctx.currentTime,
      0.1,
    );
    gain.setTargetAtTime(
      this.volumes[bus] / 100,
      this.ctx.currentTime + ms / 1000,
      0.8,
    );
  }
  /** Silence every bus except `keep` for `ms` (set-piece holds). */
  silence(ms: number, keep: Bus[] = []) {
    for (const bus of ["sfx", "ui", "music", "ambience", "voice"] as Bus[])
      if (!keep.includes(bus)) this.duck(bus, 1, ms);
  }
  /** Bring a ducked bus straight back (a set piece's own sound is next). */
  restore(bus: Bus) {
    if (!this.ctx) return;
    const gain = this.buses[bus].gain;
    gain.cancelScheduledValues(this.ctx.currentTime);
    gain.setTargetAtTime(this.volumes[bus] / 100, this.ctx.currentTime, 0.02);
  }
  voice(character = "Wren") {
    const pitch: Record<string, number> = {
      Wren: 520,
      Callie: 440,
      Tess: 440,
      Marcus: 180,
      Devan: 260,
      Owen: 200,
      Kessler: 210,
      Okafor: 380,
      Reyes: 240,
    };
    const f = (pitch[character] || 440) * (1 + (Math.random() - 0.5) * 0.16);
    this.tone(
      f,
      f,
      0.055,
      "voice",
      character === "Wren" ? "triangle" : "sine",
      0.035,
    );
  }
  noiseBurst(frequency: number, duration: number, volume: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const b = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * duration),
        ctx.sampleRate,
      ),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = b;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.buses.sfx);
    source.start();
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }
  recordingBed(kind: "rain" | "festival" | "room", bus: Bus = "voice") {
    const ctx = this.ctx;
    if (!ctx) return () => {};
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * (0.6 + Math.sin(i / 9000) * 0.2);
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = b;
    source.loop = true;
    filter.type = kind === "rain" ? "highpass" : "bandpass";
    filter.frequency.value =
      kind === "rain" ? 1000 : kind === "festival" ? 700 : 300;
    gain.gain.value = kind === "room" ? 0.002 : kind === "rain" ? 0.009 : 0.013;
    source.connect(filter).connect(gain).connect(this.buses[bus]);
    source.start();
    let step = 0;
    const band =
      kind === "festival"
        ? setInterval(() => {
            const midi = [60, 64, 67, 64, 65, 69, 67, 60][step++ % 8],
              f = 440 * 2 ** ((midi - 69) / 12);
            this.tone(f, f, 0.24, "voice", "sawtooth", 0.006);
          }, 600)
        : null;
    return () => {
      source.stop();
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      if (band) clearInterval(band);
    };
  }
  ambience() {
    if (!this.ctx) return;
    const n = this.ctx.sampleRate * 3,
      b = this.ctx.createBuffer(1, n, this.ctx.sampleRate),
      d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      last = (last + Math.random() * 0.04 - 0.02) / 1.02;
      d[i] = last;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    src.connect(gain).connect(this.buses.ambience);
    src.start();
  }
  playBuffer(samples: Float32Array, offset = 0) {
    if (!this.ctx) return null;
    const b = this.ctx.createBuffer(1, samples.length, 48000);
    b.getChannelData(0).set(samples);
    const source = this.ctx.createBufferSource();
    source.buffer = b;
    source.connect(this.buses.voice);
    source.start(0, offset);
    return source;
  }
}
export const audio = new AudioEngine();
