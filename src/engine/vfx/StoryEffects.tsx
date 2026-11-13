import { useEffect, useRef, useState } from "react";
import { isWatched } from "../systems/watch";
import { motion } from "framer-motion";
import { useGame } from "../state/store";
import { triggers } from "../systems/triggers";
import { audio } from "../audio/AudioEngine";
import {
  letterSteps,
  RevealPiece,
  setPieces,
  twoNamesFrom,
} from "../../content/setpieces";
import { centerOf, lastPressPoint } from "../os/WindowManager";
import { aftieMood, useFx } from "./fxStore";
import { RevealOverlay } from "./Pieces";
import GlitchLayer from "./Glitch";
import { ChapterCard, FilmGrain } from "./Layers";

type Flight = {
  key: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
};
/** How long a pinned card takes to reach the Notebook tab. */
const FLIGHT_MS = 700;
const SPARKLE_MS = 650;

/**
 * The story's presentation layer, above the desktop and below the cursor:
 * vignette, grain, scanlines, glitch bursts, the webcam light, chapter title
 * cards, pinned-card flights and the set pieces started by rule actions.
 * Story state never waits on anything here.
 */
export default function StoryEffects({
  open,
}: {
  /** Opens an app (set piece 5 plays in the chat window). */
  open: (app: string) => void;
}) {
  const g = useGame(),
    [piece, setPiece] = useState<RevealPiece | null>(null),
    // A one-off blink lives in the fx store so the tray ghost can see it.
    led = useFx((s) => s.ledBlink),
    // While the laptop is watched the light stays on (systems/watch.ts).
    watched = useGame(isWatched),
    [flights, setFlights] = useState<Flight[]>([]),
    [sparkles, setSparkles] = useState<Flight[]>([]);
  const setLed = (on: boolean) => useFx.setState({ ledBlink: on });
  const settings = useRef(g.settings);
  settings.current = g.settings;
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, fn: () => void) =>
      timers.push(setTimeout(fn, ms));
    // The webcam LED: `times` blinks, each held `hold` ms.
    const blink = (times: number, hold: number) => {
      if (settings.current.reduceFlashing) {
        // Reduce Flashing: one steady light for the same span, no blinking.
        setLed(true);
        audio.sfx("led");
        later(times * (hold + 300) - 300, () => setLed(false));
        return;
      }
      for (let i = 0; i < times; i++)
        later(i * (hold + 300), () => {
          setLed(true);
          audio.sfx("led");
          later(hold, () => setLed(false));
        });
    };
    let flightKey = 0;
    const fly = () => {
      const tab = centerOf(
        document.querySelector(".taskbar .pin-drop"),
      );
      if (!tab) return;
      const key = ++flightKey,
        from = lastPressPoint();
      if (!settings.current.reduceMotion && from) {
        setFlights((f) => [...f, { key, from, to: tab }]);
        later(FLIGHT_MS, () => {
          setFlights((f) => f.filter((x) => x.key !== key));
          setSparkles((s) => [...s, { key, from: tab, to: tab }]);
        });
      } else setSparkles((s) => [...s, { key, from: tab, to: tab }]);
      later(FLIGHT_MS + SPARKLE_MS, () =>
        setSparkles((s) => s.filter((x) => x.key !== key)),
      );
    };
    /** Set piece 5, inside the chat window. */
    const chatPiece = (p: RevealPiece) => {
      useFx.setState({ chatTitle: twoNamesFrom, chatPhoto: p.left.seed });
      if (!document.querySelector('.os-window[data-app="Chat"]'))
        openRef.current("Chat");
      audio.silence(p.silenceMs, ["sfx"]);
      const steps = letterSteps(twoNamesFrom, p.title, p.titleKeep);
      steps.forEach((title, i) =>
        later(p.titleAt + i * p.letterMs, () =>
          useFx.setState({ chatTitle: title }),
        ),
      );
      later(p.ms, () => useFx.setState({ chatTitle: null, chatPhoto: null }));
    };
    const unsubscribe = triggers.subscribe((event) => {
      if (event.type === "led")
        blink(Number(event.id) || 1, Number(event.value) || 350);
      if (event.type === "evidencePinned") fly();
      if (event.type !== "setPiece") return;
      const p = setPieces[event.id || ""];
      if (!p) return;
      if (p.kind === "reveal") {
        if (p.stage === "chat") chatPiece(p);
        else {
          // Silence everything until the stamp lands.
          audio.silence(p.silenceMs);
          setPiece(p);
          later(p.ms, () => setPiece(null));
        }
        return;
      }
      if (p.silenceMs) {
        audio.duck("music", 1, p.silenceMs);
        audio.duck("ambience", 1, p.silenceMs);
      }
      if (p.sfx) audio.sfx(p.sfx);
      if (p.aftieLooksMs) aftieMood("look", p.aftieLooksMs);
    });
    return () => {
      timers.forEach(clearTimeout);
      unsubscribe();
      useFx.setState({ chatTitle: null, chatPhoto: null, ledBlink: false });
    };
  }, []);
  return (
    <>
      <div className={`horror-vignette level-${g.corruption}`} />
      <FilmGrain />
      {g.corruption >= 4 && <div className="scanline-layer" />}
      <GlitchLayer />
      {(led || watched) && (
        <div
          className={`webcam-led on${watched ? " watching" : ""}`}
          aria-hidden="true"
        />
      )}
      <ChapterCard />
      {flights.map((f) => (
        <motion.div
          key={f.key}
          className="pin-flight"
          aria-hidden="true"
          initial={{ x: f.from.x - 22, y: f.from.y - 28, rotate: 0, scale: 1 }}
          animate={{
            x: [f.from.x - 22, (f.from.x + f.to.x) / 2 - 22, f.to.x - 22],
            y: [
              f.from.y - 28,
              Math.min(f.from.y, f.to.y) - 90,
              f.to.y - 28,
            ],
            rotate: [0, -14, 9, -5, 0],
            scale: [1, 0.85, 0.35],
          }}
          transition={{ duration: FLIGHT_MS / 1000, ease: "easeInOut" }}
        >
          <i />
          <i />
          <i />
        </motion.div>
      ))}
      {sparkles.map((s) => (
        <span
          key={s.key}
          className="pin-sparkle"
          aria-hidden="true"
          style={{ left: s.to.x, top: s.to.y }}
        >
          <i />
          <i />
          <i />
          <i />
        </span>
      ))}
      {piece && (
        <RevealOverlay
          piece={piece}
          reduceMotion={g.settings.reduceMotion}
          onStamp={() => {
            audio.restore("sfx");
            audio.sfx("thunk");
          }}
        />
      )}
    </>
  );
}
