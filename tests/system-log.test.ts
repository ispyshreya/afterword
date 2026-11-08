// AW-053: the Process & Log Viewer's System Log reads its lines from content
// data, opens only with the viewer, and filters as the player types.
// Assertions use counts, canon fields and generic words only.
import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { canon } from "../src/content/canon";
import {
  filterSystemLog,
  systemLog,
  systemLogLine,
} from "../src/content/processes";
import { systemLogEntries, viewOf } from "../src/content/visibility";
import { toolUnlocks } from "../src/content/chapters";
import { toolsForChapter } from "../src/engine/systems/tools";
import { SystemLog } from "../src/apps/Processes/Processes";

const viewAt = (chapter: number, lockdownAt: number | null = null) =>
  viewOf({
    chapter,
    flags: [],
    toolsUnlocked: toolsForChapter(chapter, []),
    deductionsSolved: [],
    lockdownAt,
    playtimeSeconds: 100000,
    mounted: false,
    wipeSeconds: null,
  });
const opensAt = toolUnlocks["Process & Log Viewer"];

describe("System Log content and gating", () => {
  test("the component holds no log text or timestamps", () => {
    const src = readFileSync("src/apps/Processes/Processes.tsx", "utf8");
    expect(src).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(src).not.toMatch(/\d{2}:\d{2}:\d{2}/);
    expect(src).not.toContain("<pre>\n");
  });
  test("lines are in time order with well-formed timestamps", () => {
    for (const e of systemLog)
      expect(e.at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    const times = systemLog.map((e) => e.at);
    expect([...times].sort()).toEqual(times);
    expect(systemLog.length).toBeGreaterThanOrEqual(15);
  });
  test("lines on the key night come from canon times", () => {
    const night = systemLog.filter(
      (e) => e.at >= "2026-02-06T22:00" && e.at < "2026-02-07T04:00",
    );
    const canonTimes = Object.values(canon.dates).map((d) => d.slice(0, 16));
    for (const e of night)
      expect(canonTimes).toContain(e.at.slice(0, 16));
    expect(systemLog.map((e) => e.at)).toContain(
      canon.dates.afterglowInstalled,
    );
  });
  test("nothing shows before the viewer opens", () => {
    for (let chapter = 0; chapter < opensAt; chapter++)
      expect(systemLogEntries(viewAt(chapter))).toEqual([]);
    expect(systemLogEntries(viewAt(opensAt)).length).toBe(
      systemLog.filter((e) => e.chapter <= opensAt).length,
    );
  });
  test("no line is scheduled before the viewer opens", () => {
    for (const e of systemLog) expect(e.chapter).toBeGreaterThanOrEqual(opensAt);
  });
  test("lines follow the chapter they are scheduled for", () => {
    for (let chapter = opensAt; chapter <= 7; chapter++) {
      const shown = systemLogEntries(viewAt(chapter));
      for (const e of shown) expect(e.chapter).toBeLessThanOrEqual(chapter);
    }
  });
  test("the log closes again when the viewer is locked", () => {
    expect(systemLogEntries(viewAt(6, 0))).toEqual([]);
  });
});

describe("System Log filter", () => {
  test("matches text and timestamps, ignoring case", () => {
    const boot = filterSystemLog(systemLog, "BOOT");
    expect(boot.length).toBeGreaterThan(1);
    for (const e of boot) expect(systemLogLine(e).toLowerCase()).toContain("boot");
    const day = filterSystemLog(systemLog, "2026-01-21");
    expect(day.length).toBe(2);
  });
  test("several words must all match", () => {
    const both = filterSystemLog(systemLog, "update 2026");
    for (const e of both) {
      expect(systemLogLine(e)).toContain("update");
      expect(systemLogLine(e)).toContain("2026");
    }
    expect(both.length).toBeLessThan(filterSystemLog(systemLog, "update").length);
  });
  test("an empty filter shows everything; no match shows nothing", () => {
    expect(filterSystemLog(systemLog, "  ")).toHaveLength(systemLog.length);
    expect(filterSystemLog(systemLog, "zzzz-no-such-line")).toEqual([]);
  });
  test("renders a labelled filter box, a count and an empty state", () => {
    const all = renderToStaticMarkup(
      createElement(SystemLog, { entries: systemLog }),
    );
    expect(all).toContain('aria-label="Filter system log"');
    expect(all).toContain(`${systemLog.length} of ${systemLog.length} lines`);
    const none = renderToStaticMarkup(
      createElement(SystemLog, {
        entries: systemLog,
        initialFilter: "zzzz-no-such-line",
      }),
    );
    expect(none).toContain(`0 of ${systemLog.length} lines`);
    expect(none).toContain("No lines match the filter.");
    expect(none).toContain("Clear filter");
  });
});
