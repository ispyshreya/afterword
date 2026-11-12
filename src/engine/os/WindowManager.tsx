import { useGame } from "../state/store";
import { audio } from "../audio/AudioEngine";
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { create } from "zustand";
import { Icon } from "../../art-next/PixelSprite";
import { WindowBoundary } from "./ErrorBoundary";
import { persona } from "../../content/chat";
import {
  clampMove,
  Edge,
  EDGES,
  evictionCandidate,
  MAX_FILE_VIEWERS,
  MAX_WINDOWS,
  MAXIMIZED,
  placeWindow,
  Point,
  Rect,
  resizeRect,
  STAGE_W,
} from "./windowGeometry";
import { setDragging, showBusy } from "./cursors";
import { isEditable } from "./shortcuts";
import { useFx } from "../vfx/fxStore";
import { REDUCED_MS } from "../vfx/effects";

/** One open window. Its geometry lives here, never only in the DOM. */
export type OSWindow = {
  id: string;
  app: string;
  title: string;
  minimized: boolean;
  maximized: boolean;
  /** Focus order: the highest z is the focused window. */
  z: number;
  /** Open order, used to pick the oldest window when a 13th opens. */
  opened: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Stage point the window grows from when it opens or is restored. */
  origin: Point | null;
};

type Exit =
  | { kind: "close" }
  | { kind: "minimize"; to: Point }
  /** Already gone from view (melted off-stage): leave without a frame. */
  | { kind: "melted" };
type Puff = { key: number; x: number; y: number };

/** Stage coordinates (1280×720 logical pixels) of a point on the screen. */
export function toStage(clientX: number, clientY: number): Point {
  const el =
    typeof document === "undefined" ? null : document.querySelector(".stage");
  if (!el) return { x: clientX, y: clientY };
  const r = el.getBoundingClientRect(),
    scale = r.width / STAGE_W || 1;
  return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
}

/** Stage coordinates of an element's centre. */
export function centerOf(el: Element | null): Point | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return toStage(r.left + r.width / 2, r.top + r.height / 2);
}

let lastPress: { p: Point; at: number } | null = null;
/** Remember where the player last pressed, so the next window grows from there. */
export function notePress(clientX: number, clientY: number) {
  lastPress = { p: toStage(clientX, clientY), at: Date.now() };
}
const recentPress = () =>
  lastPress && Date.now() - lastPress.at < 1500 ? lastPress.p : null;
/** Where the player pressed in the last few seconds (pin flights start there). */
export const lastPressPoint = (withinMs = 5000) =>
  lastPress && Date.now() - lastPress.at < withinMs ? lastPress.p : null;

const tabCenter = (id: string) =>
  typeof document === "undefined"
    ? null
    : centerOf(
        document.querySelector(
          `.task-tab[data-window-id="${CSS.escape(id)}"], .task-chat[data-window-id="${CSS.escape(id)}"]`,
        ),
      );

/**
 * The one window in front: the highest of the windows on screen (not
 * minimized). Ties, which the window operations never create, go to the
 * newest window, so there is never more than one.
 */
export function activeWindowId(windows: readonly OSWindow[]): string | null {
  let best: OSWindow | null = null;
  for (const w of windows)
    if (
      !w.minimized &&
      (!best || w.z > best.z || (w.z === best.z && w.opened > best.opened))
    )
      best = w;
  return best?.id ?? null;
}
/**
 * The active window, read live by every frame. A frame that is animating
 * out is rendered by AnimatePresence from its last element, with the props
 * it had then; reading the active id here (and not from a prop) keeps such
 * a frame from still looking, or acting, active.
 */
const useActiveWindow = create<{ id: string | null }>(() => ({ id: null }));

/** The rectangle a window occupies on screen right now. */
export const shownRect = (w: OSWindow): Rect => (w.maximized ? MAXIMIZED : w);

