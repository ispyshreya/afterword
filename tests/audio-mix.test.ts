// Roadmap 3.5 and requirements matrix E4-E7, E9: procedural music, every
// SFX recipe, ambience by level, the mix and the Sound Test.
import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  barLength,
  decayAt,
  loopEvents,
  loopSeconds,
  NoteEvent,
  parseBar,
  parseChord,
  soundTestTracks,
  tensionParams,
  trackList,
  trackParams,
  trackSpecs,
  VARIATIONS,
} from "../src/engine/audio/music";
import {
  recipes,
  specSfxTable,
  soundTestSfx,
  wipeTickHz,
  ToneLayer,
} from "../src/engine/audio/sfx";
import {
  ambienceLayers,
  ambienceMix,
  ROOM_TONE_CUTOFF,
  ROOM_TONE_DB,
} from "../src/engine/audio/ambience";
import { blipVoice, blipVoices } from "../src/engine/audio/voiceBlips";
import {
  busTrimDb,
  ceilingCurve,
  CEILING,
  CROSSFADE_SECONDS,
  duckLevel,
  duckSchedule,
  limiter,
} from "../src/engine/audio/mix";
import { AudioEngine } from "../src/engine/audio/AudioEngine";
import SoundTest, { soundTestItems } from "../src/apps/Settings/SoundTest";
import { FakeContext, FakeNode } from "./fixtures/fakeAudio";

const fixed = () => 0.5;
const melodic = trackList.filter((t) => !t.generative);
const signature = (events: NoteEvent[]) =>
  events.map((e) => `${Math.round(e.beat * 4)}:${e.midi}:${e.voice}`).join(" ");
const melodyOf = (events: NoteEvent[], lead: string) =>
  events.filter((e) => e.voice === lead && e.vel > 0.5);

