import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { ContentItem } from "../../content/types";
import {
  clock,
  onboardingVideo,
  transcriptVoices,
  VideoProfile,
} from "../../content/media";
import { playableVideo, viewOf } from "../../content/visibility";
import Scene from "../../engine/procedural/Scene";
import { audio } from "../../engine/audio/AudioEngine";
import TypedTranscript from "../../engine/audio/TypedTranscript";
import { lineAt, videoCaptions } from "../../engine/audio/transcript";
import {
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";

/**
 * The video player. Any item content/media describes as a video plays here:
 * the onboarding video, video files, and clips from cached pages. Frames,
 * captions and voices all come from the item's video profile.
 */
export default function Reel({ fileId }: { fileId?: string }) {
  const g = useGame();
  // A file plays only while the player can see it (the recovered drive's
  // video needs its drive mounted); with no file, the onboarding video.
  const item =
    fileId && fileId !== onboardingVideo.id
      ? playableVideo(fileId, viewOf(g))
      : null;
  const video: VideoProfile | null = item
    ? item.video
    : !fileId || fileId === onboardingVideo.id
      ? onboardingVideo
      : null;
  if (!video)
    return (
      <div className="app-empty reel-empty">
        <h1>This video can’t be played.</h1>
        <p>The file isn’t available on this device right now.</p>
      </div>
    );
  return (
    <Player key={video.id} video={video} item={item?.item} fileId={fileId} />
  );
}

function Player({
  video,
  item,
  fileId,
}: {
  video: VideoProfile;
  item?: ContentItem;
  fileId?: string;
}) {
  const g = useGame();
  const duration = video.duration;
  // The onboarding video starts by itself when a new assignment opens it.
  const [playing, setPlaying] = useState(fileId === onboardingVideo.id),
    [time, setTime] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const stopBed = video.bed ? audio.recordingBed(video.bed) : () => {};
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
  const captions = videoCaptions(video.body),
    voices = transcriptVoices(captions, video.voice),
    at = lineAt(captions, time, duration),
    frame = video.frames[Math.min(at, video.frames.length - 1)];
  // Every playable item pins like it does anywhere else.
  const pin = item
    ? {
        draggable: true,
        tabIndex: 0,
        "aria-label": "Video frame",
        onDragStart: (e: React.DragEvent) => startPinDrag(e, item),
        onContextMenu: (e: React.MouseEvent) => openContext(e, item),
        onKeyDown: menuOnEnter,
      }
    : {};
  return (
    <div className="reel" data-video={video.id}>
      <div className="reel-screen" {...pin}>
        <Scene
          scene={frame.scene}
          seed={frame.seed}
          variant={frame.variant}
          width={480}
        />
        <span className="record-mark">{video.mark}</span>
        <span className="video-caption">
          <TypedTranscript
            active={playing}
            voices={voices[at]}
            text={captions[at] ?? ""}
          />
        </span>
      </div>
      <div className="transport">
        <button onClick={() => setPlaying(!playing)}>
          {playing ? "Ⅱ Pause" : "▷ Play"}
        </button>
        <span>
          {clock(time)} / {clock(duration)}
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
        <div className="document-text">{video.body}</div>
        {video.skippable && (
          <button className="primary" onClick={() => setTime(duration)}>
            Finish video
          </button>
        )}
      </article>
    </div>
  );
}
