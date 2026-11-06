import { useState } from "react";
import { PixelSprite } from "../engine/sprites/PixelSprite";
import { useGame } from "../engine/state/store";
import { toolUnlocks, surfaceTasks } from "../content/chapters";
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
            if (clicks + 1 >= 5 && g.chapter === 7) {
              g.flag("thisDeviceFound");
              open("This Device");
            }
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
            ● {g.chapter >= 6 ? "PERMISSIONS UPDATED" : "DEVICE CONNECTED"}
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
                disabled={!g.toolAvailable(tool)}
                onClick={() => {
                  g.flag("consoleOpened");
                  if (tool === "Recovery") {
                    g.flag("recovered");
                    g.toast(
                      "Season 2 restored. Audio indexing completes in Chapter 2.",
                    );
                  } else if (tool === "Show Hidden") {
                    g.flag("showHidden");
                    open("My Files");
                  } else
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
            {surfaceTasks[g.chapter].map((task, i) => (
              <p key={task}>
                <span className="check-square">
                  {g.chapter === 0 &&
                  [
                    g.flags.includes("consoleOpened"),
                    g.flags.includes("desktopCataloged"),
                    g.closedAccounts.includes("Streamly"),
                    g.photosTagged.length >= 5,
                  ][i]
                    ? "✓"
                    : ""}
                </span>
                {task}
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
