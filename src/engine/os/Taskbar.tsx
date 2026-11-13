import { useState } from "react";
import { Icon, PixelSprite } from "../../art-next/PixelSprite";
import { useGame } from "../state/store";
import { isAway, trayEyesOpen } from "../systems/watch";
import { useFx } from "../vfx/fxStore";
import DateTimePanel from "./DateTimePanel";
import { AFTIE_TRAY_ASLEEP } from "../../art-next/icons";
import { trayClockLabel } from "../systems/clock";
import { pinDropped } from "./ContextMenu";
import type { OpenApp, WindowSystem } from "./WindowManager";
import { unreadLabel, useUnreadChat } from "./Notifications";
import { NewsDot, NEWS_DESC } from "./NewsDot";
import { appHasNews } from "../../content/news";
import { persona } from "../../content/chat";

/** Hover text for the tray's status icons. */
export const trayStatus = {
  wifi: "Wi-Fi · offline workspace (Afterword secure tunnel)",
  battery: "Battery · 82% · plugged in",
};

export default function Taskbar({
  wm,
  open,
  onToggleStart,
}: {
  wm: WindowSystem;
  open: OpenApp;
  onToggleStart: () => void;
}) {
  const playtimeSeconds = useGame((s) => s.playtimeSeconds);
  const corrupt = useGame((s) => s.corruption >= 4);
  // The tray ghost's eyes follow the camera light, in every chapter.
  const blinking = useFx((s) => s.ledBlink);
  const eyesOpen = useGame((s) => trayEyesOpen(s, blinking));
  const away = useGame(isAway);
  // The tray clock is the laptop's own clock (the Date & time panel sets it).
  const osClockOffset = useGame((s) => s.osClockOffset);
  const clock = trayClockLabel(playtimeSeconds, osClockOffset);
  const [clockOpen, setClockOpen] = useState(false);
  const fresh = useGame((s) => s.fresh);
  const appNews = useGame((s) => s.appNews);
  const chapter = useGame((s) => s.chapter);
  const seenApp = useGame((s) => s.seenApp);
  const unread = useUnreadChat();
  const [pinOver, setPinOver] = useState(false);
  const visible = wm.windows.filter((w) => !w.minimized);
  const focused = visible.length
    ? visible.reduce((a, b) => (b.z > a.z ? b : a)).id
    : null;
  // The chat has a button of its own that is always on the taskbar, so it
  // can be reopened at any time; it is not repeated among the window tabs.
  const chat = wm.windows.find((w) => w.app === "Chat");
  const assist = persona(chapter).title;
  const chatName = unread ? `${assist}, ${unreadLabel(unread)}` : assist;
  const toggleChat = () => {
    if (!chat) open("Chat");
    else if (chat.minimized) wm.restore(chat.id);
    else if (chat.id === focused) wm.minimize(chat.id);
    else wm.focus(chat.id);
  };
  return (
    <footer className="taskbar">
      <button className="start" onClick={onToggleStart}>
        ✦ bramble
      </button>
      <button
        className={`pin-drop ${pinOver ? "over" : ""}`}
        title="Drop anything here to pin it to your Notebook. Click to open the Notebook (Ctrl+N)."
        aria-label="Pin here: drop to pin, or open the Notebook"
        onDragOver={(e) => {
          e.preventDefault();
          setPinOver(true);
        }}
        onDragLeave={() => setPinOver(false)}
        onDrop={(e) => {
          setPinOver(false);
          pinDropped(e);
        }}
        onClick={() => open("Notebook")}
      >
        <Icon name="Pin" size={21} /> Pin here
      </button>
      <button
        className={`task-chat ${chat && chat.id === focused ? "focused" : ""} ${chat?.minimized ? "minimized" : ""}`}
        data-window-id={chat?.id ?? "Chat"}
        title={assist}
        aria-label={chatName}
        aria-pressed={!!chat && !chat.minimized}
        onClick={toggleChat}
      >
        <Icon name="Chat" size={21} />
        <span>Chat</span>
        {unread > 0 && (
          <span className="news-badge corner" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>
      <div className="task-tabs">
        {wm.windows
          .filter((w) => w.app !== "Chat")
          .map((w) => {
            const news = appHasNews(fresh, appNews, w.app);
            return (
              <button
                className={`task-tab ${w.id === focused ? "focused" : ""} ${w.minimized ? "minimized" : ""}`}
                key={w.id}
                data-window-id={w.id}
                data-new={news || undefined}
                aria-describedby={news ? NEWS_DESC : undefined}
                title={w.title}
                onClick={() => {
                  if (w.minimized) wm.restore(w.id);
                  else if (w.id === focused) wm.minimize(w.id);
                  else wm.focus(w.id);
                  seenApp(w.app);
                }}
              >
                <Icon name={w.app} size={21} />
                <span>{w.app}</span>
                {news && <NewsDot corner />}
              </button>
            );
          })}
      </div>
      <div className="tray" role="group" aria-label="System tray">
        <span className="tray-icon" title={trayStatus.wifi}>
          <Icon name="Wifi" size={18} />
        </span>
        <button
          className="tray-icon tray-volume"
          title="Sound settings"
          onClick={() => open("Settings")}
        >
          <Icon name="Volume" size={18} />
        </button>
        <span className="tray-icon" title={trayStatus.battery}>
          <Icon name="Battery" size={18} />
        </span>
        <button
          className="tray-icon tray-aftie"
          title={`${assist} · ${away ? "away" : "connected"}`}
          aria-label={`Open chat${unread ? `, ${unreadLabel(unread)}` : ""}`}
          data-watched={eyesOpen || undefined}
          onClick={() => open("Chat")}
        >
          {/* Eyes open only while the camera light is on (systems/watch.ts). */}
          <PixelSprite
            size={18}
            corrupt={corrupt}
            sprite={eyesOpen ? undefined : AFTIE_TRAY_ASLEEP}
          />
          {unread > 0 && (
            <span className="news-badge" aria-hidden="true">
              {unread}
            </span>
          )}
        </button>
        <button
          className="tray-clock"
          aria-label={`Date and time, ${clock}`}
          aria-expanded={clockOpen}
          title="Date & time"
          onClick={() => setClockOpen(!clockOpen)}
        >
          {clock}
        </button>
        {clockOpen && <DateTimePanel onClose={() => setClockOpen(false)} />}
      </div>
    </footer>
  );
}
