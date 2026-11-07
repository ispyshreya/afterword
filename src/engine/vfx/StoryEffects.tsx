import { useEffect, useRef, useState } from "react";
import { useGame } from "../state/store";
import { triggers } from "../systems/triggers";
import { audio } from "../audio/AudioEngine";
import Scene from "../procedural/Scene";
import { RevealPiece, setPieces } from "../../content/setpieces";
export default function StoryEffects() {
  const g = useGame(),
    [piece, setPiece] = useState<RevealPiece | null>(null),
    [led, setLed] = useState(false),
    [glitch, setGlitch] = useState(false);
  const flashing = useRef(g.settings.reduceFlashing);
  flashing.current = g.settings.reduceFlashing;
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, fn: () => void) =>
      timers.push(setTimeout(fn, ms));
    // The webcam LED: `times` blinks, each held `hold` ms.
    const blink = (times: number, hold: number) => {
      for (let i = 0; i < times; i++)
        later(i * (hold + 300), () => {
          setLed(true);
          audio.sfx("led");
          later(hold, () => setLed(false));
        });
    };
    const unsubscribe = triggers.subscribe((event) => {
      if (event.type === "led")
        blink(Number(event.id) || 1, Number(event.value) || 350);
      if (event.type !== "setPiece") return;
      const p = setPieces[event.id || ""];
      if (!p) return;
      if (p.kind === "reveal") {
        setPiece(p);
        audio.duck("music", 1, p.duckMs);
        audio.duck("voice", 1, p.duckMs);
        later(p.ms, () => setPiece(null));
        return;
      }
      if (p.duckMs) audio.duck("music", 1, p.duckMs);
      if (p.sfx) audio.sfx(p.sfx);
      if (p.flicker && !flashing.current) {
        setGlitch(true);
        later(140, () => setGlitch(false));
      }
    });
    return () => {
      timers.forEach(clearTimeout);
      unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (g.corruption < 1 || g.settings.reduceFlashing) return;
    const timer = setInterval(
      () => {
        setGlitch(true);
        if (g.corruption === 5) audio.sfx("glitch");
        setTimeout(() => setGlitch(false), g.corruption === 5 ? 180 : 30);
      },
      g.corruption === 5 ? 25000 : 135000,
    );
    return () => clearInterval(timer);
  }, [g.corruption, g.settings.reduceFlashing]);
  return (
    <>
      <div className={`horror-vignette level-${g.corruption}`} />
      {g.corruption >= 4 && <div className="scanline-layer" />}
      {led && <div className="webcam-led on" />}
      {glitch && <div className="glitch-layer" />}
      {piece && (
        <div className="story-piece">
          <div className="eyebrow">{piece.eyebrow}</div>
          <div className="reveal-portraits">
            <figure>
              <Scene scene="portrait" seed={piece.left.seed} width={240} />
              <figcaption>{piece.left.caption}</figcaption>
            </figure>
            <span>=</span>
            <figure>
              <Scene scene="portrait" seed={piece.right.seed} width={240} />
              <figcaption>{piece.right.caption}</figcaption>
            </figure>
          </div>
          <h1>{piece.title}</h1>
          {piece.footer === "typing" ? (
            <span className="typing-hold">● ● ●</span>
          ) : (
            <div className="lantern-match">
              <Scene scene="doodle" seed="Callie" width={110} />
              <Scene scene="doodle" seed="Tess" width={110} />
            </div>
          )}
        </div>
      )}
    </>
  );
}
