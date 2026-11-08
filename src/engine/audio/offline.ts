/**
 * Offline renders of the real mix graph, for scripts/verify-audio.ts. Each
 * scene builds a fresh AudioEngine on an OfflineAudioContext, schedules the
 * sounds in audio time, renders, and reports levels. Nothing here runs in
 * the game.
 */
import { AudioEngine } from "./AudioEngine";
import { trackSpecs, TrackId, soundTestTracks } from "./music";
import { specSfxTable, soundTestSfx } from "./sfx";
import { AmbienceLayer, ambienceLayers } from "./ambience";
import { transcriptLines } from "./transcript";
import { content } from "../../content";
import { ContentItem } from "../../content/types";
import {
  audioProfile,
  GUEST_VOICE,
  transcriptVoices,
  voiceAt,
} from "../../content/media";
import { blipVoices } from "./voiceBlips";

export type Levels = {
  /** Highest absolute sample, both channels. */
  peak: number;
  peakDb: number;
  rmsDb: number;
  /** Loudest 400 ms window. */
  maxWindowDb: number;
  /** Quietest 400 ms window after the first second. */
  minWindowDb: number;
  /** Windows (400 ms) as dB, for timing checks. */
  windows: number[];
};

type Scene = {
  seconds: number;
  volumes: Record<string, number>;
  track?: TrackId;
  tension?: number;
  /** Ambience layers to solo (else the level's own mix). */
  ambienceSolo?: AmbienceLayer;
  sfx?: { name: string; at: number; progress?: number }[];
  voice?: { character: string; at: number; pitch?: number }[];
  beds?: ("rain" | "festival" | "room")[];
  /** At this time, switch to `then` track (tests the cross-fade). */
  switchAt?: { at: number; track: TrackId };
};

const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -200);

function measure(buffer: AudioBuffer): Levels {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  );
  const n = buffer.length,
    win = Math.floor(buffer.sampleRate * 0.4);
  let peak = 0,
    sum = 0;
  const windows: number[] = [];
  let wsum = 0,
    wcount = 0;
  for (let i = 0; i < n; i++) {
    let s2 = 0;
    for (const c of channels) {
      const v = c[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      s2 += v * v;
    }
    s2 /= channels.length;
    sum += s2;
    wsum += s2;
    if (++wcount === win) {
      windows.push(db(Math.sqrt(wsum / win)));
      wsum = 0;
      wcount = 0;
    }
  }
  const after = windows.slice(Math.ceil(1 / 0.4));
  return {
    peak,
    peakDb: db(peak),
    rmsDb: db(Math.sqrt(sum / n)),
    maxWindowDb: Math.max(...windows),
    minWindowDb: after.length ? Math.min(...after) : -200,
    windows,
  };
}

const silentVolumes = {
  master: 100,
  music: 0,
  sfx: 0,
  ui: 0,
  ambience: 0,
  voice: 0,
};

export async function renderScene(scene: Scene): Promise<Levels> {
  const rate = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * scene.seconds), rate);
  const engine = new AudioEngine();
  engine.volumes = { ...engine.volumes, ...scene.volumes };
  engine.tension = scene.tension ?? 0;
  if (scene.track) engine.track = scene.track;
  engine.attach(ctx);
  if (scene.ambienceSolo)
    engine.preview({ kind: "ambience", layer: scene.ambienceSolo });
  for (const s of scene.sfx ?? [])
    engine.sfx(s.name, { progress: s.progress }, s.at);
  for (const v of scene.voice ?? [])
    engine.voice(v.character, { delay: v.at, pitch: v.pitch });
  for (const bed of scene.beds ?? []) engine.recordingBed(bed);
  if (scene.switchAt) {
    const { at, track } = scene.switchAt;
    engine.pump(at + 0.6);
    void ctx.suspend(at).then(() => {
      engine.setTrack(track, scene.tension ?? 0);
      engine.pump(scene.seconds);
      void ctx.resume();
    });
  } else engine.pump(scene.seconds);
  const buffer = await ctx.startRendering();
  return measure(buffer);
}

const only = (bus: string, value = 100) => ({ ...silentVolumes, [bus]: value });
const everything = {
  master: 100,
  music: 100,
  sfx: 100,
  ui: 100,
  ambience: 100,
  voice: 100,
};
const defaults = {
  master: 60,
  music: 32,
  sfx: 55,
  ui: 55,
  ambience: 30,
  voice: 45,
};

/** A transcript typing at normal speed: one blip every 75 ms. */
const talking = (character: string, from: number, seconds: number) =>
  Array.from({ length: Math.floor(seconds / 0.075) }, (_, i) => ({
    character,
    at: from + i * 0.075,
  }));

/**
 * Recordings typed on at normal speed with their speakers' voices, exactly
 * as the live transcript dispatches them: one blip every third character in
 * the voice of whoever speaks it, nothing inside stage directions.
 */
