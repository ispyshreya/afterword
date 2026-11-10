import { useEffect, useRef, useState } from "react";
import { AFTIE_LOOK, Icon, PixelSprite } from "../art-next/PixelSprite";
import { aftieMood, useFx } from "../engine/vfx/fxStore";
import { audio } from "../engine/audio/AudioEngine";
import { currentObjectives, useGame } from "../engine/state/store";
import { toolUnlocks } from "../content/chapters";
import { lockedByLockdown } from "../engine/systems/tools";
import { NewsDot, newsProps } from "../engine/os/NewsDot";
import { unreadLabel, useUnreadChat } from "../engine/os/Notifications";
import { newsKey, placeHasNews } from "../content/news";
import { persona } from "../content/chat";
export default function ExecutorConsole({
  open,
}: {
  open: (app: string) => void;
}) {
  const g = useGame(),
    [collapsed, setCollapsed] = useState(false),
    [clicks, setClicks] = useState(0);
  const unread = useUnreadChat();
  const toolIsNew = (tool: string) =>
    g.toolAvailable(tool) && g.fresh.includes(newsKey("Console", tool));
  const anyNew =
    unread > 0 ||
    Object.keys(toolUnlocks).some(toolIsNew) ||
    placeHasNews(g.fresh, "Console");
  const mood = useFx((s) => s.aftie),
    flipping = useFx((s) => s.flipping);
  // A tool that becomes available flips its tile over and Aftie waves.
  // Many tools changing at once is a load or a chapter jump, not an unlock.
  const available = Object.keys(toolUnlocks).filter((t) => g.toolAvailable(t));
  const before = useRef<string[] | null>(null);
  useEffect(() => {
    const prev = before.current;
    before.current = available;
    if (!prev) return;
    const fresh = available.filter((t) => !prev.includes(t));
    if (!fresh.length || fresh.length > 3) return;
    useFx.setState((s) => ({ flipping: [...s.flipping, ...fresh] }));
    audio.sfx("flip");
    aftieMood("wave", 1400);
    const t = setTimeout(
      () =>
        useFx.setState((s) => ({
          flipping: s.flipping.filter((f) => !fresh.includes(f)),
        })),
      1100,
    );
    return () => clearTimeout(t);
  }, [available.join("|")]);
  return (
    <aside className={`executor ${collapsed ? "collapsed" : ""}`}>
      <div className="console-heading">
        <button
          className={`mascot-button ${mood ?? ""}`}
          title="Aftie"
          onClick={() => {
            setClicks(clicks + 1);
            if (clicks + 1 >= 5 && g.gate("thisDevice")) open("This Device");
          }}
        >
          <PixelSprite
            sprite={mood === "look" ? AFTIE_LOOK : undefined}
            corrupt={g.corruption >= 4}
          />
        </button>
        <h2>afterword</h2>
        <button
          className="bare console-collapse"
          title={collapsed ? "Expand console" : "Collapse console"}
          {...newsProps(collapsed && anyNew)}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? "‹" : "›"}
          {collapsed && anyNew && <NewsDot corner />}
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
                className={
                  lockedByLockdown(tool, g)
                    ? "padlocked"
                    : flipping.includes(tool)
                      ? "flipping"
                      : undefined
                }
                disabled={!g.toolAvailable(tool)}
                {...newsProps(toolIsNew(tool))}
                onClick={() => {
                  g.seen(newsKey("Console", tool));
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
                  <Icon
                    name={
                      g.toolAvailable(tool)
                        ? tool === "Vault Hint Reader"
                          ? "Decryptor"
                          : tool
                        : "Lockbox"
                    }
                    size={16}
                  />
                </span>
                {tool}
                {toolIsNew(tool) && <NewsDot corner />}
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
            {" · "}
            <button
              className="bare console-chat"
              aria-label={`Chat with ${persona(g.chapter).name.split(" ")[0]}${unread ? `, ${unreadLabel(unread)}` : ""}`}
              onClick={() => open("Chat")}
            >
              Chat with {persona(g.chapter).name.split(" ")[0]}
              {unread > 0 && (
                <span className="news-badge" aria-hidden="true">
                  {unread}
                </span>
              )}
            </button>
          </footer>
        </>
      )}
    </aside>
  );
}
