/**
 * Cursor states for the stage. Custom cursor images can't animate on their
 * own, so animated cursors (the spinning shell, the corruption drip) step
 * through frames by changing a data attribute the stylesheet reads.
 */
const stage = () =>
  typeof document === "undefined"
    ? null
    : document.querySelector<HTMLElement>(".stage");

let busyTimer: ReturnType<typeof setInterval> | null = null;
let busyUntil = 0;

/** Show the busy (spinning shell) cursor for `ms`. */
export function showBusy(ms = 450) {
  const el = stage();
  if (!el) return;
  busyUntil = Math.max(busyUntil, Date.now() + ms);
  if (busyTimer) return;
  let frame = 0;
  el.dataset.busy = "0";
  busyTimer = setInterval(() => {
    const s = stage();
    if (!s || Date.now() > busyUntil) {
      if (s) delete s.dataset.busy;
      if (busyTimer) clearInterval(busyTimer);
      busyTimer = null;
      return;
    }
    frame = (frame + 1) % 4;
    s.dataset.busy = String(frame);
  }, 110);
}

/** The closed-hand drag cursor while something is being dragged. */
export function setDragging(on: boolean) {
  const el = stage();
  if (!el) return;
  // A shield over the whole stage shows the closed hand wherever the
  // pointer goes, without restyling every element on the desktop.
  let shield = el.querySelector<HTMLElement>(":scope > .drag-shield");
  if (on) {
    el.dataset.dragging = "true";
    if (!shield) {
      shield = document.createElement("div");
      shield.className = "drag-shield";
      shield.setAttribute("aria-hidden", "true");
      el.appendChild(shield);
    }
  } else {
    delete el.dataset.dragging;
    shield?.remove();
  }
}

/** Cycle the dripping arrow's frames while `on`. Returns a stop function. */
export function startDrip(): () => void {
  let frame = 0;
  const timer = setInterval(() => {
    const el = stage();
    if (!el) return;
    frame = (frame + 1) % 4;
    el.dataset.drip = String(frame);
  }, 260);
  return () => {
    clearInterval(timer);
    const el = stage();
    if (el) delete el.dataset.drip;
  };
}
