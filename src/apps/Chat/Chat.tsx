import { useEffect, useRef } from "react";
import { ChatMessage, useGame } from "../../engine/state/store";
import { chatItems, viewOf } from "../../content/visibility";
import { canon } from "../../content/canon";
import { ContentItem } from "../../content/types";
import { chatClock, chatPinId } from "../../content/pins";
import { availableChoices, persona } from "../../content/chat";
import { Portrait } from "../../engine/procedural/Scene";
import {
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import {
  FocusProps,
  standaloneFocus,
  useRovingFocus,
} from "../../engine/os/keyboard";
import { chatIdle, useChatPace } from "../../engine/systems/chatPacer";
import { useFx } from "../../engine/vfx/fxStore";
import { audio } from "../../engine/audio/AudioEngine";
import { useNotices } from "../../engine/os/Notifications";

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
  focus = standaloneFocus,
}: {
  message: ChatMessage;
  index: number;
  /** Keyboard focus: one tab stop for the log, arrows between bubbles. */
  focus?: FocusProps;
}) {
  const item = chatItem(message, index);
  return (
    <article
      className={`chat-bubble ${message.who === "You" ? "outgoing" : ""}`}
      data-chat={index}
      {...focus}
      draggable
      onDragStart={(e) => startPinDrag(e, item)}
      onContextMenu={(e) => openContext(e, item)}
      onKeyDown={menuOnEnter}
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
  const log = useRef<HTMLDivElement | null>(null),
    newest = useRef(-1);
  const jumpTo = useNotices((s) => s.jumpTo),
    jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    // Opened from a chat toast: that line comes into view and takes focus.
    if (useNotices.getState().jumpTo !== null) return;
    // A player reading older messages by keyboard is not pulled to the end
    // by a new one; the bubble with focus stays where it is.
    const el = document.activeElement as HTMLElement | null;
    const reading =
      !!el?.dataset?.chat &&
      el.matches(":focus-visible") &&
      log.current?.contains(el) &&
      Number(el.dataset.chat) < newest.current;
    newest.current = shown - 1;
    if (reading) return;
    bottom.current?.scrollIntoView({
      behavior: g.settings.reduceMotion ? "auto" : "smooth",
    });
  }, [shown, pace.typing]);
  useEffect(() => {
    if (jumpTo === null) return;
    const el = log.current?.querySelector<HTMLElement>(
      `[data-chat="${jumpTo}"]`,
    );
    if (!el) return;
    useNotices.setState({ jumpTo: null });
    el.scrollIntoView({
      block: "center",
      behavior: g.settings.reduceMotion ? "auto" : "smooth",
    });
    el.focus({ preventScroll: true });
    el.classList.add("jumped");
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = setTimeout(() => el.classList.remove("jumped"), 2400);
  }, [jumpTo, shown]);
  useEffect(
    () => () => {
      if (jumpTimer.current) clearTimeout(jumpTimer.current);
    },
    [],
  );
  const idle = chatIdle(pace, g.chatLog.length);
  const choices = idle ? availableChoices(g) : [];
  const [avatar] = chatItems(viewOf(g));
  const visible = g.chatLog
    .slice(0, shown)
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => !m.ghost);
  // The newest bubble is the one in the tab order until the player moves.
  // Bubbles keep their place in the log as their key, so new ones cannot
  // shift the stop or take focus.
  const roving = useRovingFocus(
    visible.map(({ i }) => i),
    "last",
  );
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
      <div
        className="chat-messages"
        aria-live="polite"
        {...roving.listProps}
        ref={(el) => {
          roving.listProps.ref(el);
          log.current = el;
        }}
      >
        {visible.map(({ m, i }) => (
          <ChatBubble
            key={i}
            message={m}
            index={i}
            focus={roving.itemProps(i)}
          />
        ))}
        {pace.typing && <TypingIndicator name={who.name} />}
        <div ref={bottom} />
      </div>
      <div className="chat-replies">
        {choices.map(({ beat, choice }) => (
          <button
            key={`${beat.id}.${choice.id}`}
            onClick={(e) => {
              g.choose(beat.id, choice.id);
              // The replies leave with the choice: by keyboard (no pointer on
              // this click), focus moves to the log rather than dropping out.
              if (e.detail === 0)
                requestAnimationFrame(() =>
                  log.current
                    ?.querySelector<HTMLElement>('[data-roving][tabindex="0"]')
                    ?.focus(),
                );
            }}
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
