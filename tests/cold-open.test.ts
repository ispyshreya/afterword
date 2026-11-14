// The cold open (O1) and chapter endings (O2): schedule, rules, wiring.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  COLD_OPEN_CONNECT_AT,
  COLD_OPEN_FILES,
  COLD_OPEN_LOG,
  COLD_OPEN_TOTAL_MS,
  coldOpenFrame,
} from "../src/content/coldOpen";
import { chapterStings, stingRules } from "../src/content/chapterStings";
import { beatById } from "../src/content/chat";
import { matches } from "../src/content/rules";

describe("cold open schedule", () => {
  test("lasts about twenty seconds, within the skippable budget", () => {
    expect(COLD_OPEN_TOTAL_MS).toBeGreaterThanOrEqual(15000);
    expect(COLD_OPEN_TOTAL_MS).toBeLessThanOrEqual(25000);
  });
  test("black first, then log, then files going, then the connection line", () => {
    expect(coldOpenFrame(0)).toMatchObject({ logShown: 0, filesShown: false, connecting: false });
    const mid = coldOpenFrame(COLD_OPEN_CONNECT_AT - 1);
    expect(mid.logShown).toBe(COLD_OPEN_LOG.length);
    expect(mid.filesGone).toBe(COLD_OPEN_FILES.length);
    expect(mid.connecting).toBe(false);
    expect(coldOpenFrame(COLD_OPEN_TOTAL_MS)).toMatchObject({ connecting: true, typed: 1 });
  });
  test("log times are ascending clock times", () => {
    const times = COLD_OPEN_LOG.map((l) => l.time);
    expect(times.every((t) => /^\d\d:\d\d$/.test(t))).toBe(true);
    expect([...times].sort()).toEqual(times);
  });
  test("only a new assignment plays it; it is skippable and has a screen reader line", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(/coldOpenThen\(firstDesktop\)/);
    const view = readFileSync("src/engine/os/ColdOpen.tsx", "utf8");
    expect(view).toMatch(/aria-label="Skip opening"/);
    expect(view).toMatch(/role="status"/);
    expect(view).toMatch(/Escape/);
  });
});

describe("chapter endings", () => {
  test("every chapter before the last has one ending beat", () => {
    expect(Object.keys(chapterStings).map(Number)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(stingRules).toHaveLength(7);
  });
  test("each rule fires only on its own chapter's end", () => {
    for (const r of stingRules) {
      const c = Number(r.id.match(/^ch(\d)\./)![1]);
      for (let k = 0; k <= 7; k++) {
        expect(matches(r, { type: "chapterEnded", id: String(c) }, k)).toBe(k === c);
        expect(matches(r, { type: "chapterStarted", id: String(k) }, k)).toBe(false);
      }
    }
  });
  test("line stings point at real chat beats", () => {
    for (const s of Object.values(chapterStings))
      if (s.kind === "line") expect(beatById[s.beat]).toBeDefined();
  });
});
