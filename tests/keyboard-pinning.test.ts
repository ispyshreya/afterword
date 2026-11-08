// Keyboard pinning (AW-051): every pinnable surface takes focus, message
// lists use a roving tab index, the context-menu key opens the same menu a
// right-click does, the menu is driven by the arrow keys, and pinning from
// it works. Evidence and ordinary items get exactly the same keyboard
// markup. Ids and markup only; no story text lives in this file.
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createElement, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { content } from "../src/content";
import { evidence } from "../src/content/evidence";
import { ContentItem } from "../src/content/types";
import { toolsForChapter } from "../src/engine/systems/tools";
import { initialData, useGame } from "../src/engine/state/store";
import {
  isContextKey,
  menuKey,
  rovingStop,
  rovingTarget,
} from "../src/engine/os/keyboard";
import {
  applyMenuAction,
  menuActions,
  TAGS,
} from "../src/engine/os/ContextMenu";
import AppRouter, { EvidenceReader, preloadApps } from "../src/apps/AppRouter";
import { RelayMessage } from "../src/apps/Relay/Relay";
import { ChatBubble } from "../src/apps/Chat/Chat";
import Reel from "../src/apps/Reel/Reel";

beforeAll(() => preloadApps());

const render = (el: ReactElement) => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(el);
};
const plain = (item: ContentItem): ContentItem => {
  const copy = { ...item };
  delete copy.evidenceId;
  return copy;
};
function at(chapter: number) {
  useGame.setState({
    ...initialData(),
    started: true,
    chapter,
    toolsUnlocked: toolsForChapter(chapter, []),
  });
}
beforeEach(() => at(5));

/** The opening tag of the first element with this class. */
const tagOf = (html: string, cls: string) =>
  new RegExp(`<[a-z]+ class="${cls}[^"]*"[^>]*>`).exec(html)?.[0] ?? "";

describe("roving tab index", () => {
  test("arrows, Home, End and paging move within the list", () => {
    expect(rovingTarget("ArrowDown", 0, 5)).toBe(1);
    expect(rovingTarget("ArrowRight", 3, 5)).toBe(4);
    expect(rovingTarget("ArrowDown", 4, 5)).toBe(4);
    expect(rovingTarget("ArrowUp", 0, 5)).toBe(0);
    expect(rovingTarget("ArrowLeft", 2, 5)).toBe(1);
    expect(rovingTarget("Home", 3, 5)).toBe(0);
    expect(rovingTarget("End", 0, 5)).toBe(4);
    expect(rovingTarget("PageDown", 0, 30)).toBe(10);
    expect(rovingTarget("PageUp", 4, 30)).toBe(0);
  });
  test("other keys and empty lists do nothing", () => {
    expect(rovingTarget("Enter", 0, 5)).toBeNull();
    expect(rovingTarget("a", 0, 5)).toBeNull();
    expect(rovingTarget("ArrowDown", 0, 0)).toBeNull();
  });
});

describe("the tab stop as the list changes", () => {
  const keys = ["a", "b", "c", "d"];
  test("starts at the first item, or the newest for a log", () => {
    expect(rovingStop(keys, null, -1, false)).toBe("a");
    expect(rovingStop(keys, null, -1, false, "last")).toBe("d");
  });
  test("stays on the focused item while it is in the list", () => {
    expect(rovingStop(keys, "b", 1, true)).toBe("b");
    // A log growing does not shift it: the key, not the index, holds the stop.
    expect(rovingStop([...keys, "e", "f"], "b", 1, true, "last")).toBe("b");
  });
  test("a removed item hands the stop to whatever took its place", () => {
    expect(rovingStop(["a", "c", "d"], "b", 1, true)).toBe("c");
    expect(rovingStop(["a", "b"], "d", 3, true)).toBe("b");
  });
  test("a replaced list (another thread, a filter) starts over", () => {
    expect(rovingStop(["x", "y"], "b", 1, false)).toBe("x");
    expect(rovingStop(["x", "y"], "b", 1, false, "last")).toBe("y");
  });
  test("an empty list has no stop, and any other list has exactly one", () => {
    expect(rovingStop([], "b", 1, true)).toBeNull();
    for (const list of [["a"], ["a", "b"], keys, ["z"]])
      for (const active of [null, "a", "b", "gone"])
        for (const survived of [true, false])
          expect(list).toContain(rovingStop(list, active, 9, survived));
  });
});

