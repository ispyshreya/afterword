import { useEffect } from "react";
import { create } from "zustand";
import { spriteSvg } from "../../art-next/core";
import { TOAST_AVATAR_FRAME } from "../../art-next/notifications";
import { PixelSprite } from "../../art-next/PixelSprite";
import { audio } from "../audio/AudioEngine";
import { ChatMessage, useGame } from "../state/store";
import { WIPE_TOTAL_SECONDS, countdownLabel } from "../systems/clock";
import { onChatDelivered, useChatPace } from "../systems/chatPacer";
import { triggers } from "../systems/triggers";
import { persona } from "../../content/chat";
import { Portrait } from "../procedural/Scene";

const toastFrame = `data:image/svg+xml,${encodeURIComponent(spriteSvg(TOAST_AVATAR_FRAME))}`;

/** The single toast line shown above the taskbar. */
export function ToastCard({ text }: { text: string }) {
  return (
    <div className="toast">
      <span className="toast-avatar" aria-hidden="true">
        <img src={toastFrame} width={40} height={40} alt="" />
        <PixelSprite size={24} />
      </span>
      <span>{text}</span>
    </div>
  );
}

/**
 * The remote-wipe banner (set piece 8): full width across the top of the
 * stage in the Afterword console's own style, with a red lantern flame.
 */
export function WipeBanner({ seconds }: { seconds: number }) {
  return (
    <div className="wipe-bar" role="status">
      <span className="wipe-flame" aria-hidden="true">
        <svg viewBox="0 0 12 16" width="18" height="24">
          <path d="M6 15 C1 12 2 7 6 1 C10 7 11 12 6 15 Z" />
          <path
            className="core"
            d="M6 14 C4 12 4.5 9.5 6 7 C7.5 9.5 8 12 6 14 Z"
          />
        </svg>
      </span>
      <span className="wipe-label">
        <b>afterword</b> REMOTE WIPE IN PROGRESS
        <small>Local files are being removed. Drive T: remains mounted.</small>
      </span>
      <progress max={WIPE_TOTAL_SECONDS} value={WIPE_TOTAL_SECONDS - seconds} />
      <strong>{countdownLabel(seconds)}</strong>
    </div>
  );
}

/** Shows the store's current toast, if any. */
export function Toast() {
  const text = useGame((s) => s.toastText);
  // A new notification chimes.
  useEffect(() => {
    if (text) audio.sfx("notification");
  }, [text]);
  return text ? <ToastCard key={text} text={text} /> : null;
}

// --- Chat notifications (Marcus writes while his window is closed) ----------

/** How long a chat toast stays up after its latest line. */
export const CHAT_TOAST_MS = 6000;
/** A burst of lines never keeps one toast up longer than this. */
export const CHAT_TOAST_MAX_MS = 15000;
/** The longest preview of a line in a toast, in characters. */
export const CHAT_PREVIEW_CHARS = 90;

/** The one chat toast: lines that arrive while it is up fold into it. */
export type ChatNotice = {
  /** Log index of the first line in this toast (the chat opens there). */
  index: number;
  /** Lines folded into this toast. */
  count: number;
  shownAt: number;
  until: number;
};
type Notices = {
  chat: ChatNotice | null;
  /** Log index the chat window should bring into view when it opens. */
  jumpTo: number | null;
};
export const useNotices = create<Notices>(() => ({ chat: null, jumpTo: null }));

/**
 * A line arrives at `now`. Within a toast's life it folds into that toast
 * (count + 1, the toast stays a little longer, up to a cap); otherwise it
 * starts a new toast. There is never more than one chat toast.
 */
export function foldChatNotice(
  current: ChatNotice | null,
  index: number,
  now: number,
): ChatNotice {
  if (current && now < current.until)
    return {
      ...current,
      count: current.count + 1,
      until: Math.min(now + CHAT_TOAST_MS, current.shownAt + CHAT_TOAST_MAX_MS),
    };
  return { index, count: 1, shownAt: now, until: now + CHAT_TOAST_MS };
}

/** The first line of a message, short enough for a toast. */
export function chatPreview(text: string) {
  const line = text.split("\n").find((l) => l.trim()) ?? "";
  const trimmed = line.trim();
  return trimmed.length > CHAT_PREVIEW_CHARS
    ? trimmed.slice(0, CHAT_PREVIEW_CHARS - 1).trimEnd() + "…"
    : trimmed;
}