describe("music: seven procedural tracks built to the spec", () => {
  test("seven tracks at the spec's tempos, in Sound Test order", () => {
    expect(soundTestTracks).toEqual([
      "Gentle Goodbye",
      "Low Tide",
      "Undertow",
      "Executor",
      "TIDEPOOL",
      "Wipe",
      "The Lantern",
    ]);
    const bpm = Object.fromEntries(trackList.map((t) => [t.id, t.bpm]));
    expect(bpm).toMatchObject({
      "Gentle Goodbye": 84,
      "Low Tide": 72,
      Undertow: 66,
      Executor: 58,
      Wipe: 120,
    });
    // C major, F major, D minor.
    expect(trackSpecs["Gentle Goodbye"].tonic).toBe(0);
    expect(trackSpecs["Low Tide"].tonic).toBe(5);
    expect(trackSpecs.Undertow.tonic).toBe(2);
  });

  test("every melodic track has at least 16 bars, one chord per bar, and full bars", () => {
    for (const t of melodic) {
      expect(t.melody.length, t.id).toBeGreaterThanOrEqual(16);
      expect(t.chords.length, t.id).toBe(t.melody.length);
      for (const bar of t.melody)
        expect(barLength(bar), `${t.id} ${bar}`).toBe(t.beatsPerBar);
      for (const chord of t.chords)
        expect(() => parseChord(chord)).not.toThrow();
      // A real melody, not a repeated cell.
      expect(new Set(t.melody).size, t.id).toBeGreaterThanOrEqual(12);
      const pitches = t.melody
        .flatMap((b) => parseBar(b).map((n) => n.midi))
        .filter((m) => m !== null);
      expect(new Set(pitches).size, t.id).toBeGreaterThanOrEqual(7);
      expect(new Set(t.chords).size, t.id).toBeGreaterThanOrEqual(4);
    }
  });

  test("tracks are layered from the spec's voices", () => {
    const has = (id: keyof typeof trackSpecs, voices: string[]) => {
      const used = new Set(
        loopEvents(trackSpecs[id], 0, 0).map((e) => e.voice),
      );
      for (const v of voices)
        expect(used.has(v as never), `${id} ${v}`).toBe(true);
    };
    has("Gentle Goodbye", ["musicBox", "pad", "sub"]);
    has("Low Tide", ["toyPiano", "pad", "sub"]);
    expect(trackSpecs["Low Tide"].crackle).toBe(true);
    has("Undertow", ["musicBox", "pad", "sub"]);
    has("Executor", ["drone", "musicBox", "pad"]);
    has("Wipe", ["sub", "heart", "riser", "musicBox"]);
    has("The Lantern", ["musicBox", "pad"]);
    const tide = loopEvents(trackSpecs.TIDEPOOL, 0, 1);
    expect(new Set(tide.map((e) => e.voice))).toEqual(new Set(["musicBox"]));
  });

  test("each pass through the loop is varied", () => {
    for (const t of melodic) {
      const passes = Array.from({ length: VARIATIONS }, (_, loop) =>
        signature(loopEvents(t, loop, 0)),
      );
      expect(new Set(passes).size, t.id).toBe(VARIATIONS);
    }
  });

  test("tension maps detune, cutoff, wrong notes and tempo across the spec's ranges", () => {
    expect(tensionParams(0)).toEqual({
      padDetune: 0,
      cutoff: 2200,
      wrongChance: 0,
      tempo: 1,
    });
    const top = tensionParams(1);
    expect(top.padDetune).toBe(25);
    expect(top.cutoff).toBeCloseTo(700, 6);
    expect(top.wrongChance).toBe(1 / 8);
    expect(top.tempo).toBeCloseTo(0.85, 10);
    const mid = tensionParams(0.5);
    expect(mid.cutoff).toBeLessThan(2200);
    expect(mid.cutoff).toBeGreaterThan(700);
    const t = trackSpecs["Low Tide"];
    expect(loopSeconds(t, 1)).toBeCloseTo(loopSeconds(t, 0) / 0.85, 6);
    // 16 bars at 72 BPM before the loop comes round.
    expect(loopSeconds(t, 0)).toBeCloseTo((16 * 4 * 60) / 72, 6);
  });

  test("wrong notes: none at rest, about 1 in 12 in the minor track, more with tension", () => {
    const wrongShare = (id: keyof typeof trackSpecs, tension: number) => {
      let wrong = 0,
        all = 0;
      for (let loop = 0; loop < 40; loop++)
        for (const e of loopEvents(trackSpecs[id], loop, tension))
          if (e.voice === trackSpecs[id].lead && e.vel > 0.5) {
            all++;
            if (e.wrong) wrong++;
          }
      return wrong / all;
    };
    expect(wrongShare("Low Tide", 0)).toBe(0);
    expect(wrongShare("Undertow", 0)).toBeGreaterThan(0.05);
    expect(wrongShare("Undertow", 0)).toBeLessThan(0.12);
    expect(wrongShare("Low Tide", 1)).toBeGreaterThan(0.08);
    expect(trackParams(trackSpecs.Undertow, 0).wrongChance).toBeCloseTo(
      1 / 12,
      10,
    );
    // Slipped notes move exactly a semitone.
    const plain = melodyOf(loopEvents(trackSpecs.Undertow, 3, 0), "musicBox");
    for (const e of plain.filter((n) => n.wrong)) {
      const written = parseBar(trackSpecs.Undertow.melody[e.bar])
        .map((n) => n.midi)
        .filter((m): m is number => m !== null);
      expect(written.some((m) => Math.abs(m - e.midi) === 1)).toBe(true);
    }
  });

  test("the drone track's pad stays detuned at least 18 cents and wobbles", () => {
    const e = trackSpecs.Executor;
    expect(trackParams(e, 0).padDetune).toBe(18);
    expect(trackParams(e, 1).padDetune).toBe(25);
    expect(e.padWobble).toBe(true);
  });

  test("track 7 reprises track 2's tune in tune and comes home; track 2 never does", () => {
    const tide = trackSpecs["Low Tide"],
      lantern = trackSpecs["The Lantern"];
    expect(lantern.melody.slice(0, 15)).toEqual(tide.melody.slice(0, 15));
    const lastNote = (bars: string[]) => {
      const notes = bars
        .flatMap((b) => parseBar(b))
        .filter((n) => n.midi !== null);
      return notes[notes.length - 1].midi! % 12;
    };
    expect(lastNote(tide.melody)).not.toBe(tide.tonic);
    expect(lastNote(lantern.melody)).toBe(lantern.tonic);
    // In tune whatever the tension.
    expect(trackParams(lantern, 1)).toMatchObject({ wrongChance: 0, tempo: 1 });
    for (let loop = 0; loop < 8; loop++)
      expect(loopEvents(lantern, loop, 1).some((n) => n.wrong)).toBe(false);
  });

  test("the countdown track keeps a 120 BPM pulse and its tune falls apart over time", () => {
    const w = trackSpecs.Wipe;
    expect(trackParams(w, 1).tempo).toBe(1);
    const events = loopEvents(w, 0, 1);
    const subs = events
      .filter((e) => e.voice === "sub")
      .map((e) => Math.round(e.beat));
    expect(new Set(subs).size).toBe(16 * 2 * 4);
    expect(events.filter((e) => e.voice === "heart").length).toBeGreaterThan(
      50,
    );
    // The melody is the warm tune, slowed to half speed.
    expect(w.melody).toEqual(trackSpecs["Low Tide"].melody);
    expect(w.stretch).toBe(2);
    expect(decayAt(w, 0, 0)).toBe(0);
    expect(decayAt(w, 10, 0)).toBe(1);
    const broken = (loop: number) => {
      const lead = loopEvents(w, loop, 0).filter(
        (e) => e.voice === "musicBox" && e.vel > 0.5,
      );
      return {
        wrong: lead.filter((e) => e.wrong).length / lead.length,
        count: lead.length,
        detune: Math.max(...lead.map((e) => Math.abs(e.detune ?? 0))),
      };
    };
    const first = broken(0),
      last = broken(4);
    expect(last.wrong).toBeGreaterThan(first.wrong + 0.15);
    expect(last.count).toBeLessThan(first.count);
    expect(last.detune).toBeGreaterThan(first.detune);
  });

  test("the near-silent track plays one pentatonic note every 4 to 7 seconds", () => {
    const t = trackSpecs.TIDEPOOL;
    const pentatonic = new Set([2, 5, 7, 9, 0]);
    for (let loop = 0; loop < 5; loop++) {
      const events = loopEvents(t, loop, 1);
      const seconds = events.map((e) => (e.beat * 60) / t.bpm);
      for (let i = 1; i < seconds.length; i++) {
        expect(seconds[i] - seconds[i - 1]).toBeGreaterThanOrEqual(4);
        expect(seconds[i] - seconds[i - 1]).toBeLessThanOrEqual(7);
      }
      for (const e of events) expect(pentatonic.has(e.midi % 12)).toBe(true);
    }
    expect(t.reverb.seconds).toBeGreaterThanOrEqual(5);
    expect(signature(loopEvents(t, 0, 1))).not.toBe(
      signature(loopEvents(t, 1, 1)),
    );
  });
});