describe("context menu from the keyboard", () => {
  test("the menu key and Shift+F10 open it; F10 alone does not", () => {
    expect(isContextKey({ key: "ContextMenu", shiftKey: false })).toBe(true);
    expect(isContextKey({ key: "F10", shiftKey: true })).toBe(true);
    expect(isContextKey({ key: "F10", shiftKey: false })).toBe(false);
    expect(isContextKey({ key: "Enter", shiftKey: true })).toBe(false);
  });
  test("arrows wrap, Home/End jump, Esc and Tab close with focus return", () => {
    expect(menuKey("ArrowDown", 0, 4)).toEqual({ type: "focus", index: 1 });
    expect(menuKey("ArrowDown", 3, 4)).toEqual({ type: "focus", index: 0 });
    expect(menuKey("ArrowUp", 0, 4)).toEqual({ type: "focus", index: 3 });
    expect(menuKey("Home", 2, 4)).toEqual({ type: "focus", index: 0 });
    expect(menuKey("End", 0, 4)).toEqual({ type: "focus", index: 3 });
    expect(menuKey("Escape", 1, 4)).toEqual({
      type: "close",
      returnFocus: true,
    });
    expect(menuKey("Tab", 1, 4)).toEqual({ type: "close", returnFocus: true });
    // Enter is the button's own activation.
    expect(menuKey("Enter", 1, 4)).toBeNull();
    // Focus outside the entries (a press on the menu's background).
    expect(menuKey("ArrowDown", -1, 4)).toEqual({ type: "focus", index: 0 });
    expect(menuKey("ArrowUp", -1, 4)).toEqual({ type: "focus", index: 3 });
  });
  test("a list row's menu: Open, Pin, Properties, Copy text, then the tags", () => {
    const item = content.find((c) => c.app === "Postbox")!;
    expect(menuActions(item, true, []).map((e) => e.label)).toEqual([
      "Open",
      "Pin to Notebook",
      "Properties",
      "Copy text",
      ...TAGS,
    ]);
    expect(menuActions(null, true, []).map((e) => e.label)).toEqual([
      "Open",
      "Properties",
    ]);
  });
  test("the entries never depend on whether an item is evidence", () => {
    for (const item of evidence) {
      for (const opens of [true, false])
        expect(menuActions(item, opens, [])).toEqual(
          menuActions(plain(item), opens, []),
        );
    }
  });
  test("keyboard pin: arrow to Pin, activate, and the menu then offers Unpin", () => {
    const apps = [
      "Relay",
      "Postbox",
      "Notes",
      "Snapshots",
      "Waveline",
      "Calendar",
      "Driftwood",
    ];
    for (const app of apps) {
      const item = content.find((c) => c.app === app && c.chapter <= 5)!;
      expect(item, app).toBeTruthy();
      const opens = app !== "Relay";
      let entries = menuActions(item, opens, useGame.getState().evidence);
      // The menu opens with its first entry focused.
      let index = 0;
      for (let n = 0; entries[index].label !== "Pin to Notebook"; n++) {
        expect(n).toBeLessThan(entries.length);
        const step = menuKey("ArrowDown", index, entries.length);
        if (step?.type !== "focus") throw new Error("menu did not move");
        index = step.index;
      }
      applyMenuAction(entries[index].action, item);
      expect(useGame.getState().evidence, app).toContain(item.id);
      entries = menuActions(item, opens, useGame.getState().evidence);
      expect(entries[index].label).toBe("Unpin from Notebook");
      applyMenuAction(entries[index].action, item);
      expect(useGame.getState().evidence).not.toContain(item.id);
    }
  });
  test("an evidence item pins from the keyboard exactly like any other", () => {
    const item = evidence.find((e) => e.chapter <= 5 && e.app === "Relay")!;
    const entries = menuActions(item, false, []);
    const pin = entries.findIndex((e) => e.label === "Pin to Notebook");
    expect(pin).toBe(0);
    applyMenuAction(entries[pin].action, item);
    expect(useGame.getState().evidence).toContain(item.id);
  });
});

