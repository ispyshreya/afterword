import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { contentById } from "../../content";
import { canon } from "../../content/canon";
import Scene from "../../engine/procedural/Scene";
import { audio } from "../../engine/audio/AudioEngine";
import TypedTranscript from "../../engine/audio/TypedTranscript";
export default function Reel({ fileId }: { fileId?: string }) {
  const g = useGame(),
    hi = fileId === "hi" && g.mounted;
  const [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0);
  const duration = hi ? 160 : 65,
    body = hi
      ? canon.texts.hi
      : "FOUNDER: Everyone deserves a gentle goodbye. Even their data.\n\nFOUNDER: At Afterword we believe the things a person leaves behind deserve the same care as the person. Our executors don’t just remove data. They preserve what matters.\n\nFOUNDER: Take your time with each device. Be gentle with what you find. And whenever you aren’t sure, ask your supervisor. That’s what we’re here for.";
  useEffect(() => {
    if (!playing) return;
    const stopBed = audio.recordingBed("room");
    const timer = setInterval(() => {
      setTime((t) => Math.min(duration, t + 1));
    }, 1000);
    return () => {
      clearInterval(timer);
      stopBed();
    };
  }, [playing, hi]);
  useEffect(() => {
    if (time >= duration) {
      setPlaying(false);
      if (hi) g.startWipe();
    }
  }, [time]);
  return (
    <div className="reel">
      <div className="reel-screen">
        <Scene scene="portrait" seed={hi ? "Wren" : "Kessler"} width={480} />
        <span className="record-mark">
          {hi
            ? "FEB 3, 2026 · WREN’S COUCH"
            : "AFTERWORD · EXECUTOR ONBOARDING"}
        </span>
        <span className="video-caption">
          <TypedTranscript
            active={playing}
            character={hi ? "Wren" : "Kessler"}
            text={
              body.split(/[.!?]\s/)[
                Math.min(Math.floor(time / 8), body.split(/[.!?]\s/).length - 1)
              ]
            }
          />
        </span>
      </div>
      <div className="transport">
        <button onClick={() => setPlaying(!playing)}>
          {playing ? "Ⅱ Pause" : "▷ Play"}
        </button>
        <span>
          {Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")} /{" "}
          {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, "0")}
        </span>
        <input
          type="range"
          aria-label="Video position"
          min="0"
          max={duration}
          value={time}
          onChange={(e) => setTime(Number(e.target.value))}
        />
      </div>
      <article className="reader">
        <h2>{hi ? "hi.mp4" : "Everyone deserves a gentle goodbye."}</h2>
        <div className="document-text">{body}</div>
        {hi && (
          <button
            className="primary"
            onClick={() => {
              setTime(duration);
              g.startWipe();
            }}
          >
            Finish video
          </button>
        )}
      </article>
    </div>
  );
}
