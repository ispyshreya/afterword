import { Icon } from "../sprites/PixelSprite";
import { useGame } from "../state/store";
import { trayClockLabel } from "../systems/clock";
import { pinDropped } from "./ContextMenu";
import type { OpenApp } from "./WindowManager";
import type { WindowSystem } from "./WindowManager";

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
            className="task-tab"
            key={w.id}
            onClick={() => {
              if (w.minimized) wm.toggle(w.id, "minimized");
              else wm.focus(w.id);
            }}
          >
            <Icon name={w.app} size={21} />
            {w.app}
          </button>
        ))}
      </div>
      <button
        className="tray-volume"
        title="Sound settings"
        onClick={() => open("Settings")}
      >
        ◌
      </button>
      <span className="tray">{trayClockLabel(playtimeSeconds)}</span>
    </footer>
  );
}
