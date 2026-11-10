// The active window is always exactly one window on screen (round 14,
// continuation): an exiting or minimized window is never the active one.
// The race itself (a window animating out while another takes over) is
// reproduced in the built app by scripts/verify-shell.ts.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { activeWindowId, OSWindow } from "../src/engine/os/WindowManager";

const win = (
  id: string,
  z: number,
  opened: number,
  minimized = false,
): OSWindow =>
  ({
    id,
    app: id,
    title: id,
    minimized,
    maximized: false,
    z,
    opened,
    x: 0,
    y: 0,
    w: 400,
    h: 300,
    origin: null,
  }) as OSWindow;

describe("the active window", () => {
  test("is the highest window on screen; minimized windows never count", () => {
    expect(activeWindowId([])).toBeNull();
    expect(activeWindowId([win("Chat", 3, 1, true)])).toBeNull();
    expect(
      activeWindowId([win("Chat", 3, 1, true), win("Postbox", 2, 2)]),
    ).toBe("Postbox");
    expect(activeWindowId([win("Chat", 1, 1), win("Postbox", 2, 2)])).toBe(
      "Postbox",
    );
  });
  test("a tie in height goes to the newest window, so there is only one", () => {
    expect(activeWindowId([win("Chat", 2, 1), win("Postbox", 2, 2)])).toBe(
      "Postbox",
    );
    expect(activeWindowId([win("Postbox", 2, 2), win("Chat", 2, 1)])).toBe(
      "Postbox",
    );
  });
  test("any list of windows has exactly one active window when one is shown", () => {
    let seed = 7;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let round = 0; round < 500; round++) {
      const list = Array.from({ length: 1 + rand(8) }, (_, i) =>
        win(`w${i}`, rand(4), i, rand(3) === 0),
      );
      const id = activeWindowId(list);
      const shown = list.filter((w) => !w.minimized);
      if (!shown.length) expect(id).toBeNull();
      else {
        const top = Math.max(...shown.map((w) => w.z));
        expect(shown.filter((w) => w.id === id)).toHaveLength(1);
        expect(shown.find((w) => w.id === id)!.z).toBe(top);
      }
    }
  });
  test("frames read the active window live and step out while exiting", () => {
    const source = readFileSync("src/engine/os/WindowManager.tsx", "utf8");
    // Not a prop: AnimatePresence renders an exiting frame from its last
    // element, so a prop would keep the value it had before it left.
    expect(source).not.toMatch(/<WindowFrame[^>]*active=/);
    expect(source).toMatch(/useIsPresent\(\)/);
    expect(source).toMatch(/setAttribute\("inert", ""\)/);
  });
});
