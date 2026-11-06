import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent, contentById } from "../../content";
import { generateOutro, stft } from "../../engine/procedural/spectrogram";
import { audio } from "../../engine/audio/AudioEngine";
import { EvidenceReader } from "../AppRouter";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
import TypedTranscript from "../../engine/audio/TypedTranscript";
export default function Waveline({ fileId }: { fileId?: string }) {
  const g = useGame();
  const all = [
    ...visibleContent("Waveline", g.chapter, g.flags),
    ...(g.mounted ? [contentById.testimony] : []),
  ];
  const [selected, setSelected] = useState(
      fileId && contentById[fileId] ? fileId : all[0]?.id || "",
    ),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [spectral, setSpectral] = useState(false),
    [high, setHigh] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null),
    source = useRef<AudioBufferSourceNode | null>(null);
  const current = all.find((i) => i.id === selected) || all[0],
    duration =
      current?.duration ||
      (current?.id === "E_TAPE_411"
        ? 390
        : current?.id.startsWith("episode")
          ? 300
          : 90);
  useEffect(() => {
    if (!playing) return;
    const stopBed =
      current?.id === "outro"
        ? () => {}
        : audio.recordingBed(
            current?.id === "E_TAPE_411"
              ? "festival"
              : current?.id === "E_TESS_VOICEMAIL"
                ? "rain"
                : "room",
          );
    const tick = setInterval(() => {
      setTime((t) => Math.min(duration, t + 0.25));
    }, 250);
    return () => {
      clearInterval(tick);
      stopBed();
    };
  }, [playing, current?.id, duration]);
  useEffect(() => {
    if (playing && current?.id === "E_TAPE_411" && time >= 251 && time < 251.25)
      for (let i = 0; i < 5; i++)
        audio.tone(
          440 + i * 40,
          460 + i * 40,
          0.08,
          "voice",
          "sine",
          0.04,
          i * 0.1,
        );
  }, [time]);
  useEffect(() => {
    if (playing && current) g.playback(current.id, time);
    if (time >= duration) setPlaying(false);
  }, [time, duration]);
  useEffect(() => {
    if (!canvas.current || !current) return;
    const ctx = canvas.current.getContext("2d")!,
      w = 680,
      h = 190;
    ctx.fillStyle = "#2a1b33";
    ctx.fillRect(0, 0, w, h);
    if (spectral && current.id === "outro") {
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
      ctx.strokeStyle = "#bde8d4";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const a =
          (Math.sin(x * 0.13) * Math.cos(x * 0.047) +
            Math.sin(x * 0.63) * 0.35) *
          (18 + Math.sin(x * 0.023) ** 2 * 45);
        ctx.moveTo(x, h / 2 - a);
        ctx.lineTo(x, h / 2 + a);
      }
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
  function toggle() {
    if (playing) {
      source.current?.stop();
      source.current = null;
      setPlaying(false);
    } else {
      audio.start();
      if (current?.id === "outro")
        source.current = audio.playBuffer(generateOutro(), time);
      audio.duck("music", 0.8, 5000);
      setPlaying(true);
    }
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
          disabled={g.chapter < 2}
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
              draggable
              onDragStart={(e) => startPinDrag(e, a)}
              onContextMenu={(e) => openContext(e, a)}
              onClick={() => {
                source.current?.stop();
                source.current = null;
                setPlaying(false);
                setTime(0);
                setSelected(a.id);
                g.openEvidence(a.id);
              }}
            >
              {a.title}
            </button>
          ))}
        </aside>
        <div className="audio-main">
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
                <canvas
                  ref={canvas}
                  width={680}
                  height={190}
                  className="waveform"
                />
                <div className="wave-labels">
                  <span>{spectral ? (high ? "14 kHz" : "0 Hz") : "−1.0"}</span>
                  <span>
                    {spectral && current.id === "outro"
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
                    source.current?.stop();
                    source.current = null;
                    setPlaying(false);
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
                    source.current?.stop();
                    source.current = null;
                    setPlaying(false);
                    setTime(Number(e.target.value));
                  }}
                />
              </div>
              <div className="transcript-header">
                TRANSCRIPT{" "}
                <span>{playing ? "● PLAYING" : "READ AT YOUR OWN PACE"}</span>
              </div>
              {playing && current.id !== "outro" && (
                <div className="live-transcript">
                  <TypedTranscript
                    character={
                      current.id === "E_TAPE_411"
                        ? ""
                        : current.id === "testimony"
                          ? "Callie"
                          : "Wren"
                    }
                    text={
                      current.body.split(/\n\n/)[
                        Math.min(
                          current.body.split(/\n\n/).length - 1,
                          Math.floor(
                            (time / duration) *
                              current.body.split(/\n\n/).length,
                          ),
                        )
                      ]
                    }
                  />
                </div>
              )}
              <EvidenceReader item={current} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function format(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