/** Marcus's lines the player has not seen: delivered after `seen`. */
export function unreadCount(
  log: readonly ChatMessage[],
  seen: number,
  shown: number,
) {
  let n = 0;
  for (let i = Math.max(0, seen); i < Math.min(shown, log.length); i++)
    if (log[i].who === "Marcus" && !log[i].ghost) n++;
  return n;
}
export const useUnreadChat = () => {
  const log = useGame((s) => s.chatLog),
    seen = useGame((s) => s.chatSeen),
    shown = useChatPace((s) => s.shown);
  return unreadCount(log, seen, shown);
};
/** "1 unread message", "3 unread messages". */
export const unreadLabel = (n: number) =>
  `${n} unread message${n === 1 ? "" : "s"}`;

let chatVisible = false,
  hideTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleHide(until: number) {
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(
    () => {
      hideTimer = null;
      const chat = useNotices.getState().chat;
      if (chat && Date.now() >= chat.until) useNotices.setState({ chat: null });
      else if (chat) scheduleHide(chat.until);
    },
    Math.max(0, until - Date.now()),
  );
}
export function dismissChatNotice() {
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = null;
  useNotices.setState({ chat: null });
}

/** The app shell reports whether the chat window is on screen. */
export function setChatVisible(visible: boolean) {
  chatVisible = visible;
  if (!visible) return;
  useGame.getState().markChatSeen(useChatPace.getState().shown);
  dismissChatNotice();
}

/** A line Marcus just delivered: read at once, or announced. */
export function chatDelivered(index: number, now = Date.now()) {
  if (chatVisible) {
    useGame.getState().markChatSeen(index + 1);
    return;
  }
  const chat = foldChatNotice(useNotices.getState().chat, index, now);
  useNotices.setState({ chat });
  scheduleHide(chat.until);
}

/** Start announcing chat lines (once, from the app shell). */
export function startChatNotices() {
  const off = onChatDelivered((i) => chatDelivered(i));
  // A different run was loaded: its toast and jump target no longer apply.
  const offBus = triggers.subscribe((e) => {
    if (e.type === "chatSettle" || e.type === "chatReset") {
      dismissChatNotice();
      useNotices.setState({ jumpTo: null });
      if (chatVisible) setChatVisible(true);
    }
  });
  return () => {
    off();
    offBus();
  };
}

/** The chat toast: Marcus's face, his name and the first line. */
export function ChatToastCard({
  name,
  portrait,
  text,
  count,
  index,
  onOpen,
}: {
  index: number;
  name: string;
  portrait: string;
  text: string;
  count: number;
  onOpen: () => void;
}) {
  const more = count > 1 ? `${count} new messages` : "";
  return (
    <button
      className="toast chat-toast"
      data-chat-index={index}
      onClick={onOpen}
    >
      <span className="chat-toast-face" aria-hidden="true">
        <Portrait name={portrait} size={48} />
      </span>
      <span className="chat-toast-text">
        <strong>
          {name}
          <span className="sr-only">:</span>
          {more && <small> {more}</small>}
        </strong>
        <span>{text}</span>
        <span className="sr-only"> Open chat</span>
      </span>
    </button>
  );
}

function ChatToast({ onOpen }: { onOpen: (index: number) => void }) {
  const chat = useNotices((s) => s.chat),
    log = useGame((s) => s.chatLog),
    chapter = useGame((s) => s.chapter);
  const message = chat ? log[chat.index] : undefined;
  if (!chat || !message) return null;
  const who = persona(chapter);
  return (
    <ChatToastCard
      name={who.name.split(" ")[0]}
      portrait={who.portrait}
      text={chatPreview(message.text)}
      count={chat.count}
      index={chat.index}
      onOpen={() => {
        dismissChatNotice();
        onOpen(chat.index);
      }}
    />
  );
}

/**
 * The notification area above the tray: the system toast and, on the
 * desktop, the chat toast. At most one of each, so bursts never stack.
 */
export function Toasts({
  chat,
  onOpenChat,
}: {
  chat: boolean;
  onOpenChat: (index: number) => void;
}) {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {chat && <ChatToast onOpen={onOpenChat} />}
      <Toast />
    </div>
  );
}

/** Shows the wipe banner while the remote wipe runs. */
export function WipeBar() {
  const seconds = useGame((s) => s.wipeSeconds);
  return seconds === null ? null : <WipeBanner seconds={seconds} />;
}
