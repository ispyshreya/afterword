import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { Portrait } from "../../engine/procedural/Scene";
export default function Chat() {
  const g = useGame(),
    bottom = useRef<HTMLDivElement>(null),
    [history, setHistory] = useState(false),
    [typing, setTyping] = useState(false);
  useEffect(() => {
    setTyping(true);
    const timer = setTimeout(
      () => {
        setTyping(false);
        bottom.current?.scrollIntoView({
          behavior: g.settings.reduceMotion ? "auto" : "smooth",
        });
      },
      Math.min(3500, Math.max(600, (g.chatLog.at(-1)?.text.length || 1) * 10)),
    );
    return () => clearTimeout(timer);
  }, [g.chatLog.length]);
  return (
    <div className="chat-app">
      <header className="chat-contact">
        <button
          className="avatar"
          title="Pin Marcus’s avatar"
          onContextMenu={(e) => {
            e.preventDefault();
            g.pin("E_MARCUS_AVATAR");
          }}
          onClick={() => g.pin("E_MARCUS_AVATAR")}
        >
          <Portrait
            name={g.chapter >= 6 ? "MarcusAfter" : "Marcus"}
            size={42}
          />
        </button>
        <div>
          <h3>Marcus {g.chapter >= 7 ? "Dunleavy" : "Hale"}</h3>
          <small>
            Head of Trust & Safety ·{" "}
            {g.chapter >= 6 ? "available" : "happy to help"}
          </small>
        </div>
        <button className="bare" onClick={() => setHistory(!history)}>
          {history ? "Live" : "History"}
        </button>
      </header>
      <div className="chat-messages">
        {history ? (
          <>
            {["E_MARCUS_WESTCOAST", "E_MARCUS_SLIP"]
              .filter((id) => evidenceById[id].chapter <= g.chapter)
              .map((id) => (
                <article className="chat-bubble" key={id}>
                  <small>Marcus · Chapter {evidenceById[id].chapter}</small>
                  <p>{evidenceById[id].body}</p>
                  <button
                    onClick={() => {
                      g.openEvidence(id);
                      g.pin(id);
                    }}
                  >
                    Pin to Notebook
                  </button>
                </article>
              ))}
          </>
        ) : (
          g.chatLog.map((m, i) => (
            <article
              key={i}
              className={`chat-bubble ${m.who === "You" ? "outgoing" : ""}`}
            >
              <small>
                {m.who} ·{" "}
                {new Date(
                  new Date("2026-03-23T09:00:00").getTime() + m.at * 1000,
                ).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
              <p>{i === g.chatLog.length - 1 && typing ? "● ● ●" : m.text}</p>
            </article>
          ))
        )}
        <div ref={bottom} />
      </div>
      <div className="chat-replies">
        {g.chapter < 5 ? (
          <>
            <button
              onClick={() => {
                g.chat("How long have you been at Afterword?", "You");
                g.chat(evidenceById.E_MARCUS_WESTCOAST.body);
                g.openEvidence("E_MARCUS_WESTCOAST");
              }}
            >
              How long have you been at Afterword?
            </button>
            <button
              onClick={() => {
                g.chat("What happened to EXEC-0388?", "You");
                g.flag("askedAbout0388");
                g.chat(
                  "Priya! great kid. got pulled onto a rush job. you're fresh eyes!",
                );
              }}
            >
              What happened to EXEC-0388?
            </button>
            {g.chapter === 3 && (
              <button
                onClick={() => {
                  g.chat(
                    "It was installed Oct 3. You got this laptop in March.",
                    "You",
                  );
                  setTimeout(() => g.chat("clock drift, probably."), 9000);
                }}
              >
                The install date doesn’t fit.
              </button>
            )}
          </>
        ) : (
          <button
            onClick={() =>
              g.chat(
                g.chapter >= 6
                  ? "I am still working."
                  : "I’ll keep reviewing them myself.",
                "You",
              )
            }
          >
            Keep working
          </button>
        )}
        <button onClick={() => setHistory(true)}>
          Review pinnable messages
        </button>
      </div>
    </div>
  );
}
