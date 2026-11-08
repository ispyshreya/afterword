// AW-053: Driftwood page tabs. Each tab keeps its own Back/Forward trail;
// tabs open, switch and close within a limit. Assertions use ids only.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  activeTab,
  canOpenTab,
  closeTab,
  current,
  MAX_TABS,
  neighbourTab,
  openTab,
  startTabs,
  step,
  switchTab,
  visit,
} from "../src/apps/Driftwood/tabs";
import Driftwood from "../src/apps/Driftwood/Driftwood";
import { initialData, useGame } from "../src/engine/state/store";

const a = { id: "a", url: "a.test" },
  b = { id: "b", url: "b.test" },
  c = { id: "c", url: "c.test" },
  off = { id: "offline", url: "nowhere.test" };

describe("Driftwood tab rules", () => {
  test("starts with one tab showing the first page", () => {
    const s = startTabs(a);
    expect(s.tabs).toHaveLength(1);
    expect(current(activeTab(s))).toEqual(a);
  });
  test("opening a tab places it after the active one and switches to it", () => {
    let s = openTab(startTabs(a), b);
    s = switchTab(s, s.tabs[0].key);
    s = openTab(s, c);
    expect(s.tabs.map((t) => current(t).id)).toEqual(["a", "c", "b"]);
    expect(current(activeTab(s)).id).toBe("c");
  });
  test("each tab keeps its own Back/Forward trail", () => {
    let s = visit(startTabs(a), b);
    s = openTab(s, c);
    s = visit(s, off);
    s = step(s, -1);
    expect(current(activeTab(s))).toEqual(c);
    s = switchTab(s, s.tabs[0].key);
    expect(current(activeTab(s))).toEqual(b);
    s = step(s, -1);
    expect(current(activeTab(s))).toEqual(a);
    expect(step(s, -1)).toEqual(s);
    s = step(s, 1);
    expect(current(activeTab(s))).toEqual(b);
  });
  test("a new visit drops the forward trail of that tab only", () => {
    let s = visit(visit(startTabs(a), b), c);
    s = step(step(s, -1), -1);
    s = visit(s, off);
    expect(activeTab(s).trail.map((v) => v.id)).toEqual(["a", "offline"]);
    expect(step(s, 1)).toEqual(s);
  });
  test(`no more than ${MAX_TABS} tabs open`, () => {
    let s = startTabs(a);
    for (let i = 0; i < MAX_TABS + 3; i++) s = openTab(s, b);
    expect(s.tabs).toHaveLength(MAX_TABS);
    expect(canOpenTab(s)).toBe(false);
  });
  test("closing the active tab moves to its neighbour; the last tab stays", () => {
    let s = openTab(openTab(startTabs(a), b), c);
    const [, middle, last] = s.tabs.map((t) => t.key);
    s = switchTab(s, middle);
    s = closeTab(s, middle);
    expect(s.active).toBe(last);
    s = closeTab(s, last);
    expect(s.tabs).toHaveLength(1);
    expect(closeTab(s, s.active)).toEqual(s);
  });
  test("closing a background tab keeps the active one", () => {
    let s = openTab(startTabs(a), b);
    const first = s.tabs[0].key;
    s = closeTab(s, first);
    expect(current(activeTab(s)).id).toBe("b");
  });
  test("arrow keys move between tabs and wrap", () => {
    const s = openTab(openTab(startTabs(a), b), c);
    expect(neighbourTab(s, 1)).toBe(s.tabs[0].key);
    expect(neighbourTab(s, -1)).toBe(s.tabs[1].key);
  });
  test("switching to an unknown tab changes nothing", () => {
    const s = startTabs(a);
    expect(switchTab(s, 99)).toEqual(s);
  });
});

describe("Driftwood tab strip", () => {
  beforeEach(() => useGame.setState({ ...initialData(), started: true }));
  test("renders a labelled tab strip with a new-tab button and no close on one tab", () => {
    const html = renderToStaticMarkup(createElement(Driftwood));
    expect(html).toContain('aria-label="Open pages"');
    expect(html).toContain('aria-label="New tab"');
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("tab-close");
    expect(html).toContain('aria-label="Cached website address"');
  });
});
