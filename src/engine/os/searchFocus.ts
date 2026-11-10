import { activeSearchSelector } from "./shortcuts";

/**
 * Ctrl+F: focus the search box of the window in front.
 *
 * An app's code loads on its first open (until the idle-time preload has
 * run), so for a moment its window is on screen with only a loading note
 * inside. Ctrl+F pressed then has no search box to focus yet. Instead of
 * doing nothing, it waits for the box to appear in that same window and
 * focuses it then, keeping anything typed in between.
 */

/** How long Ctrl+F waits for the window in front to finish opening. */
export const SEARCH_WAIT_MS = 5000;

const MODIFIERS = ["Shift", "Control", "Alt", "Meta", "CapsLock"];

/**
 * A key pressed while Ctrl+F waits: the typed-ahead text it leaves, or null
 * when the key means the player has moved on (the wait is dropped and the
 * key does what it normally does).
 */
export function typeAhead(
  text: string,
  e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
): string | null {
  if (MODIFIERS.includes(e.key)) return text;
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === "Backspace") return text.slice(0, -1);
  if (e.key.length === 1) return text + e.key;
  return null;
}

let cancelPending: (() => void) | null = null;

/** Put `value` into a React-controlled input as if typed. */
function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export function focusActiveSearch() {
  cancelPending?.();
  const box = document.querySelector<HTMLInputElement>(activeSearchSelector);
  if (box) {
    box.focus();
    box.select();
    return;
  }
  const win = document.querySelector<HTMLElement>(".os-window.active");
  if (!win) return;
  let typed = "";
  const done = () => {
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("pointerdown", done, true);
    if (cancelPending === done) cancelPending = null;
  };
  const key = (e: KeyboardEvent) => {
    const next = typeAhead(typed, e);
    if (next === null) return done();
    if (MODIFIERS.includes(e.key)) return;
    // Held for the search box: no other shortcut sees it.
    e.preventDefault();
    e.stopImmediatePropagation();
    typed = next;
  };
  const check = () => {
    // Another window came to the front, or this one closed: drop it.
    if (!win.isConnected || !win.classList.contains("active")) return done();
    const found = win.querySelector<HTMLInputElement>("[data-app-search]");
    if (!found) return;
    done();
    found.focus();
    if (typed) typeInto(found, typed);
    else found.select();
  };
  const observer = new MutationObserver(check);
  observer.observe(win, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  const timer = setTimeout(done, SEARCH_WAIT_MS);
  window.addEventListener("keydown", key, true);
  window.addEventListener("pointerdown", done, true);
  cancelPending = done;
}
