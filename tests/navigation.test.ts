// The game window never leaves the game (roadmap 1.8, AW-011).
import { describe, expect, test } from "vitest";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { navigationRules } from "../electron/navigation";
import { installDropGuard } from "../src/engine/os/dropGuard";

describe("navigation rules", () => {
  const appDir = resolve("dist");
  const url = (p: string) => pathToFileURL(p).href;
  const rules = navigationRules({ appDir });

  test("only the game's own page can be navigated to", () => {
    expect(rules.canNavigate(url(join(appDir, "index.html")))).toBe(true);
    expect(rules.canNavigate(url(join(appDir, "index.html")) + "#menu")).toBe(
      true,
    );
    // A file dropped from Explorer, another page, or the web.
    expect(rules.canNavigate(url(resolve("README.md")))).toBe(false);
    expect(rules.canNavigate(url(join(appDir, "assets", "index.js")))).toBe(
      false,
    );
    expect(rules.canNavigate(url(resolve("..", "notes.txt")))).toBe(false);
    expect(rules.canNavigate("https://example.com/")).toBe(false);
    expect(rules.canNavigate("http://localhost:5173/")).toBe(false);
  });

  test("resources load only from the game's folder", () => {
    expect(rules.canLoad(url(join(appDir, "index.html")))).toBe(true);
    expect(rules.canLoad(url(join(appDir, "assets", "font.woff2")))).toBe(true);
    expect(rules.canLoad("devtools://devtools/bundled/x.html")).toBe(true);
    expect(rules.canLoad("data:image/png;base64,AAAA")).toBe(true);
    expect(rules.canLoad(url(resolve("package.json")))).toBe(false);
    expect(rules.canLoad(url(resolve("dist-other", "x.js")))).toBe(false);
    expect(rules.canLoad(url(join(appDir, "..", "secret.txt")))).toBe(false);
    expect(rules.canLoad("https://example.com/x.js")).toBe(false);
  });

  test("Windows paths compare without case", () => {
    const win = navigationRules({
      appDir: "C:\\Program Files\\Afterword\\resources\\app.asar\\dist",
      platform: "win32",
    });
    if (process.platform === "win32") {
      expect(
        win.canNavigate(
          "file:///c:/program%20files/afterword/resources/app.asar/dist/index.html",
        ),
      ).toBe(true);
      expect(win.canNavigate("file:///C:/Users/me/Desktop/photo.png")).toBe(
        false,
      );
    }
  });

  test("development allows only the dev server", () => {
    const dev = navigationRules({
      appDir,
      devServer: "http://localhost:5173/",
    });
    expect(dev.canNavigate("http://localhost:5173/")).toBe(true);
    expect(dev.canLoad("ws://localhost:5173/")).toBe(true);
    expect(dev.canLoad("http://localhost:9999/")).toBe(false);
  });
});

describe("drop guard", () => {
  type Fake = {
    dataTransfer: { types: string[]; dropEffect: string };
    defaultPrevented: boolean;
    preventDefault: () => void;
    stopPropagation: () => void;
  };
  const event = (types: string[]): Fake => {
    const e: Fake = {
      dataTransfer: { types, dropEffect: "move" },
      defaultPrevented: false,
      preventDefault: () => {
        e.defaultPrevented = true;
      },
      stopPropagation: () => {},
    };
    return e;
  };
  const target = () => {
    const handlers: Record<string, (e: Fake) => void> = {};
    return {
      handlers,
      addEventListener: (type: string, fn: (e: Fake) => void) => {
        handlers[type] = fn;
      },
      removeEventListener: (type: string) => {
        delete handlers[type];
      },
    };
  };

  test("files from outside are refused", () => {
    const t = target();
    installDropGuard(t as unknown as Window);
    const over = event(["Files"]);
    t.handlers.dragover(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe("none");
    const drop = event(["Files"]);
    t.handlers.drop(drop);
    expect(drop.defaultPrevented).toBe(true);
  });

  test("in-game drags are left alone", () => {
    const t = target();
    const remove = installDropGuard(t as unknown as Window);
    const over = event(["text/plain"]);
    t.handlers.dragover(over);
    expect(over.defaultPrevented).toBe(false);
    expect(over.dataTransfer.dropEffect).toBe("move");
    remove();
    expect(Object.keys(t.handlers)).toEqual([]);
  });
});
