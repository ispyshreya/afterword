import { useEffect, useMemo, useRef, useState } from "react";
import { EndingId, endings } from "../../content/endings";
import { EndingStep, endingSteps } from "../../content/endingSteps";
import { canon } from "../../content/canon";
import { useGame } from "../../engine/state/store";
import { PixelSprite } from "../../art-next/PixelSprite";
import Wallpaper, { DawnWallpaper } from "../../art-next/Wallpaper";
import { audio } from "../../engine/audio/AudioEngine";
import { endingChat } from "../../content/chat";
import { TypingIndicator } from "../Chat/Chat";
import { motionMs } from "../../engine/vfx/effects";
import {
  advanceKeyVerdict,
  createAdvanceGate,
  lineMs,
  planSelected,
  planShots,
  PlannedShot,
  shotFadeMs,
  shotsRecorded,
  speechSchedule,
} from "../../engine/vfx/cutscene";
import CutsceneCanvas from "./Cutscene";

/** Steps drawn over the live desktop as one continuous finale. */
const FINALE = ["wipeFreezes", "chatTypingCloses", "windowsClose", "dawn"];
const WINDOW_CLOSE_STAGGER_MS = 450;
/** The shortest an episode line holds, however short its speech. */
const EPISODE_LINE_MIN_MS = 6500;
/** Who speaks the episode, for the blips and the caption label. */
const EPISODE_VOICE = "Callie";

/** Episode 9's lines, speaker labels removed, each with its speech. */
export const episodeLines = canon.texts.episode9
  .split(/[A-Z]+: /)
  .map((l) => l.trim())
  .filter(Boolean)
  .map((text) => ({
    text,
    blips: speechSchedule(text, EPISODE_VOICE),
    ms: lineMs(text, EPISODE_VOICE, EPISODE_LINE_MIN_MS),
  }));
const episodeMs = episodeLines.reduce((sum, l) => sum + l.ms, 0);
/** Which episode line is playing `ms` into the episode, and how far into it. */
function episodeLineAt(ms: number) {
  let at = 0;
  for (let i = 0; i < episodeLines.length; i++) {
    if (ms < at + episodeLines[i].ms) return { line: i, into: ms - at };
    at += episodeLines[i].ms;
  }
  return { line: episodeLines.length - 1, into: 0 };
}

function stepMs(
  step: EndingStep,
  reduceMotion: boolean,
  windows: number,
  shot?: PlannedShot,
) {
  switch (step.kind) {
    case "chat":
      return 4500;
    case "toast":
      return 4000;
    case "cutscene":
      return shot?.ms ?? 0;
    case "card":
      return 5000;
    case "wipeFreezes":
      return reduceMotion ? 600 : 2500;
    case "chatTypingCloses":
      return (reduceMotion ? 0 : endingChat.finaleTypingMs) + 700;
    case "windowsClose":
      return Math.max(900, windows * WINDOW_CLOSE_STAGGER_MS + 600);
    case "dawn":
      return reduceMotion ? 1500 : step.ms;
    case "episode":
      return episodeMs;
    case "ledShot":
      // Black first, then the light holds for its full time, then off
      // (a final light stays on into the closing screen).
      return 800 + step.ms + (step.final ? 0 : 600);
    case "credits":
      return step.short ? 8000 : 16000;
    case "lastChat":
      return 5000;
    case "inbox":
      return 11000;
    case "titleCard":
      return step.holdMs + 4000;
    case "menu":
      return Infinity;
  }
}

