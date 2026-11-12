/**
 * Window geometry for the Bramble OS window manager. Pure functions only, so
 * placement, resizing, clamping and eviction are unit-tested without a DOM.
 * All numbers are in logical stage pixels (the stage is always 1280×720 and
 * scaled to fit the real window).
 */
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const TASKBAR_H = 38;
export const TITLE_H = 28;
export const MIN_W = 360;
export const MIN_H = 240;
/** Spec: at most 12 open windows. */
export const MAX_WINDOWS = 12;
/** Spec: one window per file, at most six file viewers. */
export const MAX_FILE_VIEWERS = 6;
/**
 * Height of the camera notch at the top of the screen (styles: .webcam-notch).
 * No window's title bar goes above it, so the notch never sits over a
 * window's controls.
 */
export const NOTCH_H = 10;
/** Part of the title bar that must stay on the stage while dragging. */
export const KEEP_VISIBLE = 40;

export type Rect = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };
export type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const EDGES: Edge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

/** Bounds of a maximized window. */
export const MAXIMIZED: Rect = { x: 12, y: 12, w: STAGE_W - 24, h: 652 };

/** Where new windows are placed: right of the desktop icon columns. */
export const WORK_AREA = {
  x: 200,
  y: 44,
  right: STAGE_W - 12,
  bottom: STAGE_H - TASKBAR_H - 8,
};
const CASCADE_STEP = 26;

/** Default size for an app's first window. */
export function defaultSize(app: string): { w: number; h: number } {
  if (app === "Chat") return { w: 320, h: 420 };
  if (app === "Case File") return { w: 540, h: 474 };
  if (app === "Settings") return { w: 560, h: 520 };
  if (["Lockbox", "TIDEPOOL", "Decryptor"].includes(app))
    return { w: 520, h: 440 };
  return { w: 740, h: 548 };
}

/** Preferred spot for an app, before cascading (the chat docks bottom-right). */
export function preferredRect(app: string): Rect | null {
  const size = defaultSize(app);
  if (app === "Chat") return { x: 580, y: 245, ...size };
  if (app === "Case File") return { x: WORK_AREA.x, y: 58, ...size };
  return null;
}

const near = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 8;

/**
 * Smart cascade: the first position along diagonal runs that is not on top
 * of another window's corner and fits in the work area. A preferred spot is
 * used when it is free.
 */
export function placeWindow(app: string, others: readonly Rect[]): Rect {
  const size = defaultSize(app);
  const taken = (p: Point) => others.some((o) => near(o, p));
  const preferred = preferredRect(app);
  if (preferred && !taken(preferred)) return preferred;
  const height = Math.min(size.h, WORK_AREA.bottom - WORK_AREA.y);
  const perRun = Math.max(
    1,
    Math.floor((WORK_AREA.bottom - height - WORK_AREA.y) / CASCADE_STEP) + 1,
  );
  for (let i = 0; i < 200; i++) {
    const step = i % perRun,
      run = Math.floor(i / perRun);
    const p = {
      x: WORK_AREA.x + step * CASCADE_STEP + run * 64,
      y: WORK_AREA.y + step * CASCADE_STEP,
    };
    if (p.x + size.w > WORK_AREA.right) break;
    if (!taken(p)) return { ...p, w: size.w, h: height };
  }
  // Every cascade spot is used: find any free top-left corner.
  for (let y = 12; y < 300; y += 9)
    for (let x = 12; x < STAGE_W - size.w; x += 9)
      if (!taken({ x, y })) return { x, y, w: size.w, h: height };
  return { x: WORK_AREA.x, y: WORK_AREA.y, w: size.w, h: height };
}

/** Keep a dragged window on the stage with its title bar reachable. */
export function clampMove(r: Rect): Rect {
  return {
    ...r,
    x: Math.round(
      Math.max(-r.w + KEEP_VISIBLE, Math.min(STAGE_W - KEEP_VISIBLE, r.x)),
    ),
    y: Math.round(
      Math.max(NOTCH_H, Math.min(STAGE_H - TASKBAR_H - TITLE_H, r.y)),
    ),
  };
}

/** New bounds after dragging an edge or corner by (dx, dy). */
export function resizeRect(start: Rect, edge: Edge, dx: number, dy: number) {
  let { x, y, w, h } = start;
  if (edge.includes("e")) w = Math.min(STAGE_W - x, start.w + dx);
  if (edge.includes("s")) h = Math.min(STAGE_H - TASKBAR_H - y, start.h + dy);
  if (edge.includes("w")) {
    const right = start.x + start.w;
    x = Math.max(0, Math.min(right - MIN_W, start.x + dx));
    w = right - x;
  }
  if (edge.includes("n")) {
    const bottom = start.y + start.h;
    y = Math.max(NOTCH_H, Math.min(bottom - MIN_H, start.y + dy));
    h = bottom - y;
  }
  // Shrinking a window already at a drag boundary must not hide its title bar.
  return clampMove({
    x: Math.round(x),
    y: Math.round(y),
    w: Math.round(Math.max(MIN_W, w)),
    h: Math.round(Math.max(MIN_H, h)),
  });
}

/**
 * The window to close when a 13th opens: the oldest-opened window that is not
 * the focused one.
 */
export function evictionCandidate(
  windows: readonly { id: string; z: number; opened: number; minimized?: boolean }[],
): string | null {
  if (!windows.length) return null;
  // Minimizing leaves z intact; focus belongs to the highest visible window.
  const visible = windows.filter((w) => !w.minimized);
  const focused = visible.reduce<(typeof windows)[number] | undefined>(
    (a, b) => (!a || b.z > a.z ? b : a),
    undefined,
  );
  const rest = windows.filter((w) => w.id !== focused?.id);
  if (!rest.length) return null;
  return rest.reduce((a, b) => (b.opened < a.opened ? b : a)).id;
}

/** True when two rectangles overlap. */
export function intersects(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
