import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { canon } from "../../content/canon";
import { onboardingVideo, recoveredVideo } from "../../content/media";
import Scene from "../../engine/procedural/Scene";
import { audio } from "../../engine/audio/AudioEngine";
import TypedTranscript from "../../engine/audio/TypedTranscript";
export default function Reel({ fileId }: { fileId?: string }) {
  const g = useGame();
  // The recovered video only plays once its drive is mounted.
  const video =
      fileId === recoveredVideo.id && g.mounted
        ? { ...recoveredVideo, body: canon.texts.hi }
        : onboardingVideo,
    duration = video.duration,
    body = video.body;
  // The onboarding video starts by itself when a new assignment opens it.
  const [playing, setPlaying] = useState(fileId === onboardingVideo.id),
    [time, setTime] = useState(0);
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
  }, [playing, video.id]);
  useEffect(() => {
    if (time >= duration) setPlaying(false);
    if (playing || time >= duration) g.playback(video.id, time);
  }, [time]);
  const sentences = body.split(/[.!?]\s/);
  return (
    <div className="reel">
      <div className="reel-screen">
        <Scene scene="portrait" seed={video.seed} width={480} />
        <span className="record-mark">{video.mark}</span>
        <span className="video-caption">
          <TypedTranscript
            active={playing}
            character={video.voice}
            text={
              sentences[Math.min(Math.floor(time / 8), sentences.length - 1)]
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
        <h2>{video.heading}</h2>
        <div className="document-text">{body}</div>
        {video.skippable && (
          <button className="primary" onClick={() => setTime(duration)}>
            Finish video
          </button>
        )}
      </article>
    </div>
  );
}
