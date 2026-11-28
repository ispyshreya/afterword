import { useEffect, useRef, useState } from "react";
import { newsKey } from "../../content/news";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { useGame } from "../../engine/state/store";
import { contentById, keyRecordingId, survivesWipe } from "../../content";
import { appItems, viewOf } from "../../content/visibility";
import { generateOutro, stft } from "../../engine/procedural/spectrogram";
import { audio } from "../../engine/audio/AudioEngine";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import TypedTranscript from "../../engine/audio/TypedTranscript";
import {
  audioProfile,
  PLAYBACK_RATES,
  playbackMode,
  transcriptVoices,
} from "../../content/media";
import {
  BACKMASK_FILE,
  BACKMASK_SECONDS,
  BACKMASK_WORDS,
} from "../../content/recovered";
import { revealedFlag } from "../../content";
import {
  backmaskRecording,
  forPlayback,
  heardAs,
} from "../../engine/procedural/backmask";
import { waveformPeaks } from "../../engine/procedural/waveform";
import { lineAt, transcriptLines } from "../../engine/audio/transcript";
import { vignetteBeats, vignetteVisible } from "../../engine/vfx/vignette";
import EpisodeVignette from "./EpisodeVignette";
export default function Waveline({ fileId }: { fileId?: string }) {
  const g = useGame();
  // The library list follows the shared visibility model, wipe included,
  // so an open window drops recordings batch by batch like the explorer.
  const listed = [
    ...appItems("Waveline", viewOf(g)),
    ...(g.mounted ? [contentById[keyRecordingId]] : []),
  ];
  // A recording opened from My Files plays here even if the library
  // doesn't list it (restored production tape, stems, cues), until the
  // wipe takes the file.
  const opened = fileId ? contentById[fileId] : undefined;
  const isNew = (id: string) => g.fresh.includes(newsKey("Waveline", id));
  // A recording opened from elsewhere is seen once it is on screen.
  const openedNew = !!fileId && isNew(fileId);
  useEffect(() => {
    if (openedNew && fileId) g.seen(newsKey("Waveline", fileId));
  }, [openedNew, fileId]);
  const all =
    opened?.kind === "audio" &&
    survivesWipe(opened, g.wipeSeconds) &&
    !listed.some((i) => i.id === opened.id)
      ? [opened, ...listed]
      : listed;
  // The flipped memo, once understood, opens the way it is understood;
  // everything else plays as recorded.
  const understood = (id: string) =>
    id === BACKMASK_FILE && g.flags.includes(revealedFlag(BACKMASK_WORDS));
  const first = fileId && contentById[fileId] ? fileId : all[0]?.id || "";
  const [selected, setSelected] = useState(first),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [spectral, setSpectral] = useState(false),
    [high, setHigh] = useState(true),
    // Playback direction and speed (the transport's Reverse and speed).
    [reverse, setReverse] = useState(() => understood(first)),
    [rate, setRate] = useState<number>(() => (understood(first) ? 0.5 : 1));
  // Seconds actually listened since Play, whatever the direction or speed.
  const heard = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null),
    source = useRef<AudioBufferSourceNode | null>(null);
  // The recording on screen was deleted by the wipe: say so rather than
  // keep showing it or jump to another one.
  const gone =
    g.wipeSeconds !== null && !!selected && !all.some((i) => i.id === selected);
  const current = gone
      ? undefined
      : all.find((i) => i.id === selected) || all[0],
    profile = current ? audioProfile(current) : null,
    duration = profile?.duration ?? 90;
  // The flipped memo (content/recovered.ts): reversed at half speed it is
  // words, and once heard that way its transcript is those words.
  const flipped = current?.id === BACKMASK_FILE,
    heardNow = heardAs(reverse, rate),
    words =
      flipped &&
      heardNow === "speech" &&
      g.flags.includes(revealedFlag(BACKMASK_WORDS))
        ? contentById[BACKMASK_WORDS]
        : undefined,
    mode = playbackMode(reverse, rate),
    /** Real samples for this recording, if it has any. */
    samples = () =>
      flipped
        ? backmaskRecording(BACKMASK_SECONDS)
        : profile?.spectral
          ? generateOutro()
          : null;
  // The transcript line under the playhead (for the memo's words, how far
  // through them the listener is).
  const reading = words ?? current,
    lines = reading ? transcriptLines(reading.body) : [],
    progress = reverse ? duration - time : time,
    currentLine = words
      ? lineAt(lines, (progress / duration) * words.duration!, words.duration!)
      : lineAt(lines, time, duration),
    // Each line is spoken by its own speaker (AW-055), not one fixed voice.
    voices = transcriptVoices(lines, profile?.voice ?? "Wren");
  // Episode pictures follow the script while it plays forwards.
  const beats = words ? [] : vignetteBeats(current?.id),
    showPictures = vignetteVisible({ beats, playing, time, reverse });
  useEffect(() => {
    if (!playing) return;
    const stopBed = profile?.bed ? audio.recordingBed(profile.bed) : () => {};
    const tick = setInterval(() => {
      heard.current += 0.25;
      setTime((t) =>
        reverse
          ? Math.max(0, t - 0.25 * rate)
          : Math.min(duration, t + 0.25 * rate),
      );
    }, 250);
    return () => {
      clearInterval(tick);
      stopBed();
    };
  }, [playing, current?.id, duration, reverse, rate]);
  useEffect(() => {
    const cue = profile?.cue;
    if (playing && cue && time >= cue.at && time < cue.at + 0.25)
      // Five quick blips in the recorded voice, rising in pitch.
      for (let i = 0; i < 5; i++)
        audio.voice("Tess", { pitch: 1 + i * 0.09, delay: i * 0.1 });
  }, [time]);
  useEffect(() => {
    // Forward, the position in the file; reversed, how long it has been
    // listened to (rules that wait for a point in a recording ignore it).
    if (playing && current)
      g.playback(
        current.id,
        reverse ? heard.current : time,
        reverse || rate !== 1 ? mode : undefined,
      );
    if (reverse ? time <= 0 : time >= duration) setPlaying(false);
  }, [time, duration]);
  useEffect(() => {
    if (!canvas.current || !current) return;
    const ctx = canvas.current.getContext("2d")!,
      w = 680,
      h = 190;
    ctx.fillStyle = "#2a1b33";
    ctx.fillRect(0, 0, w, h);
    if (spectral && profile?.spectral) {
      const frames = stft(generateOutro(), 19, 29),
        lo = high ? 13500 : 0,
        hi = high ? 17500 : 24000;
      const img = ctx.createImageData(w, h);
      for (let x = 0; x < w; x++) {
        const f = frames[Math.floor((x / w) * frames.length)];
        for (let y = 0; y < h; y++) {
          const freq = hi - (y / h) * (hi - lo),
            bin = Math.floor((freq * 2048) / 48000),
            energy = Math.min(
              1,
              Math.max(0, (Math.log10((f?.[bin] || 0) + 0.0001) + 2) / 3.2),
            );
          const p = (y * w + x) * 4;
          img.data[p] = 42 + energy * 207;
          img.data[p + 1] = 27 + energy * 211;
          img.data[p + 2] = 51 + energy * 185;
          img.data[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    } else {
      // Drawn from this file's own transcript and id: every file differs.
      // The flipped memo has real samples: its own shape is drawn.
      const peaks = flipped
        ? samplePeaks(backmaskRecording(BACKMASK_SECONDS), w)
        : waveformPeaks(current.id, current.body, w);
      ctx.strokeStyle = "#bde8d4";
      ctx.lineWidth = 1;
      ctx.beginPath();
      peaks.forEach((p, x) => {
        const a = p * (h / 2 - 6);
        ctx.moveTo(x + 0.5, h / 2 - a);
        ctx.lineTo(x + 0.5, h / 2 + a);
      });
      ctx.stroke();
      ctx.strokeStyle = "#cdb8f044";
      for (let x = 0; x < w; x += 68) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }
  }, [current?.id, spectral, high]);
  useEffect(
    () => () => {
      source.current?.stop();
    },
    [],
  );
  useEffect(() => {
    if (!gone) return;
    source.current?.stop();
    source.current = null;
    setPlaying(false);
  }, [gone]);
  /** Stop the sound and the playhead where it is. */
  function halt() {
    source.current?.stop();
    source.current = null;
    setPlaying(false);
  }
  function toggle() {
    if (playing) halt();
    else {
      audio.start();
      // Reversed from the very start means from the end of the file.
      const from = reverse && time <= 0 ? duration : time;
      if (from !== time) setTime(from);
      const real = samples();
      if (real)
        source.current = audio.playBuffer(
          forPlayback(real, reverse),
          reverse ? duration - from : from,
          rate,
        );
      heard.current = 0;
      audio.duck("music", 0.8, 5000);
      setPlaying(true);
    }
  }
  /** Change direction or speed: playback stops so it restarts as set. */
  function setMode(nextReverse: boolean, nextRate: number) {
    halt();
    setReverse(nextReverse);
    setRate(nextRate);
    if (current) g.setPlayback(current.id, playbackMode(nextReverse, nextRate));
  }
  return (
    <div className="app-list-layout audio-app">
      <div className="app-toolbar">
        <h3>Waveline</h3>
        <span className="local-label">
          {spectral ? "FREQUENCY / TIME" : "LOSSLESS · LOCAL AUDIO"}
        </span>
        <button
          className={spectral ? "selected" : ""}
          disabled={!g.gate("spectrogram")}
          onClick={() => setSpectral(!spectral)}
        >
          {spectral ? "Waveform" : "Spectrogram"}
        </button>
        {spectral && (
          <button onClick={() => setHigh(!high)}>
            {high ? "14–17 kHz" : "Full band"}
          </button>
        )}
      </div>
      <div className="split-app">
        <aside className="audio-sidebar">
          {all.map((a) => (
            <button
              key={a.id}
              className={current?.id === a.id ? "selected" : ""}
              {...newsProps(isNew(a.id))}
              draggable
              onDragStart={(e) => startPinDrag(e, a)}
              onContextMenu={(e) => openContext(e, a, clickTarget(e))}
              onClick={() => {
                halt();
                setTime(0);
                setSelected(a.id);
                const known = understood(a.id);
                setReverse(known);
                setRate(known ? 0.5 : 1);
                g.openEvidence(a.id);
              }}
            >
              {a.title}
              {isNew(a.id) && <NewsDot />}
            </button>
          ))}
        </aside>
        <div className="audio-main">
          {gone && (
            <div className="app-empty" data-wiped>
              <h2>This recording is no longer here.</h2>
            </div>
          )}
          {current && (
            <>
              <div className="waveform-panel">
                <div className="wave-labels">
                  <span>
                    {spectral ? (high ? "17 kHz" : "24 kHz") : "+1.0"}
                  </span>
                  <span>{current.title}</span>
                  <span>48,000 Hz</span>
                </div>
                <div className="waveform-wrap">
                  <canvas
                    ref={canvas}
                    width={680}
                    height={190}
                    className="waveform"
                    data-wave={current.id}
                  />
                  {!spectral && (
                    <i
                      className="playhead"
                      style={{ left: `${(time / duration) * 100}%` }}
                    />
                  )}
                </div>
                <div className="wave-labels">
                  <span>{spectral ? (high ? "14 kHz" : "0 Hz") : "−1.0"}</span>
                  <span>
                    {spectral && profile?.spectral
                      ? "19.0 s — 29.0 s · FFT 2048 / HANN / HOP 512"
                      : "00:00 — " + format(duration)}
                  </span>
                </div>
              </div>
              <div className="transport">
                <button onClick={toggle}>
                  {playing ? "Ⅱ Pause" : "▷ Play"}
                </button>
                <button
                  onClick={() => {
                    halt();
                    setTime(0);
                  }}
                >
                  □ Stop
                </button>
                <span>
                  {format(time)} / {format(duration)}
                </span>
                <input
                  aria-label="Audio position"
                  type="range"
                  min="0"
                  max={duration}
                  step=".25"
                  value={time}
                  onChange={(e) => {
                    halt();
                    setTime(Number(e.target.value));
                  }}
                />
              </div>
              <div
                className="playback-modes"
                role="group"
                aria-label="Playback direction and speed"
              >
                <button
                  type="button"
                  aria-pressed={reverse}
                  className={reverse ? "selected" : ""}
                  onClick={() => setMode(!reverse, rate)}
                >
                  Reverse
                </button>
                <span className="playback-speed" role="group" aria-label="Speed">
                  {PLAYBACK_RATES.map((r) => (
                    <button
                      type="button"
                      key={r}
                      aria-pressed={rate === r}
                      className={rate === r ? "selected" : ""}
                      onClick={() => setMode(reverse, r)}
                    >
                      {r === 1 ? "1×" : "0.5×"}
                    </button>
                  ))}
                </span>
                <span className="playback-state">
                  {reverse ? "Backwards" : "Forwards"} ·{" "}
                  {rate === 1 ? "normal speed" : "half speed"}
                </span>
              </div>
              {showPictures && current && (
                <EpisodeVignette
                  itemId={current.id}
                  beats={beats}
                  line={currentLine}
                  playing={playing}
                />
              )}
              <div className="transcript-header">
                TRANSCRIPT{" "}
                <span>{playing ? "● PLAYING" : "READ AT YOUR OWN PACE"}</span>
              </div>
              {playing && !profile?.spectral && (
                <div
                  className="live-transcript"
                  data-heard={flipped ? heardNow : undefined}
                >
                  {flipped && !words ? (
                    <p className="heard-caption">
                      {heardNow === "squeak"
                        ? "[Too fast and too high to follow. A voice, maybe.]"
                        : heardNow === "backwards"
                          ? "[The right pitch now, but every sound swells and stops short, as if it runs the wrong way.]"
                          : "[A voice, slowly coming clear…]"}
                    </p>
                  ) : reverse && !words ? (
                    <p className="heard-caption">[Playing backwards]</p>
                  ) : (
                    <TypedTranscript
                      voices={voices[currentLine]}
                      text={lines[currentLine] ?? ""}
                    />
                  )}
                </div>
              )}
              <EvidenceReader
                key={reading!.id}
                item={reading!}
                highlight={
                  (playing || time > 0) && !(reverse && !words)
                    ? currentLine
                    : null
                }
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
/** The loudest sample in each of `width` columns, scaled to 0..1. */
function samplePeaks(samples: Float32Array, width: number) {
  const per = Math.floor(samples.length / width),
    out: number[] = [];
  for (let x = 0; x < width; x++) {
    let m = 0;
    for (let i = x * per; i < (x + 1) * per; i++)
      m = Math.max(m, Math.abs(samples[i]));
    out.push(m);
  }
  const top = Math.max(...out) || 1;
  return out.map((v) => v / top);
}
function format(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