describe("SFX: every recipe in the spec's table", () => {
  const tones = (name: string, params?: { progress?: number }) =>
    recipes[name](fixed, params).layers.filter(
      (l): l is ToneLayer => l.kind === "tone",
    );

  test("every row of the table has a recipe that makes sound", () => {
    expect(specSfxTable).toHaveLength(24);
    for (const [, name] of specSfxTable) {
      const recipe = recipes[name]?.(Math.random, { progress: 0.5 });
      expect(recipe, name).toBeDefined();
      expect(recipe.layers.length, name).toBeGreaterThan(0);
    }
    for (const name of soundTestSfx) expect(recipes[name], name).toBeDefined();
  });

  test("click, hover and the webcam tick match their recipes", () => {
    expect(tones("click")).toEqual([
      expect.objectContaining({
        wave: "sine",
        from: 1200,
        dur: 0.018,
        db: -18,
      }),
    ]);
    expect(recipes.hover(fixed)).toMatchObject({ bus: "ui", throttleMs: 60 });
    expect(tones("hover")[0]).toMatchObject({
      from: 2400,
      dur: 0.008,
      db: -30,
    });
    expect(tones("led")[0]).toMatchObject({ from: 6000, dur: 0.005, db: -36 });
  });

  test("double-click, window open and close, minimize", () => {
    const [a, b] = tones("doubleClick");
    expect([a.from, b.from, a.dur, b.dur]).toEqual([880, 1320, 0.03, 0.03]);
    expect((b.at ?? 0) - a.dur).toBeCloseTo(0.025, 10);
    const open = recipes.open(fixed).layers;
    expect(open[0]).toMatchObject({
      wave: "triangle",
      from: 520,
      to: 780,
      dur: 0.09,
    });
    expect(open[1]).toMatchObject({
      kind: "noise",
      filter: { type: "bandpass", freq: 3000 },
    });
    expect(tones("close")[0]).toMatchObject({ from: 700, to: 420, dur: 0.08 });
    const min = tones("minimize");
    expect(min).toHaveLength(3);
    expect(min[0].from).toBeGreaterThan(min[1].from);
    expect(min[1].from).toBeGreaterThan(min[2].from);
    for (const n of min) expect(n.harmonic2Db).toBe(-12);
  });

  test("error, notification and chat bloops", () => {
    const [e1, e2] = tones("error");
    expect(e1.wave).toBe("square");
    expect(e1.filter).toMatchObject({ type: "lowpass", freq: 1800 });
    expect(12 * Math.log2(e2.from / e1.from)).toBeCloseTo(1, 6);
    const chime = tones("notification");
    expect(chime.map((n) => Math.round(n.from))).toEqual([1047, 1319, 1568]);
    expect(chime.map((n) => n.at)).toEqual([0, 0.06, 0.12]);
    expect(chime[0].dur).toBe(0.8);
    const [inn] = tones("chat"),
      [out] = tones("out");
    expect([inn.from, inn.to, inn.dur]).toEqual([660, 520, 0.07]);
    expect(out.from / inn.from).toBeCloseTo(4 / 3, 10);
  });

  test("pinning, deductions and unlocking", () => {
    const pin = recipes.pin(fixed).layers;
    expect(pin[0]).toMatchObject({
      kind: "noise",
      filter: { type: "highpass", freq: 2000 },
    });
    const solved = tones("solved");
    const box = solved.filter((n) => n.harmonic2Db === -12);
    expect(box).toHaveLength(4);
    expect(box.every((n, i) => i === 0 || n.from > box[i - 1].from)).toBe(true);
    expect(solved.find((n) => n.from === 90)).toMatchObject({ dur: 0.08 });
    expect(tones("wrong")[0]).toMatchObject({
      wave: "sawtooth",
      from: 110,
      dur: 0.16,
      filter: { freq: 600 },
    });
    const unlock = tones("unlock");
    const arp = unlock.filter((n) => n.harmonic2Db === -12).map((n) => n.from);
    expect(arp[arp.length - 1] / arp[0]).toBeCloseTo(4, 6);
    expect(unlock.filter((n) => n.tremolo).length).toBeGreaterThanOrEqual(2);
  });

  test("delete is a three-burst crumple and recover plays it backwards with a chime", () => {
    const del = recipes.deleted(Math.random).layers;
    expect(del).toHaveLength(3);
    expect(
      new Set(del.map((l) => (l.kind === "noise" ? l.filter.freq : 0))).size,
    ).toBe(3);
    const rec = recipes.recovered(fixed).layers;
    expect(rec.filter((l) => l.kind === "noise")).toHaveLength(3);
    expect(rec.filter((l) => l.kind === "tone").length).toBeGreaterThan(0);
  });

  test("the mechanical sounds", () => {
    const door = recipes.door(fixed).layers;
    expect(door[0]).toMatchObject({ wave: "sine", from: 70, dur: 0.06 });
    expect(door[1]).toMatchObject({
      kind: "noise",
      dur: 0.015,
      filter: { freq: 4000 },
    });
    expect(door[2]).toMatchObject({
      wave: "sawtooth",
      from: 180,
      to: 140,
      dur: 0.3,
      filter: { type: "lowpass" },
    });
    const [t1, t2] = tones("heartbeat");
    expect([t1.from, t2.from, t2.at]).toEqual([55, 50, 0.09]);
    expect(tones("beep")[0]).toMatchObject({ from: 1000, dur: 0.06 });
    const glitch = recipes.glitch(Math.random).layers;
    expect(glitch[0]).toMatchObject({ kind: "noise", crush: 3 });
    expect(
      glitch
        .slice(1)
        .every(
          (l) =>
            l.kind === "tone" && l.wave === "square" && l.pan !== undefined,
        ),
    ).toBe(true);
    const glitchLength = Math.max(...glitch.map((l) => (l.at ?? 0) + l.dur));
    expect(glitchLength).toBeGreaterThanOrEqual(0.12);
    expect(glitchLength).toBeLessThanOrEqual(0.3);
    const lock = recipes.lockdown(fixed).layers;
    expect(lock.some((l) => l.kind === "noise")).toBe(true);
    expect(lock.some((l) => l.kind === "tone" && l.from === 120)).toBe(true);
    expect(lock.some((l) => l.kind === "tone" && l.to < l.from)).toBe(true);
  });

  test("typing clicks are soft filtered noise and the countdown tick drops in pitch", () => {
    expect(recipes.typing(Math.random).layers[0]).toMatchObject({
      kind: "noise",
    });
    expect(wipeTickHz(0)).toBeGreaterThan(wipeTickHz(0.5));
    expect(wipeTickHz(0.5)).toBeGreaterThan(wipeTickHz(1));
    expect(tones("wipe", { progress: 1 })[0].from).toBeCloseTo(600, 6);
  });
});

