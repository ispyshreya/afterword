// Global shortcuts (AW-033, AW-034).
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  ShortcutContext,
  isEditable,
  shortcutFor,
} from "../src/engine/os/shortcuts";
import { SEARCH_WAIT_MS, typeAhead } from "../src/engine/os/searchFocus";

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

describe("Ctrl+F while the window in front is still opening", () => {
  const k = (
    key: string,
    mods: Partial<Record<"ctrlKey" | "metaKey" | "altKey", boolean>> = {},
  ) => ({
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...mods,
  });
  test("printable keys and Backspace are kept for the search box", () => {
    let text = "";
    for (const key of ["h", "e", "l", "l", "o"])
      text = typeAhead(text, k(key))!;
    expect(text).toBe("hello");
    expect(typeAhead(text, k("Backspace"))).toBe("hell");
    expect(typeAhead("", k(" "))).toBe(" ");
  });
  test("modifier keys on their own change nothing", () => {
    for (const key of ["Shift", "Control", "Alt", "Meta", "CapsLock"])
      expect(typeAhead("ab", k(key))).toBe("ab");
  });
  test("any other key or shortcut drops the wait", () => {
    for (const key of ["Escape", "Enter", "Tab", "ArrowDown", "F5"])
      expect(typeAhead("ab", k(key)), key).toBeNull();
    expect(typeAhead("ab", k("n", { ctrlKey: true }))).toBeNull();
    expect(typeAhead("ab", k("f", { ctrlKey: true }))).toBeNull();
    expect(typeAhead("ab", k("x", { altKey: true }))).toBeNull();
  });
  test("it waits a few seconds at most", () => {
    expect(SEARCH_WAIT_MS).toBeGreaterThan(1000);
    expect(SEARCH_WAIT_MS).toBeLessThanOrEqual(5000);
  });
});

import { nextSetPiece, trailerAllowed } from "../src/engine/os/trailer";

describe("trailer mode", () => {
  test("only debug builds and --capture launches may use it", () => {
    expect(trailerAllowed({ debug: false })).toBe(false);
    expect(trailerAllowed({ debug: false, capture: false })).toBe(false);
    expect(trailerAllowed({ debug: true })).toBe(true);
    expect(trailerAllowed({ debug: false, capture: true })).toBe(true);
  });
  test("shortcuts are inert unless allowed", () => {
    const k = (key: string) => ({ key, ctrlKey: true, shiftKey: true });
    for (const c of ["t", "l", "j"])
      expect(shortcutFor(k(c), ctx())).toBeNull();
    expect(shortcutFor(k("T"), ctx({ trailerAllowed: true }))).toBe(
      "toggleTrailer",
    );
    expect(shortcutFor(k("l"), ctx({ trailerAllowed: true }))).toBe(
      "toggleLoop",
    );
    expect(shortcutFor(k("j"), ctx({ trailerAllowed: true }))).toBe(
      "nextSetPiece",
    );
  });
  test("jump cycles set pieces and wraps", () => {
    expect(nextSetPiece(["a", "b"], null)).toBe("a");
    expect(nextSetPiece(["a", "b"], "a")).toBe("b");
    expect(nextSetPiece(["a", "b"], "b")).toBe("a");
    expect(nextSetPiece([], null)).toBeNull();
  });
});
