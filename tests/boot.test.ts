// Set piece 1: the boot sequence (roadmap 3.2, AW-024). Timings and the
// skip rule only.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  BOOT_STAGES,
  CONNECT_MS,
  SLIDE_UP_MS,
  stageAt,
  WORDMARK,
} from "../src/engine/os/BootSequence";
import { defaultSettings } from "../src/engine/state/store";
import { motionMs, REDUCED_MS } from "../src/engine/vfx/effects";

describe("boot sequence", () => {
  test("stages run in the specified order", () => {
    expect(BOOT_STAGES.map((s) => s.id)).toEqual([
      "black",
      "aftie",
      "wordmark",
      "connect",
      "shell",
      "login",
    ]);
    for (let i = 1; i < BOOT_STAGES.length; i++)
      expect(BOOT_STAGES[i].at).toBeGreaterThan(BOOT_STAGES[i - 1].at);
  });

  test("each moment maps to one stage", () => {
    expect(stageAt(0)).toBe("black");
    for (const s of BOOT_STAGES) {
      expect(stageAt(s.at)).toBe(s.id);
      expect(stageAt(s.at + 1)).toBe(s.id);
    }
    expect(stageAt(60000)).toBe("login");
  });

  test("the wordmark finishes typing before the connection bar starts", () => {
    const wordmarkAt = BOOT_STAGES[2].at,
      connectAt = BOOT_STAGES[3].at;
    expect(wordmarkAt + WORDMARK.length * 110).toBeLessThanOrEqual(connectAt);
  });

  test("the connection bar fills before the shell logo", () => {
    expect(CONNECT_MS).toBeGreaterThan(1000);
    expect(BOOT_STAGES[3].at + CONNECT_MS).toBeLessThan(BOOT_STAGES[4].at);
  });

  test("the desktop slide-up shortens under Reduce Motion", () => {
    expect(motionMs(SLIDE_UP_MS, false)).toBe(SLIDE_UP_MS);
    expect(motionMs(SLIDE_UP_MS, true)).toBeLessThanOrEqual(REDUCED_MS);
  });

  test("the first boot cannot be skipped, later ones can", () => {
    expect(defaultSettings.bootSeen).toBe(false);
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(/skippable=\{g\.settings\.bootSeen\}/);
    expect(app).toMatch(/g\.setting\("bootSeen", true\)/);
    // Resetting preferences never makes the boot unskippable again.
    const settings = readFileSync("src/apps/Settings/Settings.tsx", "utf8");
    expect(settings).toMatch(/key !== "bootSeen"/);
  });

  test("every way into the laptop from the portal boots first", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    // Continue, Load and Chapter Select boot straight in; a new assignment
    // plays the cold open first, which hands over to the boot sequence.
    expect(app.match(/\bboot\(/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(app).toMatch(/coldOpenThen\(firstDesktop\)/);
    expect(app).toMatch(/onDone=\{\(\) => setScreen\("boot"\)\}/);
    expect(app).toMatch(/startChapter\(i, true\)/);
  });

  test("a new assignment opens the onboarding video in Reel, playing", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(/open\("Reel", onboardingVideo\.id/);
    const reel = readFileSync("src/apps/Reel/Reel.tsx", "utf8");
    expect(reel).toMatch(/useState\(fileId === onboardingVideo\.id\)/);
  });
});