describe("ambience follows the corruption level", () => {
  test("room tone and fan always; birds early; rain from 3; foghorn at 4 and 5", () => {
    expect(ambienceLayers).toEqual(["room", "fan", "birds", "rain", "foghorn"]);
    expect(ROOM_TONE_DB).toBe(-38);
    expect(ROOM_TONE_CUTOFF).toBe(300);
    const mixes = [0, 1, 2, 3, 4, 5].map((l) => ambienceMix(l));
    for (const m of mixes) {
      expect(m.room).toBe(1);
      expect(m.fan).toBeGreaterThan(0);
    }
    expect(mixes.map((m) => m.birds !== null)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(mixes.map((m) => m.rain > 0)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(mixes[4].rain).toBeGreaterThan(mixes[3].rain);
    expect(mixes[5].rain).toBeGreaterThan(mixes[4].rain);
    expect(mixes.map((m) => m.foghorn !== null)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(mixes[4].foghorn).toEqual([60, 90]);
  });
});

describe("voice blips", () => {
  test("each character has the spec's blip voice", () => {
    expect(blipVoice("Wren")).toMatchObject({
      wave: "triangle",
      base: 520,
      jitter: 0.08,
      ms: 55,
    });
    expect(blipVoice("Tess")).toMatchObject({
      wave: "sine",
      base: 440,
      ms: 70,
      breathDb: -24,
    });
    expect(blipVoice("Callie")).toBe(blipVoice("Tess"));
    expect(blipVoice("Marcus")).toMatchObject({
      wave: "square",
      base: 180,
      ms: 65,
      jitter: 0,
      filter: { freq: 1000 },
    });
    expect(blipVoice("Devan")).toMatchObject({
      wave: "sawtooth",
      base: 260,
      clipped: true,
    });
    expect(blipVoice("Owen")).toMatchObject({
      wave: "sine",
      base: 200,
      ms: 80,
    });
    expect(blipVoice("Kessler")).toMatchObject({
      base: 210,
      ms: 75,
      reverb: true,
    });
    expect(blipVoice("Okafor")).toMatchObject({
      wave: "triangle",
      base: 380,
      ms: 75,
    });
    expect(blipVoice("Reyes")).toMatchObject({
      wave: "sine",
      base: 240,
      tape: true,
    });
    expect(Object.keys(blipVoices).length).toBeGreaterThanOrEqual(9);
  });
});

describe("the mix", () => {
  test("voices on top, UI clicks subtle, music under the voices", () => {
    expect(busTrimDb.voice).toBeGreaterThan(busTrimDb.music);
    expect(busTrimDb.voice).toBeGreaterThan(busTrimDb.ui);
    expect(busTrimDb.ui).toBeLessThan(busTrimDb.sfx);
  });

  test("a short limiter and a ceiling below 0 dBFS", () => {
    expect(limiter.attack).toBeLessThanOrEqual(0.005);
    expect(limiter.release).toBeLessThanOrEqual(0.1);
    expect(limiter.ratio).toBeGreaterThanOrEqual(20);
    const curve = ceilingCurve();
    const peak = Math.max(...Array.from(curve, Math.abs));
    expect(peak).toBeLessThanOrEqual(CEILING);
    expect(peak).toBeLessThan(1);
    for (let i = 1; i < curve.length; i++)
      expect(curve[i]).toBeGreaterThanOrEqual(curve[i - 1]);
    // Untouched below the knee.
    const mid = (curve.length - 1) / 2;
    expect(curve[Math.round(mid + mid * 0.5)]).toBeCloseTo(0.5, 2);
  });

  test("a short duck never lifts a longer silence early", () => {
    const ducks = [
      { amount: 1, until: 10 },
      { amount: 0.45, until: 2 },
    ];
    expect(duckLevel(ducks, 1)).toBe(0);
    expect(duckLevel(ducks, 5)).toBe(0);
    expect(duckLevel(ducks, 11)).toBe(1);
    expect(duckSchedule(ducks, 0)).toEqual([
      { at: 0, level: 0 },
      { at: 10, level: 1 },
    ]);
    expect(duckSchedule([{ amount: 0.45, until: 0.3 }], 0)).toEqual([
      { at: 0, level: 0.55 },
      { at: 0.3, level: 1 },
    ]);
  });
});

describe("the engine graph", () => {
  const boot = () => {
    const ctx = new FakeContext();
    const engine = new AudioEngine();
    engine.attach(ctx as unknown as BaseAudioContext);
    return { ctx, engine };
  };
  const players = (engine: AudioEngine) =>
    engine as unknown as {
      player: { spec: { id: string }; out: FakeNode } | null;
    };

  test("buses run through a compressor, the master, a limiter and a ceiling", () => {
    const { ctx, engine } = boot();
    const [glueNode, limiterNode] = ctx.of("compressor");
    const master = glueNode.outputs[0] as FakeNode;
    expect(master).toBe(engine.master as unknown as FakeNode);
    expect(master.outputs[0]).toBe(limiterNode);
    const shaper = limiterNode.outputs[0] as FakeNode;
    expect(shaper.kind).toBe("shaper");
    expect(shaper.outputs[0]).toBe(ctx.destination);
    expect(limiterNode.attack.value).toBe(limiter.attack);
  });

  test(`a track change cross-fades over ${CROSSFADE_SECONDS} seconds`, () => {
    const { ctx, engine } = boot();
    engine.setTrack("Low Tide", 0);
    const before = players(engine).player!;
    ctx.currentTime = 30;
    engine.setTrack("Undertow", 0.6);
    const after = players(engine).player!;
    expect(after).not.toBe(before);
    expect(after.spec.id).toBe("Undertow");
    const fadeOut = before.out.gain.calls
      .filter((c) => c.method === "linear")
      .pop()!;
    expect(fadeOut.value).toBe(0);
    expect(fadeOut.at - 30).toBeCloseTo(CROSSFADE_SECONDS, 1);
    const fadeIn = after.out.gain.calls
      .filter((c) => c.method === "linear")
      .pop()!;
    expect(fadeIn.value).toBeGreaterThan(0);
    expect(fadeIn.at - 30).toBeCloseTo(CROSSFADE_SECONDS, 1);
  });

  test("the same track at a new tension keeps playing instead of restarting", () => {
    const { ctx, engine } = boot();
    engine.setTrack("Undertow", 0.4);
    const first = players(engine).player;
    ctx.currentTime = 12;
    engine.setTrack("Undertow", 0.6);
    expect(players(engine).player).toBe(first);
  });

  test("set-piece silences take every bus fully down, and voices dip the music", () => {
    const { ctx, engine } = boot();
    const ducks = (engine as unknown as { ducks: Record<string, FakeNode> })
      .ducks;
    engine.silence(2000, ["sfx"]);
    expect(
      ducks.music.gain.calls.find((c) => c.method === "target")?.value,
    ).toBe(0);
    expect(ducks.sfx.gain.calls.length).toBe(0);
    ctx.currentTime = 0.5;
    engine.voice("Wren");
    // The silence still holds after the voice duck.
    const calls = ducks.music.gain.calls;
    const lastCancel = calls.map((c) => c.method).lastIndexOf("cancel");
    expect(calls[lastCancel].at).toBe(0.5);
    const targets = calls
      .slice(lastCancel)
      .filter((c) => c.method === "target");
    expect(targets[0].value).toBe(0);
    expect(targets[targets.length - 1]).toMatchObject({ value: 1 });
    expect(targets[targets.length - 1].at).toBeCloseTo(2, 6);
  });

  test("the Sound Test plays a track in place of the game's and gives it back", () => {
    const { engine } = boot();
    engine.setTrack("Low Tide", 0);
    engine.preview({ kind: "track", index: 2 });
    expect(players(engine).player!.spec.id).toBe(soundTestTracks[2]);
    // The game asking for music while the test plays doesn't interrupt it.
    engine.setTrack("Executor", 0.8);
    expect(players(engine).player!.spec.id).toBe(soundTestTracks[2]);
    engine.stopPreview();
    expect(players(engine).player!.spec.id).toBe("Executor");
  });
});

describe("Sound Test screen", () => {
  test("uses neutral labels only", () => {
    const labels = soundTestItems.map((i) => i.label);
    expect(labels).toEqual([
      "Track 1",
      "Track 2",
      "Track 3",
      "Track 4",
      "Track 5",
      "Track 6",
      "Track 7",
      "Ambience A",
      "Ambience B",
      "Ambience C",
      "Ambience D",
      "Ambience E",
      "UI sounds",
    ]);
    const html = renderToStaticMarkup(createElement(SoundTest));
    for (const label of labels) expect(html).toContain(`>${label}<`);
    const visible = html.replace(/<[^>]+>/g, " ");
    // No track title, layer name, sound name or character name on screen.
    const words = [
      ...trackList.map((t) => t.id),
      ...ambienceLayers,
      ...Object.keys(recipes),
      ...Object.keys(blipVoices),
      "rain",
      "bird",
      "fog",
    ];
    for (const w of words)
      expect(visible.toLowerCase(), w).not.toContain(w.toLowerCase());
  });

  test("is part of Settings", () => {
    expect(readFileSync("src/apps/Settings/Settings.tsx", "utf8")).toContain(
      "<SoundTest />",
    );
  });
});

describe("silence is a tool", () => {
  test("the four silent moments in the spec keep the music fully down", async () => {
    const { setPieces } = await import("../src/content/setpieces");
    const pieces = Object.values(setPieces);
    const reveals = pieces.filter((p) => p.kind === "reveal");
    expect(reveals).toHaveLength(2);
    for (const p of reveals) expect(p.silenceMs).toBeGreaterThanOrEqual(2000);
    const chime = pieces.find((p) => p.kind === "effect" && p.sfx === "chime");
    expect(chime && chime.kind === "effect" && chime.silenceMs).toBe(10000);
    // The monitor replay silences everything but its own beeps.
    expect(readFileSync("src/apps/Pulse/Pulse.tsx", "utf8")).toMatch(
      /audio\.silence\([^)]*\["sfx"\]\)/,
    );
    const effects = readFileSync("src/engine/vfx/StoryEffects.tsx", "utf8");
    expect(effects).toContain("audio.silence(p.silenceMs");
    expect(effects).toContain('audio.duck("music", 1, p.silenceMs)');
  });
});

describe("every sound in the table is used by the game", () => {
  test("each recipe is called from a component or system", () => {
    // Every source file outside the audio engine itself.
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(join(dir, e.name))
          : /\.tsx?$/.test(e.name)
            ? [join(dir, e.name)]
            : [],
      );
    const sources = walk("src")
      .filter((p) => !p.includes(join("engine", "audio")))
      .map((p) => readFileSync(p, "utf8"))
      .join("\n");
    for (const [, name] of specSfxTable) {
      if (name === "typing") {
        expect(sources).toContain("audio.typing(true)");
        continue;
      }
      expect(sources, name).toMatch(
        new RegExp(`sfx\\([^)]*"${name}"|sfx: "${name}"`),
      );
    }
  });
});
