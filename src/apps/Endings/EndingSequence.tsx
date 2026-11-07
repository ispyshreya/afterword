import { useEffect, useState } from "react";
import { EndingId, endings } from "../../content/endings";
import { canon } from "../../content/canon";
import { useGame } from "../../engine/state/store";
import { PixelSprite } from "../../engine/sprites/PixelSprite";
import Wallpaper from "../../engine/procedural/Wallpaper";
import { audio } from "../../engine/audio/AudioEngine";
import { endingChat } from "../../content/chat";
import { TypingIndicator } from "../Chat/Chat";
export default function EndingSequence({
  id,
  onDone,
  onReturn,
  replay = false,
}: {
  id: EndingId;
  onDone: () => void;
  onReturn: () => void;
  /** Gallery replay: read nothing from the current run, change nothing. */
  replay?: boolean;
}) {
  const g = useGame(),
    runFlags = replay ? [] : g.flags,
    good = id === "C" || id === "D";
  const [phase, setPhase] = useState(
      good ? "finale" : id === "A" ? "led" : "news",
    ),
    [step, setStep] = useState(0),
    [paused, setPaused] = useState(false),
    // Good endings: his chat window is typing, then closes on its own.
    [chatOpen, setChatOpen] = useState(good);
  useEffect(() => {
    if (phase !== "finale" || !chatOpen) return;
    const timer = setTimeout(
      () => setChatOpen(false),
      g.settings.reduceMotion ? 0 : endingChat.finaleTypingMs,
    );
    return () => clearTimeout(timer);
  }, [phase]);
  const cards = [
    ...endings[id].cards,
    ...(id === "A" && runFlags.includes("flaggedDevan")
      ? ["Line cook questioned in podcaster’s death; no charges."]
      : []),
    ...(id === "B" && runFlags.includes("pressTestimony")
      ? ["Anonymous audio’s authenticity disputed"]
      : []),
  ];
  function next() {
    audio.voice(good ? "Callie" : "Wren");
    if (phase === "finale" || phase === "led") setPhase("news");
    else if (phase === "news") {
      if (step < cards.length - 1) setStep((s) => s + 1);
      else setPhase(good ? "episode" : "credits");
    } else if (phase === "episode") setPhase("credits");
    else if (phase === "credits") setPhase(id === "D" ? "marcus" : "done");
    else if (phase === "marcus") setPhase("priya");
    else if (phase === "priya") setPhase("dawn");
    else setPhase("done");
  }
  useEffect(() => {
    if (paused || phase === "done") return;
    const duration =
      phase === "finale"
        ? g.settings.reduceMotion
          ? 80
          : 20000
        : phase === "led"
          ? 1000
          : phase === "dawn"
            ? 8000
            : phase === "credits"
              ? 16000
              : phase === "episode"
                ? 26000
                : phase === "priya"
                  ? 11000
                  : phase === "news"
                    ? id === "B"
                      ? 6000
                      : 4000
                    : 5000;
    const timer = setTimeout(next, duration);
    return () => clearTimeout(timer);
  }, [phase, step, paused]);
  useEffect(() => {
    if (phase === "episode") {
      audio.voice("Callie");
      const timer = setInterval(() => audio.voice("Callie"), 260);
      return () => clearInterval(timer);
    }
  }, [phase]);
  if (phase === "finale")
    return (
      <div className="ending-finale">
        <div className="dawn-layer">
          <Wallpaper level={0} motion={!g.settings.reduceMotion} />
        </div>
        <div className="wipe-frozen">
          <span>97%</span>
          <div className="progress-track">
            <i style={{ width: "97%" }} />
          </div>
          <p>Message delivered. Remote wipe stopped.</p>
        </div>
        {good && (
          <section
            className={`finale-chat ${chatOpen ? "" : "closed"}`}
            aria-hidden={!chatOpen}
          >
            <header>{endingChat.speaker.title}</header>
            {chatOpen && <TypingIndicator name={endingChat.speaker.name} />}
          </section>
        )}
        <span className="finale-whisper">
          For one moment, nobody is typing.
        </span>
        <button className="finale-skip" onClick={next}>
          Continue to epilogue →
        </button>
      </div>
    );
  if (phase === "led")
    return (
      <div className="ending-screen blackout">
        <div className="webcam-led on" />
      </div>
    );
  if (phase === "dawn")
    return (
      <div className="ending-dawn">
        <Wallpaper level={0} motion={!g.settings.reduceMotion} />
      </div>
    );
  return (
    <div className={`ending-screen ending-${id}`}>
      <PixelSprite
        size={80}
        corrupt={id === "A" || (id === "B" && step % 2 === 0)}
      />
      <span className="eyebrow">
        {phase === "news"
          ? "NEWS NOTIFICATION"
          : phase === "episode"
            ? "LOW TIDE · S2 E9"
            : phase === "credits"
              ? "CREDITS"
              : phase === "priya"
                ? "CONTRACTOR INBOX"
                : "AFTERWORD"}
      </span>
      <h1>
        {phase === "episode"
          ? "The Lantern"
          : phase === "priya"
            ? "0388"
            : phase === "done"
              ? "AFTERWORD"
              : endings[id].title}
      </h1>
      {phase === "news" ? (
        <div className="ending-text" key={step}>
          {cards[step]}
        </div>
      ) : phase === "episode" ? (
        <div className="ending-text episode-nine">
          {canon.texts.episode9
            .split("CALLIE: ")
            .filter(Boolean)
            .map((line, i) => (
              <p key={i}>{line}</p>
            ))}
        </div>
      ) : phase === "credits" ? (
        <div className="credits-scroll">
          <h2>Thank you for listening.</h2>
          <p>AFTERWORD</p>
          <p>A story about paying attention.</p>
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
          <p>Professor was the best boy.</p>
        </div>
      ) : phase === "marcus" ? (
        <div className="last-chat">
          <article className="chat-bubble">
            <small>{endingChat.speaker.name}</small>
            <p>{endingChat.lastWord}</p>
          </article>
        </div>
      ) : phase === "priya" ? (
        <div className="ending-text">
          From: unknown sender
          <br />
          Subject: 0388
          <br />
          <br />
          I’m alive. They moved me to a ‘special project’ in Maine and I walked
          out. Thank you for finishing it.
          <br />— P.N. (0388)
        </div>
      ) : (
        <p className="ending-text">
          {id === "E0"
            ? "Something about this didn’t sit right."
            : good
              ? "This is Low Tide. Thanks for listening."
              : "The case is closed."}
        </p>
      )}
      {phase !== "done" ? (
        <div className="row">
          <button onClick={() => setPaused(!paused)}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button onClick={next}>Continue →</button>
        </div>
      ) : (
        <button
          className="primary"
          onClick={replay ? onDone : id === "E0" ? onReturn : onDone}
        >
          {replay
            ? "Back to the gallery"
            : id === "E0"
              ? "Return to Chapter 5"
              : "Return to contractor portal"}
        </button>
      )}
    </div>
  );
}
