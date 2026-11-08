import { useEffect, useMemo, useState } from "react";
import { EndingId, endings } from "../../content/endings";
import { EndingStep, endingSteps, newsFor } from "../../content/endingSteps";
import { canon } from "../../content/canon";
import { useGame } from "../../engine/state/store";
import { PixelSprite } from "../../engine/sprites/PixelSprite";
import Wallpaper, { DawnWallpaper } from "../../engine/procedural/Wallpaper";
import Scene from "../../engine/procedural/Scene";
import TypedTranscript from "../../engine/audio/TypedTranscript";
import { audio } from "../../engine/audio/AudioEngine";
import { endingChat } from "../../content/chat";
import { TypingIndicator } from "../Chat/Chat";
import { motionMs } from "../../engine/vfx/effects";

/** Steps drawn over the live desktop as one continuous finale. */
const FINALE = ["wipeFreezes", "chatTypingCloses", "windowsClose", "dawn"];
const WINDOW_CLOSE_STAGGER_MS = 450;
const EPISODE_LINE_MS = 6500;

/** Episode 9's lines, speaker labels removed. */
const episodeLines = canon.texts.episode9
  .split(/[A-Z]+: /)
  .map((l) => l.trim())
  .filter(Boolean);

function stepMs(step: EndingStep, reduceMotion: boolean, windows: number) {
  switch (step.kind) {
    case "chat":
      return 4500;
    case "toast":
      return 4000;
    case "news":
      return step.everyMs;
    case "card":
      return 5000;
    case "wipeCompletes":
      return 3000;
    case "wipeFreezes":
      return reduceMotion ? 600 : 2500;
    case "chatTypingCloses":
      return (reduceMotion ? 0 : endingChat.finaleTypingMs) + 700;
    case "windowsClose":
      return Math.max(900, windows * WINDOW_CLOSE_STAGGER_MS + 600);
    case "dawn":
      return reduceMotion ? 1500 : step.ms;
    case "episode":
      return episodeLines.length * EPISODE_LINE_MS;
    case "ledShot":
      // Black first, then the light holds for its full time, then off.
      return 800 + step.ms + 600;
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
  /** Gallery replay: read nothing from the current run, change nothing. */
  replay?: boolean;
}) {
  const g = useGame(),
    runFlags = replay ? [] : g.flags,
    reduceMotion = g.settings.reduceMotion;
  const steps = endingSteps[id];
  const [index, setIndex] = useState(0),
    [sub, setSub] = useState(0),
    [paused, setPaused] = useState(false),
    [closing, setClosing] = useState(0),
    [tick, setTick] = useState(0);
  const step: EndingStep | undefined = steps[index];
  const done = index >= steps.length;
  const news = useMemo(
    () => (step?.kind === "news" ? newsFor(step.items, runFlags) : []),
    [index],
  );
  function next() {
    if (step?.kind === "news" && sub < news.length - 1) {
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
  // Each step's own moment.
  useEffect(() => {
    if (!step) return;
    if (step.kind === "windowsClose")
      setClosing(onCloseWindows?.(WINDOW_CLOSE_STAGGER_MS) ?? 0);
    if (step.kind === "chat" || step.kind === "lastChat") audio.voice("Marcus");
    if (step.kind === "toast" || step.kind === "inbox")
      audio.sfx("notification");
    if (step.kind === "wipeFreezes") audio.sfx("glitch");
    if (step.kind === "episode") {
      audio.voice("Callie");
      const timer = setInterval(() => audio.voice("Callie"), 260);
      return () => clearInterval(timer);
    }
  }, [index]);
  useEffect(() => {
    if (step?.kind === "news") audio.sfx("notification");
  }, [index, sub]);
  // Advance on the step's clock.
  useEffect(() => {
    if (paused || !step) return;
    const ms = stepMs(step, reduceMotion, closing);
    if (!Number.isFinite(ms)) return;
    const timer = setTimeout(next, ms);
    return () => clearTimeout(timer);
  }, [index, sub, paused, closing]);
  // A slow clock for animated pieces (episode lines, lantern flicker, LED).
  useEffect(() => {
    setTick(0);
    const timer = setInterval(() => setTick((t) => t + 1), 100);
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
      <div className="ending-screen blackout" data-step="ledShot">
        {tick * 100 >= 800 && tick * 100 < 800 + step.ms && (
          <div className="webcam-led on held" />
        )}
      </div>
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
  if (step?.kind === "episode") {
    const line = Math.min(
      episodeLines.length - 1,
      Math.floor((tick * 100) / EPISODE_LINE_MS),
    );
    return (
      <div className="ending-screen episode-screen" data-step="episode">
        <span className="eyebrow">LOW TIDE · S2 E9</span>
        <h1>The Lantern</h1>
        <div className="reel episode-reel">
          <div className="reel-screen dim">
            <Scene scene="mic" seed="episode9" width={480} />
            <span className="record-mark">LOW TIDE · S2 E9 · THE LANTERN</span>
            <span className="video-caption">
              <b>CALLIE</b>{" "}
              <TypedTranscript
                key={line}
                character="Callie"
                text={episodeLines[line]}
              />
            </span>
          </div>
          <div className="transport">
            <span>▷ Playing</span>
            <div className="progress-track">
              <i
                style={{
                  width: `${Math.min(100, ((tick * 100) / (episodeLines.length * EPISODE_LINE_MS)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
        {controls}
      </div>
    );
  }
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
        {step.kind === "news"
          ? "NEWS NOTIFICATION"
          : step.kind === "credits"
            ? "CREDITS"
            : step.kind === "inbox"
              ? "CONTRACTOR INBOX"
              : step.kind === "chat" || step.kind === "lastChat"
                ? endingChat.speaker.title
                : "AFTERWORD"}
      </span>
      <h1>{step.kind === "inbox" ? step.subject : title}</h1>
      {step.kind === "news" ? (
        <div className="ending-text news-card" key={sub}>
          {news[sub]?.text}
        </div>
      ) : step.kind === "chat" ? (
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
      ) : step.kind === "wipeCompletes" ? (
        <div className="wipe-complete">
          <div className="progress-track">
            <i style={{ width: `${Math.min(100, 97 + tick * 0.15)}%` }} />
          </div>
          <span>
            {Math.min(100, Math.floor(97 + tick * 0.15))}% · Remote wipe
          </span>
        </div>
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
