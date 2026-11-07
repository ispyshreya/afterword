import { useEffect, useRef } from "react";
import { ChatMessage, useGame } from "../../engine/state/store";
import { chatItems, viewOf } from "../../content/visibility";
import { canon } from "../../content/canon";
import { ContentItem } from "../../content/types";
import { chatClock, chatPinId } from "../../content/pins";
import { availableChoices, persona } from "../../content/chat";
import { Portrait } from "../../engine/procedural/Scene";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
import { chatIdle, useChatPace } from "../../engine/systems/chatPacer";
import { useFx } from "../../engine/vfx/fxStore";
import { audio } from "../../engine/audio/AudioEngine";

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
}: {
  message: ChatMessage;
  index: number;
}) {
  const item = chatItem(message, index);
  return (
    <article
      className={`chat-bubble ${message.who === "You" ? "outgoing" : ""}`}
      data-chat={index}
      draggable
      onDragStart={(e) => startPinDrag(e, item)}
      onContextMenu={(e) => openContext(e, item)}
    >
      <small>
        {message.who} · {chatClock(message.at)}
      </small>
      <p>{message.text}</p>
    </article>
  );
}

/** Marcus is typing. */
export function TypingIndicator({ name }: { name: string }) {
  // Soft typing clicks while the indicator is on screen.
  useEffect(() => {
    audio.typing(true);
    return () => audio.typing(false);
  }, []);
  return (
    <div className="chat-typing" role="status" aria-label={`${name} is typing`}>
      <span />
      <span />
      <span />
    </div>
  );
}

export default function Chat() {
  const g = useGame(),
    pace = useChatPace(),
    bottom = useRef<HTMLDivElement>(null);
  // During set piece 5 the window keeps its old face until the title is retyped.
  const photo = useFx((s) => s.chatPhoto),
    retyping = useFx((s) => s.chatTitle !== null);
  const who = persona(retyping ? Math.min(g.chapter, 6) : g.chapter);
  const shown = Math.min(pace.shown, g.chatLog.length);
  useEffect(() => {
    bottom.current?.scrollIntoView({
      behavior: g.settings.reduceMotion ? "auto" : "smooth",
    });
  }, [shown, pace.typing]);
  const idle = chatIdle(pace, g.chatLog.length);
  const choices = idle ? availableChoices(g) : [];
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
          <Portrait name={who.portrait} size={42} />
        </button>
        {photo && (
          <span className="chat-photo-in" aria-hidden="true">
            <Portrait name={photo} size={42} />
          </span>
        )}
        <div>
          <h3>{who.name}</h3>
          <small>Head of Trust & Safety · {who.status}</small>
        </div>
      </header>
      <div className="chat-messages" aria-live="polite">
        {g.chatLog
          .slice(0, shown)
          .map((m, i) =>
            m.ghost ? null : <ChatBubble key={i} message={m} index={i} />,
          )}
        {pace.typing && <TypingIndicator name={who.name} />}
        <div ref={bottom} />
      </div>
      <div className="chat-replies">
        {choices.map(({ beat, choice }) => (
          <button
            key={`${beat.id}.${choice.id}`}
            onClick={() => g.choose(beat.id, choice.id)}
          >
            {choice.label}
          </button>
        ))}
        {idle && !choices.length && (
          <small className="chat-idle">
            {who.name.split(" ")[0]} is online.
          </small>
        )}
      </div>
    </div>
  );
}
