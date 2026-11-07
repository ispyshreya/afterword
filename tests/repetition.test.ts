import { describe, expect, test } from "vitest";
import { createHash } from "node:crypto";
import baseline from "./fixtures/session-7-preservation.json";
import { content, visibleContent } from "../src/content";
import { photos } from "../src/content/photos";
import { calendar, sharedCalendar } from "../src/content/calendar";
import {
  health,
  healthDayItem,
  ordinaryHealthDay,
} from "../src/content/health";
import { canon } from "../src/content/canon";
import { photoArt } from "../src/content/media";
import {
  PHOTO_SCENES,
  paintPhoto,
} from "../src/engine/procedural/photoPainter";
import { seededRandom } from "../src/engine/procedural/random";
import { sizeOf } from "../src/content/filesystem";
import { weekday } from "../src/content/dates";
import { paintScene } from "../src/engine/procedural/Scene";

const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
const ordinary = photos.filter((p) => /^photo_\d+$/.test(p.id));
const normalize = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");

describe("camera-roll quality (AW-015, AW-048)", () => {
  test("photo sizes agree across metadata and file properties", () => {
    for (const photo of ordinary) {
      expect(sizeOf(photo, "image")).toBe(
        Number.parseInt(photo.meta!["File size"]) * 1024,
      );
      expect(sizeOf(photo, "image")).toBeGreaterThan(0);
    }
  });
  test("the established collection and every existing photograph remain accessible", () => {
    expect(photos).toHaveLength(140);
    expect(ordinary).toHaveLength(137);
    expect(photos.map((p) => p.id)).toEqual(baseline.photoIds);
    const available = new Set(
      visibleContent("Snapshots", 7, []).map((p) => p.id),
    );
    expect(photos.every((p) => available.has(p.id))).toBe(true);
  });
  test("at least 95 percent of captions are unique without numeric padding", () => {
    const captions = photos.map((p) =>
      normalize(p.body).replace(/\b\d+\b/g, "#"),
    );
    expect(new Set(captions).size / photos.length).toBeGreaterThanOrEqual(0.95);
    expect(ordinary.every((p) => p.body.trim().length > 0)).toBe(true);
    expect(
      ordinary.every((p) => !p.evidenceId && !p.event && p.chapter === 0),
    ).toBe(true);
  });
  test("every requested scene has multiple photographs and a real painter", () => {
    expect(PHOTO_SCENES.length).toBeGreaterThanOrEqual(10);
    for (const scene of PHOTO_SCENES)
      expect(
        ordinary.filter((p) => p.scene === scene).length,
      ).toBeGreaterThanOrEqual(6);
    const screens = ordinary.filter((p) => p.folder === "Screenshots");
    expect(screens.length).toBeGreaterThanOrEqual(8);
    expect(new Set(screens.map((p) => p.sceneVariant)).size).toBe(
      screens.length,
    );
    expect(screens.every((p) => photoArt(p).variant === p.sceneVariant)).toBe(
      true,
    );
  });
  test("metadata has varied capture information and plausible lighting", () => {
    expect(
      new Set(ordinary.map((p) => p.meta?.Camera)).size,
    ).toBeGreaterThanOrEqual(3);
    expect(new Set(ordinary.map((p) => p.meta?.Time)).size).toBeGreaterThan(
      100,
    );
    expect(
      new Set(ordinary.map((p) => p.meta?.["File size"])).size,
    ).toBeGreaterThan(100);
    expect(
      new Set(ordinary.map((p) => p.meta?.Dimensions)).size,
    ).toBeGreaterThanOrEqual(3);
    for (const p of ordinary) {
      expect(p.meta?.Date).toBe(p.date);
      expect(p.meta?.Album).toBe(p.folder);
      expect(p.meta?.GPS).not.toBe(canon.gps);
      if (
        [
          "apartment",
          "coffee",
          "karaoke",
          "mic",
          "food",
          "cat",
          "screenshot",
        ].includes(p.scene!)
      )
        expect(p.meta?.GPS).toBeUndefined();
      const hour = Number(p.meta?.Time?.slice(0, 2));
      if (p.scene === "night") expect(hour).toBeGreaterThanOrEqual(21);
      if (p.scene === "sunset") expect(hour).toBeGreaterThanOrEqual(18);
      if (p.scene === "cat") expect(p.date < "2023-10-01").toBe(true);
      else expect(p.date >= "2025-06-01" && p.date < "2026-02-01").toBe(true);
    }
  });
});

