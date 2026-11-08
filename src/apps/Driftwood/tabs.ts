/**
 * Driftwood's page tabs. Each tab keeps its own address and Back/Forward
 * trail; the browser shows the active tab. Pure functions so the rules
 * (open, switch, close, limits) are testable without a renderer.
 */

/** A page shown in a tab: a cached page id, or "offline" for the lost-at-sea page. */
export type Visit = { id: string; url: string };
export type Tab = { key: number; trail: Visit[]; at: number };
export type Tabs = { tabs: Tab[]; active: number; next: number };

/** At most this many tabs are open at once. */
export const MAX_TABS = 6;

export const OFFLINE = "offline";

export function startTabs(first: Visit): Tabs {
  return { tabs: [{ key: 1, trail: [first], at: 0 }], active: 1, next: 2 };
}

export const activeTab = (s: Tabs) =>
  s.tabs.find((t) => t.key === s.active) ?? s.tabs[0];

export const current = (t: Tab) => t.trail[t.at];

export const canOpenTab = (s: Tabs) => s.tabs.length < MAX_TABS;

/** Open `visit` in a new tab after the active one and switch to it. */
export function openTab(s: Tabs, visit: Visit): Tabs {
  if (!canOpenTab(s)) return s;
  const tab: Tab = { key: s.next, trail: [visit], at: 0 },
    i = s.tabs.findIndex((t) => t.key === s.active);
  const tabs = [...s.tabs.slice(0, i + 1), tab, ...s.tabs.slice(i + 1)];
  return { tabs, active: tab.key, next: s.next + 1 };
}

/** Close a tab. The last tab never closes; closing the active tab moves to its neighbour. */
export function closeTab(s: Tabs, key: number): Tabs {
  if (s.tabs.length <= 1) return s;
  const i = s.tabs.findIndex((t) => t.key === key);
  if (i < 0) return s;
  const tabs = s.tabs.filter((t) => t.key !== key);
  const active =
    s.active === key ? tabs[Math.min(i, tabs.length - 1)].key : s.active;
  return { ...s, tabs, active };
}

export function switchTab(s: Tabs, key: number): Tabs {
  return s.tabs.some((t) => t.key === key) ? { ...s, active: key } : s;
}

/** The tab `by` places from the active one, wrapping around (for arrow keys). */
export function neighbourTab(s: Tabs, by: number): number {
  const i = s.tabs.findIndex((t) => t.key === s.active),
    n = s.tabs.length;
  return s.tabs[(((i + by) % n) + n) % n].key;
}

function updateActive(s: Tabs, f: (t: Tab) => Tab): Tabs {
  return {
    ...s,
    tabs: s.tabs.map((t) => (t.key === s.active ? f(t) : t)),
  };
}

/** Show a page in the active tab, dropping anything ahead of it in the trail. */
export function visit(s: Tabs, v: Visit): Tabs {
  return updateActive(s, (t) => {
    const trail = [...t.trail.slice(0, t.at + 1), v];
    return { ...t, trail, at: trail.length - 1 };
  });
}

/** Back (-1) or Forward (+1) in the active tab. */
export function step(s: Tabs, by: number): Tabs {
  return updateActive(s, (t) => {
    const at = t.at + by;
    return at < 0 || at >= t.trail.length ? t : { ...t, at };
  });
}
