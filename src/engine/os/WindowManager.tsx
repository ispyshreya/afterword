import { useGame } from "../state/store";
import { ReactNode, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "../sprites/PixelSprite";
import { WindowBoundary } from "./ErrorBoundary";
import { persona } from "../../content/chat";
export type OSWindow = {
  id: string;
  app: string;
  title: string;
  minimized: boolean;
  maximized: boolean;
  z: number;
};
export function useWindows() {
  const [windows, setWindows] = useState<OSWindow[]>([]);
  return {
    windows,
    open: (app: string, id = app, title = app) =>
      setWindows((w) => {
        const z = Math.max(0, ...w.map((i) => i.z)) + 1;
        return w.some((i) => i.id === id)
          ? w.map((i) => (i.id === id ? { ...i, minimized: false, z } : i))
          : [
              ...w.slice(w.length >= 12 ? 1 : 0),
              { id, app, title, minimized: false, maximized: false, z },
            ];
      }),
    close: (id: string) => setWindows((w) => w.filter((i) => i.id !== id)),
    focus: (id: string) =>
      setWindows((w) =>
        w.map((i) =>
          i.id === id ? { ...i, z: Math.max(0, ...w.map((j) => j.z)) + 1 } : i,
        ),
      ),
    toggle: (id: string, key: "minimized" | "maximized") =>
      setWindows((w) =>
        w.map((i) => (i.id === id ? { ...i, [key]: !i[key] } : i)),
      ),
  };
}
export type WindowSystem = ReturnType<typeof useWindows>;
/** Opens an app window (and reports appOpened to the rule bus). */
export type OpenApp = (app: string, id?: string, title?: string) => void;
export function Windows({
  wm,
  children,
}: {
  wm: WindowSystem;
  children: (w: OSWindow) => ReactNode;
}) {
  const active = Math.max(
    0,
    ...wm.windows.filter((w) => !w.minimized).map((w) => w.z),
  );
  return (
    <AnimatePresence>
      {wm.windows
        .filter((w) => !w.minimized)
        .map((w, index) => (
          <motion.section
            key={w.id}
            className={`os-window ${w.z === active ? "active" : ""} ${w.maximized ? "maximized" : ""}`}
            style={{
              left: w.maximized
                ? 12
                : w.app === "Chat"
                  ? 580
                  : 140 + (index % 3) * 15,
              top: w.maximized
                ? 12
                : w.app === "Chat"
                  ? 245
                  : 58 + (index % 3) * 15,
              width: w.maximized ? 1256 : w.app === "Chat" ? 320 : 760,
              height: w.maximized ? 652 : w.app === "Chat" ? 420 : 552,
              zIndex: 20 + w.z,
            }}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            onPointerDown={() => wm.focus(w.id)}
          >
            <WindowTitle w={w} wm={wm} />
            <div className="window-body">
              <WindowBoundary app={w.app} onClose={() => wm.close(w.id)}>
                {children(w)}
              </WindowBoundary>
            </div>
            <div className="window-status">
              <span>Bramble OS 3.1</span>
              <span>WREN-MBP · local device</span>
            </div>
          </motion.section>
        ))}
    </AnimatePresence>
  );
}
function WindowTitle({ w, wm }: { w: OSWindow; wm: WindowSystem }) {
  const chapter = useGame((s) => s.chapter);
  function start(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button") || w.maximized) return;
    const section = e.currentTarget.parentElement!;
    const stage = section.closest(".stage")!;
    const scale = stage.getBoundingClientRect().width / 1280;
    const x = e.clientX,
      y = e.clientY,
      rect = section.getBoundingClientRect(),
      stageRect = stage.getBoundingClientRect();
    const left = (rect.left - stageRect.left) / scale,
      top = (rect.top - stageRect.top) / scale;
    const move = (ev: PointerEvent) => {
      section.style.left =
        Math.max(
          -section.offsetWidth + 40,
          Math.min(1240, left + (ev.clientX - x) / scale),
        ) + "px";
      section.style.top =
        Math.max(0, Math.min(650, top + (ev.clientY - y) / scale)) + "px";
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }
  return (
    <header
      className="titlebar"
      onPointerDown={start}
      onDoubleClick={() => wm.toggle(w.id, "maximized")}
    >
      <Icon name={w.app} size={20} />
      <span>{w.app === "Chat" ? persona(chapter).title : w.title}</span>
      <div className="window-controls">
        <button title="Minimize" onClick={() => wm.toggle(w.id, "minimized")}>
          −
        </button>
        <button
          title="Maximize or restore"
          onClick={() => wm.toggle(w.id, "maximized")}
        >
          □
        </button>
        <button title="Close" onClick={() => wm.close(w.id)}>
          ×
        </button>
      </div>
    </header>
  );
}
