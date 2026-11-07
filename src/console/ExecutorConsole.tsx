import { useState } from "react";
import { PixelSprite } from "../engine/sprites/PixelSprite";
import { currentObjectives, useGame } from "../engine/state/store";
import { toolUnlocks } from "../content/chapters";
import { lockedByLockdown } from "../engine/systems/tools";
export default function ExecutorConsole({
  open,
}: {
  open: (app: string) => void;
}) {
  const g = useGame(),
    [collapsed, setCollapsed] = useState(false),
    [clicks, setClicks] = useState(0);
  return (
    <aside className={`executor ${collapsed ? "collapsed" : ""}`}>
      <div className="console-heading">
        <button
          className="mascot-button"
          title="Aftie"
          onClick={() => {
            setClicks(clicks + 1);
            if (clicks + 1 >= 5 && g.gate("thisDevice")) open("This Device");
          }}
        >
          <PixelSprite corrupt={g.corruption >= 4} />
        </button>
        <h2>afterword</h2>
        <button
          className="bare"
          title="Collapse console"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? "‹" : "›"}
        </button>
      </div>
      {!collapsed && (
        <>
          <div className="console-label">
            EXECUTOR CONSOLE{" "}
            <button
              title="Console settings"
              className="bare"
              onClick={() => open("Console Settings")}
            >
              ⚙
            </button>
          </div>
          <span className="connected">
            ●{" "}
            {g.gate("permissionsUpdated")
              ? "PERMISSIONS UPDATED"
              : "DEVICE CONNECTED"}
          </span>
          <div className="case-mini">
            <span className="eyebrow">YOUR ASSIGNMENT</span>
            <h3>Wren Castellano</h3>
            <span>Case EXEC-0419 · Portland, OR</span>
            <div className="progress-track">
              <i
                style={{
                  width: `${Math.round((g.photosTagged.length / 140) * 100)}%`,
                }}
              />
            </div>
            <small>{g.photosTagged.length} photographs kept for family</small>
          </div>
          <div className="tools-grid">
            {Object.entries(toolUnlocks).map(([tool, chapter]) => (
              <button
                aria-label={tool}
                title={
                  g.toolAvailable(tool)
                    ? tool
                    : chapter > g.chapter
                      ? "Unlocks as your case progresses."
                      : "Permissions unavailable"
                }
                key={tool}
                className={lockedByLockdown(tool, g) ? "padlocked" : undefined}
                disabled={!g.toolAvailable(tool)}
                onClick={() => {
                  g.useTool(tool, tool === "Show Hidden" ? "on" : undefined);
                  if (tool === "Recovery") open("Recycle Bin");
                  else if (tool === "Show Hidden") open("My Files");
                  else
                    open(
                      tool === "Process & Log Viewer"
                        ? "Processes"
                        : tool === "Vault Hint Reader"
                          ? "Lockbox"
                          : tool === "Metadata Inspector"
                            ? "Properties"
                            : tool,
                    );
                }}
              >
                <span className="tool-dot">
                  {g.toolAvailable(tool) ? "◇" : "▣"}
                </span>
                {tool}
              </button>
            ))}
          </div>
          <div className="objectives">
            <small className="eyebrow">MARCUS’S QUEUE</small>
            {currentObjectives(g).map((task) => (
              <p
                key={task.id}
                data-task={task.id}
                className={task.done ? "task-done" : undefined}
              >
                <span className="check-square">{task.done ? "✓" : ""}</span>
                {task.text}{" "}
                <span className="task-count">{task.progress.label}</span>
              </p>
            ))}
          </div>
          {g.wipeSeconds !== null && (
            <button className="handover" onClick={() => g.finish("handover")}>
              Submit recovered materials to Trust & Safety
            </button>
          )}
          <footer className="console-footer">
            EXEC-0419 · WREN-MBP · CONNECTED
            <br />
            <button className="bare" onClick={() => open("Case File")}>
              Assignment details
            </button>
          </footer>
        </>
      )}
    </aside>
  );
}