export function useWindows() {
  const [windows, setWindows] = useState<OSWindow[]>([]);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const [animating, setAnimating] = useState<string | null>(null);
  // Operations read and write the latest list synchronously, so several
  // opens in one event (Case File, then Chat) each see the one before.
  const ref = useRef<OSWindow[]>([]);
  const seq = useRef(0);
  const exits = useRef<Record<string, Exit>>({});
  const commit = (next: OSWindow[]) => {
    ref.current = next;
    setWindows(next);
  };
  const topZ = (list: OSWindow[]) => Math.max(0, ...list.map((w) => w.z)) + 1;
  const update = (id: string, change: (w: OSWindow) => Partial<OSWindow>) =>
    commit(ref.current.map((w) => (w.id === id ? { ...w, ...change(w) } : w)));
  function puff(w: OSWindow) {
    if (useGame.getState().settings.reduceMotion) return;
    const r = shownRect(w),
      key = Date.now() + Math.random();
    setPuffs((p) => [...p, { key, x: r.x + r.w - 16, y: r.y + 14 }]);
    setTimeout(() => setPuffs((p) => p.filter((i) => i.key !== key)), 520);
  }
  function minimize(id: string) {
    const w = ref.current.find((i) => i.id === id);
    if (!w || w.minimized) return;
    audio.sfx("minimize");
    const r = shownRect(w),
      tab = tabCenter(id);
    exits.current[id] = tab
      ? {
          kind: "minimize",
          to: { x: tab.x - (r.x + r.w / 2), y: tab.y - (r.y + r.h / 2) },
        }
      : { kind: "close" };
    update(id, () => ({ minimized: true }));
  }
  function restore(id: string) {
    const cur = ref.current;
    update(id, () => ({
      minimized: false,
      z: topZ(cur),
      origin: tabCenter(id),
    }));
  }
  function toggleMaximize(id: string) {
    setAnimating(id);
    setTimeout(() => setAnimating((a) => (a === id ? null : a)), 240);
    const cur = ref.current;
    update(id, (w) => ({ maximized: !w.maximized, z: topZ(cur) }));
  }
  return {
    windows,
    puffs,
    exits: exits.current,
    animating,
    open(app: string, id = app, title = app, origin?: Point | null) {
      const cur = ref.current;
      const existing = cur.find((w) => w.id === id);
      if (existing) {
        commit(
          cur.map((w) =>
            w.id === id
              ? {
                  ...w,
                  title,
                  minimized: false,
                  z: topZ(cur),
                  origin: w.minimized ? tabCenter(id) : w.origin,
                }
              : w,
          ),
        );
        return;
      }
      let list = cur;
      // File viewers: one window per file, at most six at a time.
      const viewers = cur.filter((w) => w.id.startsWith("doc:"));
      if (id.startsWith("doc:") && viewers.length >= MAX_FILE_VIEWERS) {
        const oldest = viewers.reduce((a, b) => (b.opened < a.opened ? b : a));
        exits.current[oldest.id] = { kind: "close" };
        list = cur.filter((w) => w.id !== oldest.id);
      }
      if (list.length >= MAX_WINDOWS) {
        const victim = list.find((w) => w.id === evictionCandidate(list));
        if (victim) {
          exits.current[victim.id] = { kind: "close" };
          list = list.filter((w) => w.id !== victim.id);
          useGame
            .getState()
            .toast(
              `${victim.title} was closed to make room. Bramble keeps up to ${MAX_WINDOWS} windows open.`,
            );
        }
      }
      const rect = placeWindow(
        app,
        list.filter((w) => !w.minimized && !w.maximized),
      );
      delete exits.current[id];
      commit([
        ...list,
        {
          id,
          app,
          title,
          minimized: false,
          maximized: false,
          z: topZ(list),
          opened: ++seq.current,
          ...rect,
          origin: origin ?? recentPress(),
        },
      ]);
      showBusy(380);
    },
    /**
     * Close a window. `melted`: it has already left the screen (the wipe's
     * climax melted it), so it goes without the puff, the sound or an exit
     * animation.
     */
    close(id: string, melted = false) {
      const w = ref.current.find((i) => i.id === id);
      if (!w) return;
      exits.current[id] = melted ? { kind: "melted" } : { kind: "close" };
      if (!w.minimized && !melted) {
        puff(w);
        audio.sfx("close");
      }
      commit(ref.current.filter((i) => i.id !== id));
    },
    focus(id: string) {
      const cur = ref.current,
        w = cur.find((i) => i.id === id);
      if (!w || w.z === Math.max(...cur.map((i) => i.z))) return;
      update(id, () => ({ z: topZ(cur) }));
    },
    minimize,
    restore,
    toggleMaximize,
    /** Kept for callers that flip a state by name. */
    toggle(id: string, key: "minimized" | "maximized") {
      const w = ref.current.find((i) => i.id === id);
      if (!w) return;
      if (key === "maximized") toggleMaximize(id);
      else if (w.minimized) restore(id);
      else minimize(id);
    },
    /** The app of the window in front (not minimized), if any. */
    frontApp(): string | null {
      const shown = ref.current.filter((w) => !w.minimized);
      if (!shown.length) return null;
      return shown.reduce((a, b) => (b.z > a.z ? b : a)).app;
    },
    move(id: string, x: number, y: number) {
      update(id, (w) => {
        const r = clampMove({ x, y, w: w.w, h: w.h });
        return { x: r.x, y: r.y };
      });
    },
    resize(id: string, rect: Rect) {
      update(id, () => ({ ...rect }));
    },
  };
}
export type WindowSystem = ReturnType<typeof useWindows>;
/** Opens an app window (and reports appOpened to the rule bus). */
export type OpenApp = (
  app: string,
  id?: string,
  title?: string,
  origin?: Point | null,
) => void;

