/**
 * Cursor states for the stage. Custom cursor images can't animate on their
 * own, so animated cursors (the spinning shell, the corruption drip) step
 * through frames by changing a data attribute the stylesheet reads: on the
 * stage for the short busy spinner, on the hovered element for the drip.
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
  // Reduce Motion: the shell holds its first frame instead of spinning.
  const still = el.dataset.reduceMotion === "true";
  busyTimer = setInterval(() => {
    const s = stage();
    if (!s || Date.now() > busyUntil) {
      if (s) delete s.dataset.busy;
      if (busyTimer) clearInterval(busyTimer);
      busyTimer = null;
      return;
    }
    if (!still) frame = (frame + 1) % 4;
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

type Styled = HTMLElement | SVGElement;
const styled = (t: EventTarget | null | undefined): Styled | null =>
  t instanceof HTMLElement || t instanceof SVGElement ? t : null;

/**
 * Cycle the dripping arrow's frames (corruption 4+) while running. Returns
 * a stop function.
 *
 * The frame is set on the element under the pointer, never on the stage:
 * the cursor is inherited, so a frame change on the stage restyled every
 * open window four times a second (a 100 ms+ frame each time with many
 * windows open). Only elements that would show the plain arrow drip, so
 * links, text fields and resize edges keep their own cursors.
 */
export function startDrip(): () => void {
  if (typeof document === "undefined") return () => {};
  let frame = 0;
  let target: Styled | null = null;
  const release = () => {
    if (target) delete target.dataset.drip;
    target = null;
  };
  // The stage's own cursor is the custom arrow that everything inherits.
  const showsArrow = (el: Styled, s: HTMLElement) => {
    const cursor = getComputedStyle(el).cursor;
    return (
      cursor === getComputedStyle(s).cursor ||
      cursor === "auto" ||
      cursor === "default"
    );
  };
  const hover = (el: Styled | null) => {
    if (el === target) return;
    release();
    const s = stage();
    if (!el || !s || el === s || !s.contains(el)) return;
    if (s.dataset.busy !== undefined || s.dataset.dragging !== undefined) return;
    if (!showsArrow(el, s)) return;
    target = el;
    paint();
  };
  // Busy and drag cursors live on the stage; a frame on the hovered element
  // would hide them, so the drip pauses while either is showing.
  const paint = () => {
    if (!target) return;
    const s = stage();
    if (!target.isConnected || !s) return release();
    if (s.dataset.busy !== undefined || s.dataset.dragging !== undefined)
      delete target.dataset.drip;
    else target.dataset.drip = String(frame);
  };
  const over = (e: Event) => hover(styled(e.target));
  document.addEventListener("pointerover", over, true);
  const hovered = document.querySelectorAll(":hover");
  hover(styled(hovered[hovered.length - 1]));
  const timer = setInterval(() => {
    frame = (frame + 1) % 4;
    paint();
  }, 260);
  return () => {
    clearInterval(timer);
    document.removeEventListener("pointerover", over, true);
    release();
  };
}
