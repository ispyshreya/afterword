import { useEffect, useState } from "react";
import { useGame } from "../state/store";
import { triggers } from "../systems/triggers";
import { audio } from "../audio/AudioEngine";
import Scene from "../procedural/Scene";
export default function StoryEffects() {
  const g = useGame(),
    [piece, setPiece] = useState(""),
    [led, setLed] = useState(false),
    [glitch, setGlitch] = useState(false);
  useEffect(() => {
    const blink = () => {
      setLed(true);
      audio.sfx("led");
      setTimeout(() => setLed(false), g.chapter >= 6 ? 3000 : 350);
    };
    window.addEventListener("afterword-led", blink);
    const unsubscribe = triggers.subscribe((event) => {
      if (event.type === "flag" && event.id === "listenerAppeared")
        audio.duck("music", 1, 10000);
      if (
        event.type === "deductionSolved" &&
        ["D4.2", "D6.3"].includes(event.id || "")
      ) {
        setPiece(event.id!);
        audio.duck("music", 1, event.id === "D6.3" ? 7000 : 4500);
        audio.duck("voice", 1, event.id === "D6.3" ? 7000 : 4500);
        setTimeout(() => setPiece(""), event.id === "D6.3" ? 6500 : 4500);
      }
      if (event.type === "chapterChanged") {
        if (Number(event.id) >= 2 && !g.settings.reduceFlashing) {
          setGlitch(true);
          setTimeout(() => setGlitch(false), 140);
        }
        if (Number(event.id) >= 6) blink();
      }
    });
    return () => {
      window.removeEventListener("afterword-led", blink);
      unsubscribe();
    };
  }, [g.chapter, g.settings.reduceFlashing]);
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
          <div className="eyebrow">
            {piece === "D4.2"
              ? "THE SAME SCAR. THE SAME HAND."
              : "TWO NAMES. ONE MAN."}
          </div>
          <div className="reveal-portraits">
            <figure>
              <Scene
                scene="portrait"
                seed={piece === "D4.2" ? "Tess" : "Dunleavy"}
                width={240}
              />
              <figcaption>
                {piece === "D4.2"
                  ? "Callie Brandt, age-progressed"
                  : "Marcus Dunleavy, 2010"}
              </figcaption>
            </figure>
            <span>=</span>
            <figure>
              <Scene
                scene="portrait"
                seed={piece === "D4.2" ? "Tess" : "Marcus"}
                width={240}
              />
              <figcaption>
                {piece === "D4.2" ? "Tess Albright" : "Marcus Hale, Afterword"}
              </figcaption>
            </figure>
          </div>
          <h1>
            {piece === "D4.2"
              ? "Tess Albright is Callie Brandt."
              : "Afterword Assist — Marcus D."}
          </h1>
          {piece === "D6.3" ? (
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
