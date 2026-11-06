import { useEffect, useState } from "react";
import { useGame } from "../state/store";
import { audio } from "./AudioEngine";
export default function TypedTranscript({
  text,
  character = "Wren",
  active = true,
}: {
  text: string;
  character?: string;
  active?: boolean;
}) {
  const settings = useGame((s) => s.settings),
    [count, setCount] = useState(text.length);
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
        if (character && at % 3 === 0 && !/^[\s\d:]*\[/.test(text))
          audio.voice(character);
        if (at >= text.length) clearInterval(timer);
      },
      settings.transcriptSpeed === "fast" ? 8 : 25,
    );
    return () => clearInterval(timer);
  }, [
    text,
    active,
    settings.transcriptSpeed,
    settings.reduceMotion,
    character,
  ]);
  return (
    <span className="typed-transcript" aria-label={text}>
      {text.slice(0, count)}
      {count < text.length && <span className="transcript-caret">▏</span>}
    </span>
  );
}