describe("calendar variety (AW-018)", () => {
  test("the calendar retains its size with at least ninety distinct titles", () => {
    expect(calendar).toHaveLength(120);
    expect(sharedCalendar).toHaveLength(14);
    expect(
      new Set(calendar.map((e) => normalize(e.title))).size,
    ).toBeGreaterThanOrEqual(90);
    expect(new Set(calendar.map((e) => e.id)).size).toBe(calendar.length);
  });
  test("ordinary titles have a repetition budget and recurring entries are explicit", () => {
    const counts = new Map<string, number>();
    for (const event of [...calendar, ...sharedCalendar]) {
      if (event.schedule?.recurring) {
        expect(event.schedule.category).toBe("recovery");
        expect([2, 4]).toContain(weekday(event.date));
      } else
        counts.set(
          normalize(event.title),
          (counts.get(normalize(event.title)) || 0) + 1,
        );
    }
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(6);
  });
  test("appointments have natural durations without overlapping the same person's schedule", () => {
    const timed = calendar.filter((e) => e.schedule);
    const start = (e: (typeof timed)[number]) =>
      Number(e.schedule!.start.slice(0, 2)) * 60 +
      Number(e.schedule!.start.slice(3));
    for (const a of timed) {
      expect(a.schedule!.durationMinutes).toBeGreaterThanOrEqual(20);
      expect(start(a) + a.schedule!.durationMinutes).toBeLessThanOrEqual(1440);
      for (const b of timed)
        if (a.id !== b.id && a.date === b.date)
          expect(
            start(a) + a.schedule!.durationMinutes <= start(b) ||
              start(b) + b.schedule!.durationMinutes <= start(a),
          ).toBe(true);
    }
    expect(
      new Set(timed.map((e) => e.schedule!.category)).size,
    ).toBeGreaterThanOrEqual(12);
    const dates = calendar
      .filter((e) => e.id.startsWith("event_") && e.schedule)
      .map((e) => e.date);
    expect(new Set(dates.map((d) => d.slice(0, 7))).size).toBe(9);
  });
});

describe("ordinary health variation", () => {
  const days = health.filter((d) => d.activity);
  test("heart-rate and sleep curves are distinct, deterministic and within display bounds", () => {
    expect(days).toHaveLength(67);
    expect(new Set(days.map((d) => digest(d.heartRate))).size).toBe(
      days.length,
    );
    expect(new Set(days.map((d) => digest(d.sleepStages))).size).toBe(
      days.length,
    );
    for (const day of days) {
      expect(ordinaryHealthDay(day.date)).toEqual(day);
      expect(day.heartRate).toHaveLength(24);
      expect(day.heartRate.every((p) => p.bpm >= 40 && p.bpm <= 120)).toBe(
        true,
      );
      expect(day.sleepMinutes).toBeGreaterThanOrEqual(300);
      expect(day.sleepMinutes).toBeLessThanOrEqual(540);
      expect(day.sleepStages.filter((s) => s !== "Awake").length * 5).toBe(
        day.sleepMinutes,
      );
      expect(day.sleepEnd! - day.sleepStart!).toBe(day.sleepStages.length * 5);
      expect(new Set(day.sleepStages).size).toBe(4);
      expect(healthDayItem(day.date)?.body).toContain(day.deepSleep);
    }
  });
  test("weekends, active days and interrupted nights have meaningful variation", () => {
    const weekends = days.filter((d) => [0, 6].includes(weekday(d.date))),
      weekdays = days.filter((d) => ![0, 6].includes(weekday(d.date)));
    const averageBed = (values: typeof days) =>
      values.reduce((sum, d) => sum + d.sleepStart!, 0) / values.length;
    expect(averageBed(weekends) - averageBed(weekdays)).toBeGreaterThan(30);
    expect(new Set(days.map((d) => d.activity)).size).toBe(3);
    expect(
      days.some((d) => d.sleepStages.filter((s) => s === "Awake").length >= 5),
    ).toBe(true);
    expect(days.some((d) => d.steps > 10000)).toBe(true);
    expect(days.some((d) => d.steps < 4000)).toBe(true);
  });
});

