import { useEffect, useRef, useState } from "react";
import { ChatMessage, useGame } from "../../engine/state/store";
import { chatItems, viewOf } from "../../content/visibility";
import { canon } from "../../content/canon";
import { ContentItem } from "../../content/types";
import {
  chatClock,
  chatDeliveries,
  chatPinId,
  replyQuestionOpen,
} from "../../content/pins";
import { Portrait } from "../../engine/procedural/Scene";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";

/** Every chat bubble is an ordinary item: right-click or drag to pin it. */
export function chatItem(message: ChatMessage, index: number): ContentItem {
  return {
    id: chatPinId(index),
    evidenceId: message.evidenceId,
    title: `${message.who} · ${chatClock(message.at)}`,
    app: "Chat",
    chapter: message.chapter,
    body: message.text,
    folder: message.who,
    date: canon.dates.present.slice(0, 10),
  };
}

export function ChatBubble({
  message,
  index,
  typing = false,
}: {
  message: ChatMessage;
  index: number;
  typing?: boolean;
}) {
  const item = chatItem(message, index);
  return (
    <article
      className={`chat-bubble ${message.who === "You" ? "outgoing" : ""}`}
      data-chat={index}
      draggable={!typing}
      onDragStart={(e) => startPinDrag(e, item)}
      onContextMenu={(e) => openContext(e, item)}
    >
      <small>
        {message.who} · {chatClock(message.at)}
      </small>
      <p>{typing ? "● ● ●" : message.text}</p>
    </article>
  );
}

export default function Chat() {
  const g = useGame(),
    bottom = useRef<HTMLDivElement>(null),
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
  const askedHowLong = g.chatLog.some(
    (m) => m.evidenceId === "E_MARCUS_WESTCOAST",
  );
  const [avatar] = chatItems(viewOf(g));
  return (
    <div className="chat-app">
      <header className="chat-contact">
        <button
          className="avatar"
          title="Marcus’s profile"
          aria-label="Marcus’s profile"
          draggable
          onDragStart={(e) => startPinDrag(e, avatar)}
          onContextMenu={(e) => openContext(e, avatar)}
          onClick={(e) => openContext(e, avatar)}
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
      </header>
      <div className="chat-messages">
        {g.chatLog.map((m, i) => (
          <ChatBubble
            key={i}
            message={m}
            index={i}
            typing={i === g.chatLog.length - 1 && typing}
          />
        ))}
        <div ref={bottom} />
      </div>
      <div className="chat-replies">
        {chatDeliveries
          .filter(
            (d) =>
              d.reply &&
              replyQuestionOpen(g.chapter) &&
              g.chapter >= d.fromChapter &&
              !g.chatLog.some((m) => m.evidenceId === d.evidenceId),
          )
          .map((d) => (
            <button
              key={d.evidenceId}
              onClick={() => {
                g.chat(d.reply!, "You");
                g.sayEvidence(d.evidenceId);
              }}
            >
              {d.reply}
            </button>
          ))}
        {g.chapter < 5 && !g.flags.includes("askedAbout0388") && (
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
        )}
        {g.chapter === 3 && !g.flags.includes("askedInstallDate") && (
          <button
            onClick={() => {
              g.flag("askedInstallDate");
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
        {g.chapter >= 5 && (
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
        {g.chapter < 5 &&
          askedHowLong &&
          g.flags.includes("askedAbout0388") &&
          !(g.chapter === 3 && !g.flags.includes("askedInstallDate")) && (
            <small className="chat-idle">Marcus is online.</small>
          )}
      </div>
    </div>
  );
}
