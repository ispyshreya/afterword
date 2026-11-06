// Global shortcuts (AW-033, AW-034).
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  ShortcutContext,
  isEditable,
  shortcutFor,
} from "../src/engine/os/shortcuts";

const ctx = (over: Partial<ShortcutContext> = {}): ShortcutContext => ({
  screen: "desktop",
  ending: false,
  editing: false,
  dialog: false,
  startMenu: false,
  quitPrompt: false,
  debugAllowed: false,
  ...over,
});
const key = (k: string, ctrl = false, shift = false) => ({
  key: k,
  ctrlKey: ctrl,
  shiftKey: shift,
});

describe("shortcuts", () => {
  test("nothing opens windows outside the desktop", () => {
    for (const screen of [
      "menu",
      "warning",
      "boot",
      "gallery",
      "chapters",
      "load",
      "settings",
    ]) {
      expect(shortcutFor(key("n", true), ctx({ screen }))).toBeNull();
      expect(shortcutFor(key("f", true), ctx({ screen }))).toBeNull();
      expect(shortcutFor(key("Escape"), ctx({ screen }))).toBeNull();
    }
    expect(shortcutFor(key("n", true), ctx({ ending: true }))).toBeNull();
    expect(shortcutFor(key("n", true), ctx())).toBe("openNotebook");
  });

  test("Esc never closes a window while typing", () => {
    expect(shortcutFor(key("Escape"), ctx({ editing: true }))).toBeNull();
    expect(shortcutFor(key("Escape"), ctx())).toBe("closeTopWindow");
    expect(
      shortcutFor(key("Escape"), ctx({ editing: true, startMenu: true })),
    ).toBeNull();
    expect(shortcutFor(key("Escape"), ctx({ startMenu: true }))).toBe(
      "closeStartMenu",
    );
  });

  test("Esc closes dialogs and the quit prompt first", () => {
    expect(
      shortcutFor(key("Escape"), ctx({ screen: "chapters", dialog: true })),
    ).toBe("closeDialog");
    expect(
      shortcutFor(key("Escape"), ctx({ quitPrompt: true, editing: true })),
    ).toBe("cancelQuit");
  });

  test("Ctrl+F targets the active app's search", () => {
    expect(shortcutFor(key("F", true), ctx())).toBe("focusSearch");
  });

  test("debug toggle only when allowed", () => {
    expect(shortcutFor(key("D", true, true), ctx())).toBeNull();
    expect(shortcutFor(key("D", true, true), ctx({ debugAllowed: true }))).toBe(
      "toggleDebug",
    );
  });

  test("editable elements", () => {
    const el = (tagName: string, extra: object = {}) =>
      ({ tagName, ...extra }) as unknown as Element;
    expect(isEditable(el("INPUT", { type: "text" }))).toBe(true);
    expect(isEditable(el("INPUT", { type: "password" }))).toBe(true);
    expect(isEditable(el("INPUT", { type: "checkbox" }))).toBe(false);
    expect(isEditable(el("INPUT", { type: "range" }))).toBe(false);
    expect(isEditable(el("TEXTAREA"))).toBe(true);
    expect(isEditable(el("SELECT"))).toBe(true);
    expect(isEditable(el("DIV", { isContentEditable: true }))).toBe(true);
    expect(isEditable(el("BUTTON"))).toBe(false);
    expect(isEditable(null)).toBe(false);
  });

  test("every app search box is marked for Ctrl+F", () => {
    for (const file of [
      "src/apps/AppRouter.tsx",
      "src/apps/Driftwood/Driftwood.tsx",
      "src/apps/MyFiles/MyFiles.tsx",
      "src/apps/Notebook/Notebook.tsx",
      "src/apps/Postbox/Postbox.tsx",
      "src/apps/Relay/Relay.tsx",
      "src/apps/Snapshots/Snapshots.tsx",
    ])
      expect(readFileSync(file, "utf8")).toContain("data-app-search");
  });

  test("the window layer only renders on the desktop", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(
      /screen === "desktop" &&\s*\(!g\.ending[^)]*\)\s*&&\s*\(\s*<Windows/,
    );
  });
});
