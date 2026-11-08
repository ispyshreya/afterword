// AW-053: Calendar Month and Week views over the same events and shared
// layer. Assertions use ids, dates and counts only.
import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import {
  CALENDAR_VIEWS,
  eventsOnDay,
  weekDays,
  weekLabel,
  weekMonth,
  weekStartOf,
  WeekStepper,
  WeekView,
  weekWithin,
} from "../src/apps/Calendar/Calendar";
import { calendar } from "../src/content/calendar";
import { weekday } from "../src/content/dates";

describe("Calendar Month and Week views", () => {
  test("offers the two views the spec names", () => {
    expect(CALENDAR_VIEWS).toEqual(["Month", "Week"]);
  });
  test("weeks start on Sunday and hold seven consecutive days", () => {
    expect(weekStartOf("2026-02-04")).toBe("2026-02-01");
    expect(weekStartOf("2026-02-01")).toBe("2026-02-01");
    expect(weekStartOf("2026-01-01")).toBe("2025-12-28");
    const days = weekDays("2025-12-28");
    expect(days).toHaveLength(7);
    expect(days[6]).toBe("2026-01-03");
    for (const d of days.slice(1)) expect(weekday(d)).not.toBe(0);
  });
  test("labels weeks inside a month, across months and across years", () => {
    expect(weekLabel("2026-02-01")).toBe("Feb 1 – 7, 2026");
    expect(weekLabel("2026-01-25")).toBe("Jan 25 – 31, 2026");
    expect(weekLabel("2025-11-30")).toBe("Nov 30 – Dec 6, 2025");
    expect(weekLabel("2025-12-28")).toBe("Dec 28, 2025 – Jan 3, 2026");
  });
  test("week navigation stays inside the calendar's months", () => {
    expect(weekWithin("2026-02-22", "2025-06", "2026-02")).toBe(true);
    expect(weekWithin("2026-03-01", "2025-06", "2026-02")).toBe(false);
    expect(weekWithin("2025-06-01", "2025-06", "2026-02")).toBe(true);
    expect(weekWithin("2025-05-25", "2025-06", "2026-02")).toBe(false);
    expect(weekMonth("2026-02-22", "2025-06", "2026-02")).toBe("2026-02");
    expect(weekMonth("2025-12-28", "2025-06", "2026-02")).toBe("2025-12");
    expect(weekMonth("2026-01-25", "2025-06", "2026-02")).toBe("2026-01");
  });
  test("a day's events come in start-time order with untimed ones last", () => {
    const withTimes = calendar.filter((e) => e.schedule);
    const date = withTimes[0].date.slice(0, 10);
    const day = eventsOnDay(calendar, date);
    expect(day.length).toBeGreaterThan(0);
    const starts = day.map((e) => e.schedule?.start ?? "99");
    expect([...starts].sort()).toEqual(starts);
  });
  test("the week view renders every day and every event in that week", () => {
    const start = weekStartOf(calendar[0].date);
    const inWeek = weekDays(start).flatMap((d) => eventsOnDay(calendar, d));
    const html = renderToStaticMarkup(
      createElement(WeekView, { start, events: calendar, onSelect: () => {} }),
    );
    expect(html.match(/class="week-day"/g)).toHaveLength(7);
    expect(html.match(/<button/g)?.length ?? 0).toBe(inWeek.length);
    expect(html).toContain('draggable="true"');
  });
  test("the week stepper is labelled and disables beyond the range", () => {
    const html = renderToStaticMarkup(
      createElement(WeekStepper, {
        value: "2026-02-22",
        min: "2025-06",
        max: "2026-02",
        onChange: () => {},
      }),
    );
    expect(html).toContain('aria-label="Previous week"');
    expect(html).toMatch(/aria-label="Next week" disabled=""/);
  });
  test("the view switch uses styled buttons, not a browser select", () => {
    const src = readFileSync("src/apps/Calendar/Calendar.tsx", "utf8");
    expect(src).toContain("aria-pressed");
    expect(src).not.toContain("<select");
  });
});