describe("protected content preservation", () => {
  test("canonical data and authored evidence are byte-equivalent to the verified baseline", () => {
    expect(digest(canon)).toBe(baseline.canon);
    expect(digest(content.filter((i) => i.evidenceId))).toBe(baseline.evidence);
    expect(digest(photos.slice(137))).toBe(baseline.specialPhotos);
    expect(digest(sharedCalendar)).toBe(baseline.sharedCalendar);
    expect(digest(calendar.find((e) => e.id === "event_ep9_release"))).toBe(
      baseline.release,
    );
  });
  test("protected health records, samples and day sheets remain exactly unchanged", () => {
    expect(digest([health[13], health[68]])).toBe(baseline.health);
    expect(
      digest([healthDayItem(health[13].date), healthDayItem(health[68].date)]),
    ).toBe(baseline.healthSheets);
  });
});

describe("procedural determinism", () => {
  test("ordinary photos opt in without changing shared app scene defaults", () => {
    expect(ordinary.every((p) => photoArt(p).variant)).toBe(true);
    expect(
      photos.slice(137).every((p) => photoArt(p).variant === undefined),
    ).toBe(true);
    const draw = (variant?: string) => {
      const commands: unknown[] = [];
      const target = {
        fillStyle: "",
        imageSmoothingEnabled: true,
        fillRect(...args: number[]) {
          commands.push([this.fillStyle, ...args]);
        },
        fillText(...args: unknown[]) {
          commands.push(args);
        },
        save() {},
        restore() {},
        translate() {},
        scale() {},
      };
      paintScene(
        target as unknown as CanvasRenderingContext2D,
        "rain",
        "sample",
        variant,
      );
      return digest(commands);
    };
    expect(draw()).not.toBe(draw("photo"));
    expect(draw()).toBe(draw());
  });
  test("seeded random streams reproduce without sharing state", () => {
    const sequence = (seed: string) => {
      const next = seededRandom(seed);
      return Array.from({ length: 40 }, next);
    };
    expect(sequence("camera-a")).toEqual(sequence("camera-a"));
    expect(sequence("camera-a")).not.toEqual(sequence("camera-b"));
  });
  test("scene drawing is reproducible and categories produce distinct compositions", () => {
    const draw = (scene: string) => {
      const commands: unknown[] = [];
      const target = {
        fillStyle: "",
        font: "",
        imageSmoothingEnabled: true,
        fillRect(...args: number[]) {
          commands.push([this.fillStyle, ...args]);
        },
        fillText(...args: unknown[]) {
          commands.push([this.fillStyle, this.font, ...args]);
        },
        save() {},
        restore() {},
        translate(...args: number[]) {
          commands.push(args);
        },
        scale(...args: number[]) {
          commands.push(args);
        },
      };
      expect(
        paintPhoto(
          target as unknown as CanvasRenderingContext2D,
          scene,
          "sample",
          "recipe",
        ),
      ).toBe(true);
      return digest(commands);
    };
    expect(new Set(PHOTO_SCENES.map(draw)).size).toBe(PHOTO_SCENES.length);
    for (const scene of PHOTO_SCENES) expect(draw(scene)).toBe(draw(scene));
  });
});