export default function EndingSequence({
  id,
  onDone,
  onReturn,
  onCloseWindows,
  replay = false,
}: {
  id: EndingId;
  onDone: () => void;
  onReturn: () => void;
  /** Closes the open windows one by one; returns how many it is closing. */
  onCloseWindows?: (staggerMs: number) => number;
  /**
   * Gallery replay: reads nothing from the current run and changes nothing;
   * the run-dependent shots are the ones recorded when the ending was first
   * reached (none for an ending seen before that was recorded).
   */
  replay?: boolean;
}) {
  const g = useGame(),
    runFlags = replay ? [] : g.flags,
    reduceMotion = g.settings.reduceMotion,
    reduceFlashing = g.settings.reduceFlashing;
  const steps = endingSteps[id];
  const [index, setIndex] = useState(0),
    [sub, setSub] = useState(0),
    [paused, setPaused] = useState(false),
    [closing, setClosing] = useState(0),
    [tick, setTick] = useState(0),
    pausedRef = useRef(paused);
  pausedRef.current = paused;
  const step: EndingStep | undefined = steps[index];
  const done = index >= steps.length;
  const shots = useMemo(
    () =>
      step?.kind === "cutscene"
        ? replay
          ? planSelected(shotsRecorded(step.shots, g.endingShots[id]), {
              reduceMotion,
              reduceFlashing,
            })
          : planShots(step.shots, runFlags, { reduceMotion, reduceFlashing })
        : [],
    [index],
  );
  const shot = shots[sub];
  function next() {
    if (step?.kind === "cutscene" && sub < shots.length - 1) {
      setSub((s) => s + 1);
      return;
    }
    setSub(0);
    setIndex((i) => Math.min(steps.length, i + 1));
  }
  /** Skip the rest of the finale and go to the epilogue. */
  function skipFinale() {
    const after = steps.findIndex(
      (s, i) => i > index && !FINALE.includes(s.kind),
    );
    setSub(0);
    setIndex(after < 0 ? steps.length : after);
  }
  /**
   * Click, Space and Enter move to the next shot. One press is one shot:
   * the position is remembered until the screen has moved on, and a held
   * key (auto-repeat) does nothing. A focused button keeps its own action.
   */
  const gate = useRef(createAdvanceGate());
  const advanceOnce = () => {
    if (gate.current(`${index}:${sub}`)) next();
  };
  const advanceRef = useRef(advanceOnce);
  advanceRef.current = advanceOnce;
  const onCutscene = step?.kind === "cutscene";
  useEffect(() => {
    if (!onCutscene) return;
    let consumed = "";
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const verdict = advanceKeyVerdict({
        key: e.key,
        repeat: e.repeat,
        modified: e.ctrlKey || e.metaKey || e.altKey || e.shiftKey,
        onControl: !!t?.closest(
          "button, a, input, textarea, select, [contenteditable]",
        ),
      });
      if (verdict === "pass") return;
      // Nothing behind the cutscene sees this key.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (verdict === "swallow") return;
      consumed = e.key;
      advanceRef.current();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key !== consumed) return;
      consumed = "";
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
  }, [onCutscene]);
  // Each step's own moment.
  useEffect(() => {
    if (!step) return;
    if (step.kind === "windowsClose")
      setClosing(onCloseWindows?.(WINDOW_CLOSE_STAGGER_MS) ?? 0);
    if (step.kind === "chat" || step.kind === "lastChat") audio.voice("Marcus");
    if (step.kind === "toast" || step.kind === "inbox")
      audio.sfx("notification");
    if (step.kind === "wipeFreezes") audio.sfx("glitch");
  }, [index]);
  useEffect(() => {
    if (shot?.headline) audio.sfx("notification");
  }, [index, sub]);
  // Advance on the step's clock.
  useEffect(() => {
    if (paused || !step) return;
    const ms = stepMs(step, reduceMotion, closing, shot);
    if (!Number.isFinite(ms)) return;
    const timer = setTimeout(next, ms);
    return () => clearTimeout(timer);
  }, [index, sub, paused, closing]);
  // A slow clock for animated pieces (episode lines, lantern flicker, LED).
  useEffect(() => {
    setTick(0);
    // Holds still while paused, so timed pieces resume where they were.
    const timer = setInterval(
      () => setTick((t) => (pausedRef.current ? t : t + 1)),
      100,
    );
    return () => clearInterval(timer);
  }, [index]);
  const title = endings[id].title;
  const controls = (
    <div className="row">
      <button onClick={() => setPaused(!paused)}>
        {paused ? "Resume" : "Pause"}
      </button>
      <button onClick={next}>Continue →</button>
    </div>
  );

  if (step && FINALE.includes(step.kind)) {
    const at = FINALE.indexOf(step.kind);
    return (
      <div className="ending-finale" data-step={step.kind}>
        {step.kind === "dawn" && (
          <div className="dawn-layer">
            {/* Reduce Motion: the tide and light switch in 80 ms; the
                step itself still holds for its shortened time. */}
            <DawnWallpaper
              ms={motionMs(stepMs(step, reduceMotion, 0), reduceMotion)}
            />
          </div>
        )}
        <div className={`wipe-frozen ${at === 0 ? "glitching" : ""}`}>
          <span>97%</span>
          <div className="progress-track">
            <i style={{ width: "97%" }} />
          </div>
          <p>Message delivered. Remote wipe stopped.</p>
        </div>
        {at >= 1 && (
          <section
            className={`finale-chat ${at > 1 || tick * 100 >= stepMs(step, reduceMotion, 0) - 700 ? "closed" : ""}`}
            aria-hidden={at > 1}
          >
            <header>{endingChat.speaker.title}</header>
            {at === 1 && <TypingIndicator name={endingChat.speaker.name} />}
          </section>
        )}
        {step.kind === "dawn" && (
          <span className="finale-whisper">
            For one moment, nobody is typing.
          </span>
        )}
        <button className="finale-skip" onClick={skipFinale}>
          Continue to epilogue →
        </button>
      </div>
    );
  }
  if (step?.kind === "ledShot")
    return (
      <>
        <div className="ending-screen blackout" data-step="ledShot">
          <p className="cutscene-caption led-caption" aria-live="polite">
            {tick * 100 >= 800 ? "Your camera light is on." : ""}
          </p>
        </div>
        {/* A sibling of the notch, not inside the ending screen's own
            stacking layer, so the lit light sits in its socket on top. */}
        {tick * 100 >= 800 && (step.final || tick * 100 < 800 + step.ms) && (
          <div
            className="webcam-led on held"
            data-final={step.final || undefined}
          />
        )}
      </>
    );
  if (step?.kind === "card" && step.silent)
    return (
      <div className="ending-screen blackout silent-card" data-step="card">
        <p className="ending-text">{step.text}</p>
      </div>
    );
  if (step?.kind === "titleCard")
    return (
      <div className="ending-dawn title-card" data-step="titleCard">
        <Wallpaper level={0} motion={!reduceMotion} />
        {tick * 100 >= step.holdMs && (
          <div className="final-title">
            <PixelSprite size={64} />
            <h1>AFTERWORD</h1>
          </div>
        )}
      </div>
    );
  if (step?.kind === "cutscene" && shot)
    return (
      <div
        className={`ending-screen cutscene-screen ending-${id}`}
        data-step="cutscene"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          advanceOnce();
        }}
      >
        <span className="eyebrow">
          {shot.headline ? "NEWS NOTIFICATION" : "AFTERWORD"}
        </span>
        <h1>{title}</h1>
        <figure
          className="cutscene"
          data-scene={shot.scene}
          data-shot={shot.id}
          data-frames={shot.frames}
          data-lights={shot.lightMode}
        >
          <CutsceneCanvas
            shot={shot}
            shotKey={`${index}:${sub}`}
            paused={paused}
            reduceMotion={reduceMotion}
            label={shot.caption}
          />
          {shot.headline && (
            <div className="cutscene-headline" key={shot.id}>
              <small>NEWS</small>
              <span>{shot.headline}</span>
            </div>
          )}
        </figure>
        <p className="cutscene-caption" aria-live="polite">
          {shot.caption}
        </p>
        {controls}
      </div>
    );
  if (step?.kind === "episode") {
    const { line } = episodeLineAt(tick * 100);
    const speaking: PlannedShot = {
      id: "episode9",
      scene: "micRoom",
      ms: episodeLines[line].ms,
      caption: episodeLines[line].text,
      motion: "idle",
      keyMs: 0,
      frames: reduceMotion ? "held" : "animated",
      lightMode: reduceFlashing ? "steady" : "alternating",
      fadeMs: shotFadeMs({ reduceMotion, reduceFlashing }),
    };
    return (
      <div className="ending-screen episode-screen" data-step="episode">
        <span className="eyebrow">LOW TIDE · S2 E9</span>
        <h1>The Lantern</h1>
        <div className="reel episode-reel">
          <div
            className="reel-screen episode-stage"
            data-scene="micRoom"
            data-frames={speaking.frames}
            data-line={line}
          >
            <CutsceneCanvas
              shot={speaking}
              shotKey={`episode:${line}`}
              paused={paused}
              reduceMotion={reduceMotion}
              speech={{
                blips: episodeLines[line].blips,
                character: EPISODE_VOICE,
              }}
              scale={3}
              label="A woman at a microphone, headphones on, reading from a script."
            />
            <span className="record-mark">LOW TIDE · S2 E9 · THE LANTERN</span>
            <span className="video-caption cutscene-caption" aria-live="polite">
              <b>CALLIE</b> {episodeLines[line].text}
            </span>
          </div>
          <div className="transport">
            <span>▷ Playing</span>
            <div className="progress-track">
              <i
                style={{
                  width: `${Math.min(100, ((tick * 100) / episodeMs) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
        {controls}
      </div>
    );
  }
  if (done && id === "A")
    // The final shot holds: black, and the camera light still on.
    return (
      <>
        <div className="ending-screen blackout ending-closing" data-step="done">
          <p className="ending-text">The case is closed.</p>
          <button className="primary" onClick={onDone}>
            {replay ? "Back to the gallery" : "Return to contractor portal"}
          </button>
        </div>
        <div className="webcam-led on held" data-final />
      </>
    );
  if (done)
    return (
      <div className={`ending-screen ending-${id}`} data-step="done">
        <PixelSprite size={80} />
        <span className="eyebrow">AFTERWORD</span>
        <h1>AFTERWORD</h1>
        <p className="ending-text">
          {id === "C" || id === "D"
            ? "This is Low Tide. Thanks for listening."
            : "The case is closed."}
        </p>
        <button className="primary" onClick={onDone}>
          {replay ? "Back to the gallery" : "Return to contractor portal"}
        </button>
      </div>
    );
  const lantern =
    step.kind === "credits"
      ? step.lantern === "red" ||
        (step.lantern === "flicker" && Math.floor(tick / 6) % 2 === 0)
      : id === "A" || id === "E0";
  // Credits: the text scrolls up over --bruise and Aftie stands at the
  // bottom holding his lantern (set piece 10).
  const credits = step.kind === "credits";
  return (
    <div className={`ending-screen ending-${id}`} data-step={step.kind}>
      {!credits && <PixelSprite size={80} corrupt={lantern} />}
      <span className="eyebrow">
        {step.kind === "credits"
          ? "CREDITS"
          : step.kind === "inbox"
            ? "CONTRACTOR INBOX"
            : step.kind === "chat" || step.kind === "lastChat"
              ? endingChat.speaker.title
              : "AFTERWORD"}
      </span>
      <h1>{step.kind === "inbox" ? step.subject : title}</h1>
      {step.kind === "chat" ? (
        <div className="last-chat">
          <article className="chat-bubble">
            <small>{endingChat.speaker.name}</small>
            <p>{step.text}</p>
          </article>
        </div>
      ) : step.kind === "lastChat" ? (
        <div className={`last-chat ${tick * 100 > 3500 ? "fading" : ""}`}>
          <article className="chat-bubble">
            <small>{endingChat.speaker.name}</small>
            <p>{endingChat.lastWord}</p>
          </article>
        </div>
      ) : step.kind === "toast" ? (
        <div className="ending-toast">{step.text}</div>
      ) : step.kind === "inbox" ? (
        <div className="ending-text inbox-mail">
          From: {step.from}
          <br />
          Subject: {step.subject}
          <br />
          <br />
          {step.body}
        </div>
      ) : step.kind === "credits" ? (
        <div className={`credits-scroll ${step.short ? "short" : ""}`}>
          <div
            className="credits-roll"
            style={
              reduceMotion
                ? { animation: "none" }
                : { animationDuration: `${stepMs(step, false, 0)}ms` }
            }
          >
            <h2>Thank you for listening.</h2>
            <p>AFTERWORD</p>
            <p>A story about paying attention.</p>
            {!step.short && (
              <>
                <p>Bramble OS · Low Tide · Aftie</p>
                <p>
                  Art drawn in code.
                  <br />
                  Music and voices synthesized in real time.
                </p>
                <p>
                  Pixelify Sans · Silkscreen · VT323
                  <br />M PLUS Rounded 1c · Caveat
                </p>
                <p>
                  For the people who keep showing up.
                  <br />
                  And the ones who notice.
                </p>
              </>
            )}
            <p>Professor was the best boy.</p>
          </div>
        </div>
      ) : step.kind === "menu" ? (
        <p className="ending-text">{step.text}</p>
      ) : (
        <p className="ending-text">{step.kind === "card" ? step.text : ""}</p>
      )}
      {credits && (
        <span className="credits-aftie">
          <PixelSprite size={80} corrupt={lantern} />
        </span>
      )}
      {step.kind === "menu" ? (
        <button className="primary" onClick={replay ? onDone : onReturn}>
          {replay ? "Back to the gallery" : "Return to Chapter 5"}
        </button>
      ) : (
        controls
      )}
    </div>
  );
}