export function Windows({
  wm,
  children,
}: {
  wm: WindowSystem;
  children: (w: OSWindow) => ReactNode;
}) {
  const visible = wm.windows.filter((w) => !w.minimized);
  const active = activeWindowId(wm.windows);
  // Published before paint, so every frame (exiting ones too) agrees.
  useLayoutEffect(() => {
    if (useActiveWindow.getState().id !== active)
      useActiveWindow.setState({ id: active });
  }, [active]);
  useEffect(() => () => useActiveWindow.setState({ id: null }), []);
  // Tab with focus nowhere (the focused control was removed) starts in the
  // active window, not back at the desktop icons.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const el = document.activeElement;
      if (el && el !== document.body) return;
      document
        .querySelector<HTMLElement>(".os-window.active")
        ?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  return (
    <>
      <AnimatePresence custom={wm.exits}>
        {visible.map((w) => (
          <WindowFrame key={w.id} w={w} wm={wm}>
            {children}
          </WindowFrame>
        ))}
      </AnimatePresence>
      <div className="window-puffs" aria-hidden="true">
        {wm.puffs.map((p) => (
          <ClosePuff key={p.key} x={p.x} y={p.y} />
        ))}
      </div>
    </>
  );
}

const PUFF_COLORS = [
  "#F7C6D0",
  "#CDB8F0",
  "#BDE8D4",
  "#B9DDF5",
  "#FFE7A3",
  "#FFC9A8",
];
/** Six pastel pixels burst from the close button. */
function ClosePuff({ x, y }: Point) {
  return (
    <span className="close-puff" style={{ left: x, top: y }}>
      {PUFF_COLORS.map((color, i) => {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return (
          <motion.i
            key={color}
            style={{ background: color }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * 20,
              y: Math.sin(angle) * 20 - 4,
              opacity: 0,
              scale: 0.4,
            }}
            transition={{ duration: 0.42, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}

/**
 * Reduce Motion: a window fades in and out where it stands in 80 ms, with
 * no spring, arc or scale.
 */
const fade = { duration: REDUCED_MS / 1000, ease: "linear" } as const;
const stillVariants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, x: 0, y: 0, scale: 1, transition: fade },
  gone: () => ({ opacity: 0, transition: fade }),
};

/** A window closed this soon after a press on it was closed with the mouse. */
const CLOSE_PRESS_MS = 1500;
function WindowFrame({
  w,
  wm,
  children,
}: {
  w: OSWindow;
  wm: WindowSystem;
  children: (w: OSWindow) => ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  // A window animating out (closed or minimized) is never active, and it
  // can neither hold nor take keyboard focus or clicks.
  const present = useIsPresent();
  const active = useActiveWindow((s) => s.id === w.id) && present;
  useLayoutEffect(() => {
    const el = section.current;
    if (present || !el) return;
    el.setAttribute("inert", "");
    el.setAttribute("aria-hidden", "true");
    const now = document.activeElement as HTMLElement | null;
    if (now && el.contains(now)) {
      now.blur();
      document
        .querySelector<HTMLElement>(".os-window.active:not(.exiting)")
        ?.focus({ preventScroll: true });
    }
  }, [present]);
  // Keyboard focus follows the active window: opening, closing or switching
  // windows from the keyboard lands inside the right one, back on the control
  // last used in it. A press on the window is left to the browser, and a text
  // field being typed in elsewhere keeps its focus.
  const pressedAt = useRef(-Infinity),
    lastFocus = useRef<HTMLElement | null>(null);
  // Closed from the keyboard with no window left, focus goes back to whatever
  // had it when this window opened (a desktop icon).
  const [openedFrom] = useState(() =>
    typeof document === "undefined"
      ? null
      : (document.activeElement as HTMLElement | null),
  );
  useEffect(
    () => () => {
      if (performance.now() - pressedAt.current < CLOSE_PRESS_MS) return;
      const now = document.activeElement;
      if (
        (!now || now === document.body) &&
        openedFrom?.isConnected &&
        !document.querySelector(".os-window.active")
      )
        openedFrom.focus({ preventScroll: true });
    },
    [],
  );
  useEffect(() => {
    if (!active || performance.now() - pressedAt.current < 100) return;
    const el = section.current,
      now = document.activeElement;
    // A text field keeps its focus, unless it is in a window on its way out.
    if (
      !el ||
      el.contains(now) ||
      (isEditable(now) && !now?.closest(".os-window.exiting"))
    )
      return;
    (lastFocus.current?.isConnected ? lastFocus.current : el).focus({
      preventScroll: true,
    });
  }, [active]);
  // Set pieces can mark a window for a moment (e.g. a greyed title bar).
  const extra = useFx((s) => s.windowClass[w.id] ?? "");
  // While a drag or resize is in progress the live bounds win over state,
  // so a re-render mid-gesture never snaps the window back.
  const live = useRef<Rect | null>(null);
  const r = live.current ?? shownRect(w);
  const origin = w.origin;
  const reduceMotion = useGame((s) => s.settings.reduceMotion);
  const variants = reduceMotion
    ? stillVariants
    : {
        hidden: origin
          ? {
              opacity: 0,
              scale: 0.85,
              x: origin.x - (r.x + r.w / 2),
              y: origin.y - (r.y + r.h / 2),
            }
          : { opacity: 0, scale: 0.85, x: 0, y: 0 },
        shown: {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          transition: {
            type: "spring",
            stiffness: 420,
            damping: 26,
            opacity: { duration: 0.12 },
          },
        },
        gone: (exits: Record<string, Exit>) => {
          const e = exits[w.id];
          if (e?.kind === "melted")
            return { opacity: 0, transition: { duration: 0 } };
          return e?.kind === "minimize"
            ? {
                x: e.to.x,
                y: e.to.y,
                scale: 0.12,
                opacity: 0,
                transition: {
                  duration: 0.26,
                  x: { duration: 0.26, ease: [0.55, 0, 0.9, 0.6] },
                  y: { duration: 0.26, ease: [0.2, -0.45, 0.6, 1] },
                },
              }
            : {
                scale: 0.9,
                opacity: 0,
                transition: { duration: 0.14, ease: "easeIn" },
              };
        },
      };
  function settle() {
    const el = section.current;
    if (!el || useGame.getState().settings.reduceMotion) return;
    el.classList.remove("settle");
    void el.offsetWidth;
    el.classList.add("settle");
  }
  /** Follow the pointer, writing bounds to the DOM; commit them on release. */
  function gesture(
    e: React.PointerEvent,
    next: (dx: number, dy: number) => Rect,
    done: (rect: Rect) => void,
  ) {
    const el = section.current;
    if (!el) return;
    // No text selection while dragging; a press on the frame takes focus
    // out of any text field, as clicking chrome does.
    e.preventDefault();
    e.stopPropagation();
    (document.activeElement as HTMLElement | null)?.blur?.();
    wm.focus(w.id);
    const start = toStage(e.clientX, e.clientY);
    let moved = false;
    const move = (ev: PointerEvent) => {
      const p = toStage(ev.clientX, ev.clientY);
      const rect = next(p.x - start.x, p.y - start.y);
      // The drag cursor starts with the first real movement, so a plain
      // click (or double-click) on the title bar stays a click.
      if (!moved && Math.abs(p.x - start.x) + Math.abs(p.y - start.y) > 1) {
        moved = true;
        setDragging(true);
      }
      live.current = rect;
      el.style.left = rect.x + "px";
      el.style.top = rect.y + "px";
      el.style.width = rect.w + "px";
      el.style.height = rect.h + "px";
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDragging(false);
      const rect = live.current;
      live.current = null;
      if (moved && rect) done(rect);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  function startDrag(e: React.PointerEvent) {
    if (e.button !== 0 || w.maximized) return;
    if ((e.target as HTMLElement).closest("button")) return;
    const base = { x: w.x, y: w.y, w: w.w, h: w.h };
    gesture(
      e,
      (dx, dy) => clampMove({ ...base, x: base.x + dx, y: base.y + dy }),
      (rect) => {
        wm.move(w.id, rect.x, rect.y);
        settle();
      },
    );
  }
  function startResize(e: React.PointerEvent, edge: Edge) {
    if (e.button !== 0 || w.maximized) return;
    const base = { x: w.x, y: w.y, w: w.w, h: w.h };
    gesture(
      e,
      (dx, dy) => resizeRect(base, edge, dx, dy),
      (rect) => wm.resize(w.id, rect),
    );
  }
  return (
    <motion.section
      ref={section}
      data-window-id={w.id}
      data-app={w.app}
      className={`os-window ${active ? "active" : ""} ${present ? "" : "exiting"} ${w.maximized ? "maximized" : ""} ${wm.animating === w.id ? "bounds-anim" : ""} ${extra}`}
      tabIndex={-1}
      onPointerDownCapture={() => {
        pressedAt.current = performance.now();
      }}
      onFocus={(e) => {
        if (e.target !== e.currentTarget)
          lastFocus.current = e.target as HTMLElement;
      }}
      style={{
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        zIndex: 20 + w.z,
      }}
      custom={wm.exits}
      variants={variants}
      initial="hidden"
      animate="shown"
      exit="gone"
      onPointerDown={() => wm.focus(w.id)}
      onAnimationEnd={(e) => {
        if (e.animationName === "window-settle")
          (e.currentTarget as HTMLElement).classList.remove("settle");
      }}
    >
      <WindowTitle w={w} wm={wm} onDrag={startDrag} />
      <div className="window-body">
        <WindowBoundary app={w.app} onClose={() => wm.close(w.id)}>
          {children(w)}
        </WindowBoundary>
      </div>
      <div className="window-status">
        <span>Bramble OS 3.1</span>
        <span>WREN-MBP · local device</span>
      </div>
      {!w.maximized &&
        EDGES.map((edge) => (
          <div
            key={edge}
            className={`resize-handle resize-${edge}`}
            data-edge={edge}
            onPointerDown={(e) => startResize(e, edge)}
          />
        ))}
    </motion.section>
  );
}
function WindowTitle({
  w,
  wm,
  onDrag,
}: {
  w: OSWindow;
  wm: WindowSystem;
  onDrag: (e: React.PointerEvent) => void;
}) {
  const chapter = useGame((s) => s.chapter),
    // Set piece 5 retypes the chat title one letter at a time.
    override = useFx((s) => (w.app === "Chat" ? s.chatTitle : null));
  return (
    <header
      className="titlebar"
      onPointerDown={onDrag}
      onDoubleClick={(e) => {
        if (!(e.target as HTMLElement).closest("button"))
          wm.toggleMaximize(w.id);
      }}
    >
      <Icon name={w.app} size={20} />
      <span data-title>
        {override ?? (w.app === "Chat" ? persona(chapter).title : w.title)}
      </span>
      <div className="window-controls">
        <button title="Minimize" onClick={() => wm.minimize(w.id)}>
          −
        </button>
        <button
          title="Maximize or restore"
          onClick={() => wm.toggleMaximize(w.id)}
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
