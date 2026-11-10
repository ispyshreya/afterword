// Time-zone independence (roadmap 1.7, AW-008). CI runs this file under
// several TZ values; every assertion must hold in all of them.
import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { dateFingerprint } from "../scripts/date-fingerprint";
import { content } from "../src/content";
import { health, healthByDate } from "../src/content/health";
import { lockEvents, hearthLog } from "../src/content/smarthome";
import { browserHistory } from "../src/content/browser";
import { chatClock } from "../src/content/pins";
import {
  addDays,
  addSeconds,
  clockLabel,
  dateRange,
  daysInMonth,
  weekday,
  weekdayLabel,
} from "../src/content/dates";
import { canon } from "../src/content/canon";
import { PULSE_FINAL_DAY, pulseSheet } from "../src/content/visibility";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? sourceFiles(path)
      : /\.(ts|tsx)$/.test(name)
        ? [path]
        : [];
  });
}

describe(`dates are zone-independent (running in ${zone})`, () => {
  test("no source builds a date from local time and reads it back in UTC", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles("src")) {
      if (file.replace(/\\/g, "/").endsWith("content/dates.ts")) continue;
      const text = readFileSync(file, "utf8");
      const patterns = [
        /toISOString\(\)\s*\.slice\(\s*0\s*,\s*10\s*\)/,
        // A wall-clock literal without a zone handed to Date.
        /new Date\(\s*["'`][0-9-]+T[0-9:]+["'`]\s*\)/,
        /\+\s*["'`]T\d\d:\d\d(:\d\d)?["'`]\s*\)/,
        /\.(setDate|getDate|getDay|getHours)\(/,
      ];
      for (const p of patterns)
        if (p.test(text)) offenders.push(`${file}: ${p.source}`);
    }
    expect(offenders).toEqual([]);
  });

  test("date helpers", () => {
    expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2025-11-02", 1)).toBe("2025-11-03");
    expect(addDays("2026-02-07", -69)).toBe("2025-11-30");
    expect(addSeconds("2026-03-23T09:00:00", 3600 * 15 + 61)).toBe(
      "2026-03-24T00:01:01",
    );
    expect(weekday("2026-03-23")).toBe(1);
    expect(weekdayLabel("2026-02-07T01:30:00")).toBe("SAT");
    expect(daysInMonth("2024-02")).toBe(29);
    expect(daysInMonth("2026-02")).toBe(28);
    expect(clockLabel("2026-02-07T00:05:00")).toBe("12:05 AM");
    expect(clockLabel("2026-02-07T13:30:00")).toBe("1:30 PM");
    expect(dateRange("2026-02-27", "2026-03-02")).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
  });

  test("health records cover every day up to the final night", () => {
    expect(health[0].date).toBe("2025-12-01");
    expect(health[health.length - 1].date).toBe(PULSE_FINAL_DAY);
    for (let i = 1; i < health.length; i++)
      expect(health[i].date).toBe(addDays(health[i - 1].date, 1));
    expect(healthByDate[PULSE_FINAL_DAY]).toBeTruthy();
    expect(healthByDate[canon.dates.heartZero.slice(0, 10)]).toBeTruthy();
    expect(pulseSheet(PULSE_FINAL_DAY, { chapter: 7 })).not.toBeNull();
  });

  test("weekly calendar events fall on their weekdays", () => {
    const meetings = content.filter((i) => i.id.startsWith("meeting_"));
    expect(meetings.length).toBeGreaterThanOrEqual(15);
    for (const m of meetings) {
      expect(m.id).toBe("meeting_" + m.date);
      expect([2, 4]).toContain(weekday(m.date));
    }
  });

  test("daily device logs start on their first day", () => {
    expect(lockEvents[0].date).toBe("2026-01-24T18:15:00");
    expect(
      hearthLog.every((i) => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(i.date)),
    ).toBe(true);
    expect(browserHistory[0].date).toBe("2025-06-02T08:14:00");
  });

  test("in-game clock starts at the canonical moment", () => {
    expect(chatClock(0)).toBe(clockLabel(canon.dates.present));
    expect(chatClock(0)).toBe("9:00 AM");
  });

  test("content date fingerprint is the same in every zone", () => {
    const here = dateFingerprint();
    for (const tz of ["UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
      const child = spawnSync(
        process.execPath,
        [
          join("node_modules", "tsx", "dist", "cli.mjs"),
          "scripts/date-fingerprint.ts",
        ],
        { env: { ...process.env, TZ: tz }, encoding: "utf8" },
      );
      expect(child.status, child.stderr).toBe(0);
      expect(child.stdout.trim(), tz).toBe(here);
    }
  }, 60000);
});
