import { useEffect, useMemo, useRef, useState } from "react";
import { ContentItem } from "../../content/types";
import {
  audioProfile,
  clock,
  transcriptVoices,
  voiceAt,
} from "../../content/media";
import { audio } from "../../engine/audio/AudioEngine";
import { useGame } from "../../engine/state/store";

/** "NAME: [Voice memo · 0:14] " at the start of a memo's transcript. */
const memoPrefix = /^(?:[A-Z][A-Z .'-]*:\s*)?\[Voice memo · [^\]]*\]\s*/;

/** Stops whichever voice message is playing: only one plays at a time. */
let stopCurrent: (() => void) | null = null;

/**
 * Playback for a voice message: the sender's voice blips follow the
 * transcript at the playhead (each stretch in its speaker's voice, stage
 * directions silent) over the recording's bed.
 */
export function useVoicePlayback(item: ContentItem) {
  const profile = audioProfile(item),
    duration = profile.duration;
  const playback = useGame((s) => s.playback);
  const [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0);
  const syllable = useRef(-1),
    reported = useRef(-1);
  const spans = useMemo(
    () => transcriptVoices([item.body], profile.voice)[0],
    [item.id, item.body, profile.voice],
  );
  // Character of the transcript under the playhead. A memo's leading
  // speaker label and "[Voice memo · m:ss]" marker are not spoken.
  const start = memoPrefix.exec(item.body)?.[0].length ?? 0;
  const spokenTo = Math.min(
    item.body.length,
    start + Math.floor((time / duration) * (item.body.length - start)),
  );
  useEffect(() => {
    if (!playing) return;
    const stop = () => setPlaying(false);
    stopCurrent?.();
    stopCurrent = stop;
    const stopBed = profile.bed ? audio.recordingBed(profile.bed) : () => {};
    const tick = setInterval(
      () => setTime((t) => Math.min(duration, t + 0.1)),
      100,
    );
    return () => {
      clearInterval(tick);
      stopBed();
      if (stopCurrent === stop) stopCurrent = null;
    };
  }, [playing, item.id]);
  useEffect(() => {
    if (!playing) return;
    if (time >= duration) {
      setPlaying(false);
      playback(item.id, duration);
      return;
    }
    const at = Math.floor(spokenTo / 3);
    if (at !== syllable.current) {
      syllable.current = at;
      const v = voiceAt(spans, spokenTo);
      if (v?.voice) audio.voice(v.voice, { pitch: v.pitch });
    }
    if (Math.floor(time) !== reported.current) {
      reported.current = Math.floor(time);
      playback(item.id, time);
    }
  }, [time, playing]);
  return {
    playing,
    time,
    duration,
    spokenTo,
    toggle() {
      if (playing) return setPlaying(false);
      audio.start();
      audio.duck("music", 0.8, 5000);
      if (time >= duration) setTime(0);
      syllable.current = -1;
      setPlaying(true);
    },
    seek(seconds: number) {
      syllable.current = -1;
      setTime(Math.max(0, Math.min(duration, seconds)));
    },
  };
}

export type VoicePlayback = ReturnType<typeof useVoicePlayback>;

/**
 * A voice message's bubble contents: the player, then the transcript, with
 * the part already heard marked while it plays.
 */
export function VoiceMessageBody({ item }: { item: ContentItem }) {
  const player = useVoicePlayback(item);
  const heard = player.playing || player.time > 0;
  // Before playback the whole transcript reads as plain text.
  return (
    <>
      <VoiceControls player={player} />
      <p>
        {heard ? (
          <>
            <span className="voice-heard">
              {item.body.slice(0, player.spokenTo)}
            </span>
            {item.body.slice(player.spokenTo)}
          </>
        ) : (
          item.body
        )}
      </p>
    </>
  );
}

/** Switch the enclosing draggable bubble off (while held) and back on. */
function holdDrag(el: HTMLElement, held: boolean) {
  const bubble = el.closest<HTMLElement>("[draggable]");
  if (bubble) bubble.draggable = !held;
}

/** Play/pause, position and length for a voice message bubble. */
export function VoiceControls({ player }: { player: VoicePlayback }) {
  return (
    <div
      className="voice-player"
      // Scrubbing the slider must not start dragging the whole bubble to the
      // Notebook: the bubble stops being draggable while a control is held.
      onPointerDown={(e) => holdDrag(e.currentTarget, true)}
      onPointerUp={(e) => holdDrag(e.currentTarget, false)}
      onPointerLeave={(e) => holdDrag(e.currentTarget, false)}
    >
      <button
        type="button"
        className="voice-play"
        aria-label={
          player.playing ? "Pause voice message" : "Play voice message"
        }
        title={player.playing ? "Pause" : "Play"}
        onClick={player.toggle}
      >
        {player.playing ? "Ⅱ" : "▷"}
      </button>
      <input
        type="range"
        className="voice-progress"
        aria-label="Voice message position"
        min="0"
        max={player.duration}
        step="0.1"
        value={player.time}
        onChange={(e) => player.seek(Number(e.target.value))}
      />
      <span className="voice-time">
        {clock(player.time)} / {clock(player.duration)}
      </span>
    </div>
  );
}
