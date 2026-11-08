import { useEffect, useState } from "react";
import { useGame } from "../state/store";
import { audio } from "./AudioEngine";
import { voiceAt, VoiceSpan } from "../../content/media";
export default function TypedTranscript({
  text,
  character = "Wren",
  voices,
  active = true,
}: {
  text: string;
  /** One voice for the whole line (used when `voices` is not given). */
  character?: string;
  /** Who speaks each stretch of the line (content/media transcriptVoices). */
  voices?: readonly VoiceSpan[];
  active?: boolean;
}) {
  const settings = useGame((s) => s.settings),
    [count, setCount] = useState(text.length);
  // Re-run only when the line or its speakers change, not on a new array.
  const voiceKey = voices
    ? voices.map((v) => `${v.from}:${v.voice}:${v.pitch}`).join("|")
    : character;
  useEffect(() => {
    if (
      !active ||
      settings.transcriptSpeed === "instant" ||
      settings.reduceMotion
    ) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let at = 0;
    const timer = setInterval(
      () => {
        at++;
        setCount(at);
        if (at % 3 === 0) {
          // The speaker of the syllable just typed; stage directions are silent.
          if (voices) {
            const v = voiceAt(voices, at - 1);
            if (v?.voice) audio.voice(v.voice, { pitch: v.pitch });
          } else if (character && !/^[\s\d:]*\[/.test(text))
            audio.voice(character);
        }
        if (at >= text.length) clearInterval(timer);
      },
      settings.transcriptSpeed === "fast" ? 8 : 25,
    );
    return () => clearInterval(timer);
  }, [text, active, settings.transcriptSpeed, settings.reduceMotion, voiceKey]);
  return (
    <span className="typed-transcript" aria-label={text}>
      {text.slice(0, count)}
      {count < text.length && <span className="transcript-caret">▏</span>}
    </span>
  );
}