function transcriptTurns(items: ContentItem[], from: number, seconds: number) {
  const events: { character: string; at: number; pitch: number }[] = [];
  // Each recording gets an equal share of the scene.
  const share = seconds / Math.max(1, items.length);
  for (const [k, item] of items.entries()) {
    const lines = transcriptLines(item.body),
      voices = transcriptVoices(lines, audioProfile(item).voice),
      start = from + k * share;
    let t = start;
    lines.forEach((line, i) => {
      for (let c = 2; c < line.length; c += 3) {
        if (t >= start + share) return;
        const v = voiceAt(voices[i], c);
        if (v.voice) events.push({ character: v.voice, at: t, pitch: v.pitch });
        t += 0.075;
      }
    });
  }
  return events;
}

/** Voices a recording's transcript selects, speaker by speaker. */
const voicesIn = (item: ContentItem) =>
  new Set(
    transcriptVoices(transcriptLines(item.body), audioProfile(item).voice)
      .flat()
      .map((s) => s.voice)
      .filter(Boolean),
  );
/**
 * Three recordings back to back: one where two characters with their own
 * recipes talk, an interview with a guest voice, and one in a tape recipe.
 */
function speakerSamples() {
  const recordings = content.filter((i) => i.kind === "audio");
  const tape = Object.keys(blipVoices).find((k) => blipVoices[k].tape)!;
  return [
    recordings.find((i) => {
      const v = voicesIn(i);
      return v.size >= 2 && !v.has(GUEST_VOICE);
    }),
    recordings.find((i) => voicesIn(i).has(GUEST_VOICE)),
    recordings.find((i) => audioProfile(i).voice === tape),
  ].filter((i): i is ContentItem => !!i);
}

/** Sound Test numbering: track(1) is "Track 1". */
const track = (n: number) => soundTestTracks[n - 1];
/** The near-silent track, used where a scene needs no music. */
const QUIET = track(5);

/** Every check the release needs, by neutral label. */
export async function runAll() {
  const report: Record<string, Levels | Record<string, Levels>> = {};
  const tracks: Record<string, Levels> = {};
  for (const [i, id] of soundTestTracks.entries())
    tracks[`Track ${i + 1}`] = await renderScene({
      seconds: 16,
      volumes: only("music"),
      track: id,
      tension: trackSpecs[id].nominalTension,
    });
  report.tracks = tracks;

  const ambience: Record<string, Levels> = {};
  for (const [i, layer] of ambienceLayers.entries())
    ambience[`Ambience ${"ABCDE"[i]}`] = await renderScene({
      seconds: 12,
      volumes: only("ambience"),
      track: QUIET,
      ambienceSolo: layer,
    });
  report.ambience = ambience;

  const sfx: Record<string, Levels> = {};
  for (const [, name] of specSfxTable)
    sfx[name] = await renderScene({
      seconds: 1.4,
      volumes: { ...only("sfx"), ui: 100 },
      track: QUIET,
      sfx: [{ name, at: 0.05, progress: 0.5 }],
    });
  report.sfx = sfx;

  report.voiceAlone = await renderScene({
    seconds: 6,
    volumes: only("voice"),
    track: QUIET,
    voice: talking("Wren", 0.5, 5),
  });
  // Speaker-by-speaker dispatch, as the live transcripts select voices.
  const turns = transcriptTurns(speakerSamples(), 0.5, 7.5);
  report.speakerTurns = await renderScene({
    seconds: 8,
    volumes: only("voice"),
    track: QUIET,
    voice: turns,
    beds: ["room"],
  });
  report.speakerTurnsStress = await renderScene({
    seconds: 8,
    volumes: everything,
    track: track(2),
    voice: turns,
    beds: ["room"],
  });
  // Equal sliders: the music the voice has to sit above.
  report.musicAlone = await renderScene({
    seconds: 6,
    volumes: only("music"),
    track: track(2),
  });
  report.defaultsVoice = await renderScene({
    seconds: 6,
    volumes: { ...defaults, music: 0, ambience: 0, sfx: 0, ui: 0 },
    track: QUIET,
    voice: talking("Wren", 0.5, 5),
  });
  report.defaultsMusic = await renderScene({
    seconds: 6,
    volumes: { ...defaults, voice: 0, ambience: 0, sfx: 0, ui: 0 },
    track: track(2),
  });
  report.clickAlone = await renderScene({
    seconds: 0.6,
    volumes: { ...silentVolumes, ui: 100 },
    track: QUIET,
    sfx: [{ name: "click", at: 0.05 }],
  });

  // Everything at once, every slider at 100: the limiter's worst case.
  const stressSfx = [] as { name: string; at: number; progress: number }[];
  for (let t = 0.2, i = 0; t < 11.5; t += 0.09, i++)
    stressSfx.push({
      name: soundTestSfx[i % soundTestSfx.length],
      at: t,
      progress: (i % 10) / 10,
    });
  const stress: Record<string, Levels> = {};
  for (const n of [6, 1, 4])
    stress[`Track ${n}`] = await renderScene({
      seconds: 12,
      volumes: everything,
      track: track(n),
      tension: 1,
      sfx: stressSfx,
      voice: [
        ...talking("Devan", 1, 4),
        ...talking("Kessler", 5, 3),
        ...talking("Tess", 8, 3),
      ],
      beds: ["festival", "rain", "room"],
    });
  report.stress = stress;

  // A cross-fade between two tracks never drops out.
  report.crossfade = await renderScene({
    seconds: 14,
    volumes: only("music"),
    track: track(2),
    switchAt: { at: 5, track: track(3) },
  });
  return report;
}
