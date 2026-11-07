import { Icon, PixelSprite } from "../sprites/PixelSprite";
import { useGame } from "../state/store";
import { trayClockLabel } from "../systems/clock";
import { pinDropped } from "./ContextMenu";
import type { OpenApp, WindowSystem } from "./WindowManager";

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
  const visible = wm.windows.filter((w) => !w.minimized);
  const focused = visible.length
    ? visible.reduce((a, b) => (b.z > a.z ? b : a)).id
    : null;
  return (
    <footer className="taskbar">
      <button className="start" onClick={onToggleStart}>
        ✦ bramble
      </button>
      <button
        title="Ctrl+N"
        onDragOver={(e) => e.preventDefault()}
        onDrop={pinDropped}
        onClick={() => open("Notebook")}
      >
        <Icon name="Notebook" size={23} /> Notebook
      </button>
      <div className="task-tabs">
        {wm.windows.map((w) => (
          <button
            className={`task-tab ${w.id === focused ? "focused" : ""} ${w.minimized ? "minimized" : ""}`}
            key={w.id}
            data-window-id={w.id}
            title={w.title}
            onClick={() => {
              if (w.minimized) wm.restore(w.id);
              else if (w.id === focused) wm.minimize(w.id);
              else wm.focus(w.id);
            }}
          >
            <Icon name={w.app} size={21} />
            <span>{w.app}</span>
          </button>
        ))}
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
          title="Afterword Executor · connected"
          onClick={() => open("Case File")}
        >
          <PixelSprite size={18} corrupt={corrupt} />
        </button>
        <span className="tray-clock">{trayClockLabel(playtimeSeconds)}</span>
      </div>
    </footer>
  );
}
