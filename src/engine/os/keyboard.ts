import { useEffect, useRef, useState } from "react";

/**
 * Keyboard access for pinnable things (AW-051). Every surface a player can
 * pin from is reachable by Tab; long message lists use one tab stop and the
 * arrow keys (a roving tab index). The context-menu key or Shift+F10 opens
 * the same menu a right-click does, and the menu itself is driven by the
 * arrow keys, Enter and Esc. The decisions are pure so they can be tested.
 */

/** Where focus moves in a list of `count` items from `index`, or null. */
export function rovingTarget(
  key: string,
  index: number,
  count: number,
): number | null {
  if (count <= 0) return null;
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return Math.min(count - 1, index + 1);
    case "ArrowUp":
    case "ArrowLeft":
      return Math.max(0, index - 1);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    case "PageDown":
      return Math.min(count - 1, index + 10);
    case "PageUp":
      return Math.max(0, index - 10);
    default:
      return null;
  }
}

/** The key that opens a context menu from the keyboard. */
export function isContextKey(e: { key: string; shiftKey: boolean }): boolean {
  return e.key === "ContextMenu" || (e.shiftKey && e.key === "F10");
}

export type MenuKeyAction =
  | { type: "focus"; index: number }
  | { type: "close"; returnFocus: boolean }
  | null;

/**
 * What a key does inside an open context menu with `count` entries. `index`
 * is the focused entry, or -1 when focus is on none of them.
 */
export function menuKey(
  key: string,
  index: number,
  count: number,
): MenuKeyAction {
  if (key === "Escape") return { type: "close", returnFocus: true };
  if (key === "Tab") return { type: "close", returnFocus: true };
  if (count <= 0) return null;
  // The menu wraps around, like a native one.
  if (key === "ArrowDown") return { type: "focus", index: (index + 1) % count };
  if (key === "ArrowUp")
    return { type: "focus", index: index <= 0 ? count - 1 : index - 1 };
  if (key === "Home") return { type: "focus", index: 0 };
  if (key === "End") return { type: "focus", index: count - 1 };
  return null;
}

/** An item's identity in a roving list: stable as the list changes. */
export type RovingKey = string | number;

/**
 * Which item of a list holds the tab stop. There is always exactly one while
 * the list has items:
 *   - the item last focused, while it is still in the list;
 *   - if that item left a list that otherwise survives (a deletion), the item
 *     now at its position, so the stop stays where the player was;
 *   - otherwise (nothing focused yet, or the list was replaced by another
 *     thread or filter) the first item, or the newest with `start: "last"`.
 */
export function rovingStop(
  keys: readonly RovingKey[],
  active: RovingKey | null,
  lastIndex: number,
  listSurvived: boolean,
  start: "first" | "last" = "first",
): RovingKey | null {
  if (keys.length === 0) return null;
  if (active !== null && keys.includes(active)) return active;
  if (active !== null && listSurvived)
    return keys[Math.min(Math.max(0, lastIndex), keys.length - 1)];
  return start === "last" ? keys[keys.length - 1] : keys[0];
}

/** Selector for the items of a roving list (set by `useRovingFocus`). */
export const ROVING_ITEM = "[data-roving]";

/** Props a roving item gets; rendered on its own it is simply a tab stop. */
export type FocusProps = {
  "data-roving"?: string;
  tabIndex: number;
  onFocus?: (e: React.FocusEvent<HTMLElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLElement>) => void;
};
export const standaloneFocus: FocusProps = { tabIndex: 0 };

/**
 * A roving tab index over a list, keyed by item identity so it survives the
 * list changing under it. If the focused item itself is removed, focus moves
 * to the item that took its place rather than falling out of the window.
 * With `start: "last"` the stop follows new items until the player is in the
 * list; items arriving never move focus.
 */
export function useRovingFocus(
  keys: readonly RovingKey[],
  start: "first" | "last" = "first",
) {
  const [active, setActive] = useState<RovingKey | null>(null);
  const list = useRef<HTMLElement | null>(null);
  /** The previous render's list and the stop's position in it. */
  const previous = useRef({ keys, index: -1 });
  /** The item holding focus (or holding the control that has it). */
  const focused = useRef<RovingKey | null>(null);

  // Only worked out when the active item has gone (long lists, every tick).
  const survived =
    active !== null &&
    !keys.includes(active) &&
    keys.some((k) => previous.current.keys.includes(k));
  const stop = rovingStop(
    keys,
    active,
    previous.current.index,
    survived,
    start,
  );

  useEffect(() => {
    const before = previous.current;
    previous.current = {
      keys,
      index: stop === null ? -1 : keys.indexOf(stop),
    };
    if (active !== null && !keys.includes(active))
      setActive(survived ? stop : null);
    // The newest item keeps the stop while the player is elsewhere.
    if (
      start === "last" &&
      focused.current === null &&
      keys[keys.length - 1] !== before.keys[before.keys.length - 1]
    )
      setActive(null);
    // The focused item was removed: React's commit does not report that blur.
    if (focused.current !== null && !keys.includes(focused.current)) {
      focused.current = null;
      const el = document.activeElement;
      if (!el || el === document.body) {
        const next = list.current?.querySelector<HTMLElement>(
          `${ROVING_ITEM}[tabindex="0"]`,
        );
        (next ?? list.current)?.focus();
      }
    }
  });

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const items = [
      ...e.currentTarget.querySelectorAll<HTMLElement>(ROVING_ITEM),
    ];
    const i = items.indexOf(e.target as HTMLElement);
    // Keys typed in a control inside an item (a play button) stay there.
    if (i < 0) return;
    const next = rovingTarget(e.key, i, items.length);
    if (next === null) return;
    e.preventDefault();
    items[next].focus({ preventScroll: true });
    items[next].scrollIntoView?.({ block: "nearest" });
  };
  /** Props for the element around the items. */
  const listProps = {
    ref: (el: HTMLElement | null) => {
      list.current = el;
    },
    // Where focus goes if the last item in the list is removed.
    tabIndex: -1,
    onKeyDown,
  };
  const itemProps = (key: RovingKey): FocusProps => ({
    "data-roving": "",
    tabIndex: key === stop ? 0 : -1,
    onFocus: () => {
      focused.current = key;
      setActive(key);
    },
    onBlur: () => {
      focused.current = null;
    },
  });
  return { listProps, itemProps };
}