describe("focusable pinnable surfaces", () => {
  test("a message, a chat bubble, the reader and the video frame take focus", () => {
    const message = content.find((c) => c.app === "Relay")!;
    expect(
      tagOf(
        render(
          createElement(RelayMessage, { item: message, showDevice: false }),
        ),
        "relay-message",
      ),
    ).toContain('tabindex="0"');
    expect(
      tagOf(
        render(
          createElement(ChatBubble, {
            message: { who: "You", text: "ok", chapter: 0, at: 0 },
            index: 0,
          }),
        ),
        "chat-bubble",
      ),
    ).toContain('tabindex="0"');
    expect(
      tagOf(render(createElement(EvidenceReader, { item: message })), "reader"),
    ).toContain('tabindex="0"');
    at(7);
    const screens = content
      .filter((c) => c.kind === "video")
      .map((v) =>
        tagOf(render(createElement(Reel, { fileId: v.id })), "reel-screen"),
      )
      // A playable file (not the onboarding fallback) carries the pin props.
      .filter((t) => t.includes("draggable"));
    expect(screens.length).toBeGreaterThan(0);
    for (const t of screens) expect(t).toContain('tabindex="0"');
  });

  test("evidence and ordinary messages get the same keyboard markup", () => {
    for (const item of evidence.filter((e) => e.app === "Relay")) {
      const a = render(createElement(RelayMessage, { item, showDevice: true })),
        b = render(
          createElement(RelayMessage, { item: plain(item), showDevice: true }),
        );
      expect(a).toBe(b);
      expect(tagOf(a, "relay-message")).toContain('tabindex="0"');
    }
  });

  test("a thread is one tab stop: one message in the tab order, the rest by arrows", () => {
    const html = render(
      createElement(AppRouter, { app: "Relay", id: "", open: () => {} }),
    );
    const tags = html.match(/<div class="relay-message[^"]*"[^>]*>/g) ?? [];
    expect(tags.length).toBeGreaterThan(5);
    expect(tags.every((t) => t.includes("data-roving"))).toBe(true);
    expect(tags.filter((t) => t.includes('tabindex="0"'))).toHaveLength(1);
    expect(tags.filter((t) => t.includes('tabindex="-1"'))).toHaveLength(
      tags.length - 1,
    );
    expect(tags[0]).toContain('tabindex="0"');
  });

  test("the chat log is one tab stop, on the newest bubble", () => {
    useGame.setState({
      chatLog: [0, 1, 2, 3].map((n) => ({
        who: n % 2 ? ("You" as const) : ("Marcus" as const),
        text: `line ${n}`,
        chapter: 5,
        at: n * 10,
      })),
    });
    const html = render(
      createElement(AppRouter, { app: "Chat", id: "", open: () => {} }),
    );
    const tags = html.match(/<article class="chat-bubble[^"]*"[^>]*>/g) ?? [];
    // Rendered before the pacer runs, so bubbles may still be pending; the
    // ones shown follow the rule.
    expect(tags.filter((t) => t.includes('tabindex="0"')).length).toBe(
      tags.length ? 1 : 0,
    );
    if (tags.length) expect(tags[tags.length - 1]).toContain('tabindex="0"');
  });

  test("every pinnable list row is a button, so Tab and Enter reach it", () => {
    // Each app's right-click target either is a <button> or carries a tab
    // stop and the Enter handler.
    // Every source file, so a new surface cannot be missed; the stage's own
    // handler (it only stops the browser's menu) is the one exception.
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
      });
    const files = walk("src").filter(
      (f) => f.endsWith(".tsx") && !f.endsWith("App.tsx"),
    );
    let seen = 0;
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/onContextMenu[=:]/g)) {
        seen++;
        // The element that owns this handler: the nearest opening tag above.
        const before = src.slice(0, m.index);
        const open = before.lastIndexOf("<");
        const tag = /^<([a-zA-Z.]+)/.exec(src.slice(open))?.[1];
        const element = src.slice(open, src.indexOf(">\n", m.index!) + 1);
        const keyboard =
          tag === "button" ||
          (/tabIndex|\{\.\.\.focus\}/.test(element) &&
            /menuOnEnter/.test(element)) ||
          // Reel spreads its pin props, which carry both.
          (file.endsWith("Reel.tsx") &&
            /tabIndex: 0/.test(src) &&
            /onKeyDown: menuOnEnter/.test(src));
        expect(keyboard, `${file} @${m.index}`).toBe(true);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(20);
  });

  test("focus rings are drawn for the non-button surfaces and menu entries", () => {
    const css = readFileSync("src/styles/global.css", "utf8");
    for (const sel of [
      ".reader:focus-visible",
      ".relay-message:focus-visible",
      ".chat-bubble:focus-visible",
      ".polaroid.large:focus-visible",
      ".reel-screen:focus-visible",
      ".relay-thread:focus-visible",
      ".desktop-icon:focus-visible",
      ".context-menu button:focus-visible",
    ])
      expect(css, sel).toContain(sel);
  });
});
