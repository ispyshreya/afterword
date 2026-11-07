// Session 11 step 7: About & credits screen and the local-only error log.
import { describe, expect, test, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdtemp, readdir, readFile, stat } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
vi.mock("../src/engine/sprites/PixelSprite", () => ({
  PixelSprite: () => null,
}));
import About, { libraries, typefaces } from "../src/apps/About/About";
import {
  appendToLog,
  createCrashLog,
  formatEntry,
  LOG_FILES,
  logFileName,
  MAX_LOG_BYTES,
  MAX_RENDERER_ENTRIES,
  readLog,
  sanitizeEntry,
  scrubPaths,
} from "../electron/crashLog";
import { canon } from "../src/content/canon";
import pkg from "../package.json";

const temp = () => mkdtemp(join(tmpdir(), "afterword-log-test-"));

describe("error log entries", () => {
  test("carry time, level, source and version, and hide the home folder", () => {
    const text = formatEntry(
      {
        level: "error",
        source: "renderer",
        message: "boom",
        stack: "Error: boom\n    at C:\\Users\\player\\AppData\\x.js:1:2",
      },
      {
        version: "1.0.0",
        now: new Date("2026-11-07T10:00:00Z"),
        home: "C:\\Users\\player",
      },
    );
    expect(text).toContain("[2026-11-07T10:00:00.000Z] ERROR renderer (v1.0.0)");
    expect(text).toContain("Error: boom");
    expect(text).toContain("~\\AppData\\x.js");
    expect(text).not.toContain("player");
    expect(text.endsWith("\n\n")).toBe(true);
  });

  test("forward and back slashes of the home folder are both scrubbed", () => {
    expect(scrubPaths("C:/Users/p/a and C:\\Users\\p\\b", "C:\\Users\\p")).toBe(
      "~/a and ~\\b",
    );
  });

  test("only well-formed entries from the page are accepted, and clipped", () => {
    expect(sanitizeEntry(null)).toBeNull();
    expect(sanitizeEntry({ message: 3, source: "x" })).toBeNull();
    expect(sanitizeEntry({ message: "m" })).toBeNull();
    const long = sanitizeEntry({
      source: "a\nb",
      message: "x".repeat(10000),
      level: "panic",
    })!;
    expect(long.level).toBe("error");
    expect(long.source).toBe("a b");
    expect(long.message.length).toBeLessThan(4100);
  });
});

describe("error log files", () => {
  test("rotate at the size limit and keep a fixed number of files", async () => {
    const dir = await temp();
    const block = "x".repeat(40 * 1024) + "\n";
    for (let i = 0; i < 40; i++) await appendToLog(dir, `#${i}\n${block}`);
    const files = (await readdir(dir)).sort();
    expect(files.length).toBe(LOG_FILES);
    expect(files).toEqual(
      Array.from({ length: LOG_FILES }, (_, i) => logFileName(i)).sort(),
    );
    for (const f of files)
      expect((await stat(join(dir, f))).size).toBeLessThanOrEqual(MAX_LOG_BYTES);
    const all = await readLog(dir);
    // Oldest first, newest last, nothing from before the kept window.
    expect(all.trimEnd().endsWith(block.trimEnd())).toBe(true);
    expect(all.lastIndexOf("#39")).toBeGreaterThan(all.indexOf("#3"));
    expect(all).not.toContain("#0\n");
  });

  test("an empty log reads as empty text", async () => {
    expect(await readLog(await temp())).toBe("");
  });

  test("the logger queues writes and limits entries from the page", async () => {
    const dir = await temp();
    const log = createCrashLog({ dir: () => dir, version: "1.0.0" });
    await log.write({ level: "error", source: "main", message: "first" });
    const results = await Promise.all(
      Array.from({ length: MAX_RENDERER_ENTRIES + 5 }, (_, i) =>
        log.fromRenderer({ source: "renderer", message: `page ${i}` }),
      ),
    );
    expect(results.filter(Boolean).length).toBe(MAX_RENDERER_ENTRIES);
    expect(await log.fromRenderer("junk")).toBe(false);
    const text = await log.read();
    expect(text.indexOf("first")).toBeLessThan(text.indexOf("page 0"));
    expect(text).toContain(`page ${MAX_RENDERER_ENTRIES - 1}`);
    expect(text).not.toContain(`page ${MAX_RENDERER_ENTRIES}\n`);
    expect(await readFile(join(dir, logFileName(0)), "utf8")).toBe(text);
  });

  test("lives in userData/logs and never touches the network", () => {
    const main = readFileSync("electron/main.ts", "utf8");
    expect(main).toMatch(/join\(app\.getPath\("userData"\), "logs"\)/);
    for (const file of [
      "electron/crashLog.ts",
      "electron/main.ts",
      "src/engine/os/crashReport.ts",
    ]) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(
        /from "node:(?:net|http|https|dgram|tls)"|require\(|\bfetch\(|XMLHttpRequest|WebSocket|net\.request|sendBeacon/,
      );
    }
  });

  test("interface errors and uncaught page errors are reported", () => {
    const boundary = readFileSync("src/engine/os/ErrorBoundary.tsx", "utf8");
    expect(boundary.match(/reportError\(/g)?.length).toBe(2);
    expect(readFileSync("src/main.tsx", "utf8")).toContain(
      "installErrorReporting();",
    );
    const preload = readFileSync("electron/preload.ts", "utf8");
    expect(preload).toContain('ipcRenderer.invoke("log-error", entry)');
    expect(preload).toContain('ipcRenderer.invoke("copy-log")');
  });

  test("Settings offers a Copy log button with a spoken status", () => {
    const settings = readFileSync("src/apps/Settings/Settings.tsx", "utf8");
    expect(settings).toContain("Copy log");
    expect(settings).toMatch(/role="status"/);
  });
});

describe("About & credits", () => {
  const html = renderToStaticMarkup(createElement(About, { version: pkg.version }));

  test("shows the release version from package.json", () => {
    expect(pkg.version).toBe("1.0.0");
    expect(html).toContain(`Version ${pkg.version}`);
  });

  test("credits every bundled typeface and runtime library with its license", () => {
    for (const name of [...typefaces, ...libraries]) expect(html).toContain(name);
    expect(html).toContain("SIL Open Font License 1.1");
    expect(html).toContain("MIT License");
    const deps = Object.keys(pkg.dependencies).join(" ");
    expect(deps).toContain("framer-motion");
    expect(deps).toContain("zustand");
  });

  test("is spoiler-free: no story names, no placeholders", () => {
    for (const name of Object.values(canon.names))
      for (const part of name.split(" ").filter((p) => p.length > 3))
        expect(html).not.toContain(part);
    expect(html).not.toMatch(/TODO|lorem|placeholder/i);
  });

  test("is reachable from the contractor portal and the portal shows the live version", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain('setScreen("about")');
    expect(app).toContain("About &amp; credits");
    expect(app).toContain("v{version}");
    expect(app).not.toMatch(/v1\.0\.0/);
  });
});
