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
import { emails } from "../src/content/emails";
import { messages } from "../src/content/messages";
import { mailThreads } from "../src/content/mailThreads";
import { relayThreads } from "../src/content/relayThreads";
import { notes } from "../src/content/library";
import { browserHistory } from "../src/content/browser";
import { reservedVocabulary } from "./reserved-vocabulary";
import {
  REWORDED_PIECE,
  REWORDED_VOICEMAIL,
  reworded,
} from "./round15-rewording";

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
  test("the kept collection is a subset of the established one and every photograph is accessible", () => {
    // Round 14 content cut: 11 ordinary photographs around the clues plus
    // the three special ones. Kept photographs keep their ids and order.
    expect(photos).toHaveLength(14);
    expect(ordinary).toHaveLength(11);
    const ids = photos.map((p) => p.id);
    expect(baseline.photoIds.filter((id) => ids.includes(id))).toEqual(ids);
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
  test("every scene keeps a real painter and the kept photographs vary", () => {
    expect(PHOTO_SCENES.length).toBeGreaterThanOrEqual(10);
    for (const p of ordinary) expect(PHOTO_SCENES).toContain(p.scene);
    expect(new Set(ordinary.map((p) => p.scene)).size).toBeGreaterThanOrEqual(
      6,
    );
    // No scene dominates the small roll.
    for (const scene of PHOTO_SCENES)
      expect(
        ordinary.filter((p) => p.scene === scene).length,
      ).toBeLessThanOrEqual(3);
    expect(ordinary.every((p) => photoArt(p).variant)).toBe(true);
  });
  test("metadata has varied capture information and plausible lighting", () => {
    expect(
      new Set(ordinary.map((p) => p.meta?.Camera)).size,
    ).toBeGreaterThanOrEqual(3);
    expect(new Set(ordinary.map((p) => p.meta?.Time)).size).toBe(
      ordinary.length,
    );
    expect(new Set(ordinary.map((p) => p.meta?.["File size"])).size).toBe(
      ordinary.length,
    );
    expect(
      new Set(ordinary.map((p) => p.meta?.Dimensions)).size,
    ).toBeGreaterThanOrEqual(2);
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
  test("the cut calendar keeps its shared layer and never repeats a title", () => {
    expect(calendar).toHaveLength(31);
    expect(sharedCalendar).toHaveLength(14);
    expect(new Set(calendar.map((e) => normalize(e.title))).size).toBe(
      calendar.length,
    );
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
    ).toBeGreaterThanOrEqual(8);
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

/** Evidence with the Round 15 owner-requested rewording undone. */
const evidenceBeforeRound15 = () =>
  content
    .filter((i) => i.evidenceId)
    .map((i) => {
      const change = reworded[i.id];
      if (!change) return i;
      expect(i.body, i.id).toContain(change[1]);
      return { ...i, body: i.body.replace(change[1], change[0]) };
    });

describe("protected content preservation", () => {
  test("canonical data and authored evidence are byte-equivalent to the verified baseline", () => {
    expect(digest(canon)).toBe(baseline.canon);
    expect(digest(evidenceBeforeRound15())).toBe(baseline.evidence);
    expect(digest(photos.filter((p) => !/^photo_\d+$/.test(p.id)))).toBe(
      baseline.specialPhotos,
    );
    expect(digest(sharedCalendar)).toBe(baseline.sharedCalendar);
    expect(digest(calendar.find((e) => e.id === "event_ep9_release"))).toBe(
      baseline.release,
    );
  });
  test("the owner-requested Round 15 rewordings touched only one line each of two canon texts", () => {
    const { readme, voicemail } = canon.texts;
    expect(readme).toContain(REWORDED_PIECE[1]);
    expect(voicemail).toContain(REWORDED_VOICEMAIL[1]);
    const before = {
      ...canon,
      texts: {
        ...canon.texts,
        readme: readme.replace(REWORDED_PIECE[1], REWORDED_PIECE[0]),
        voicemail: voicemail.replace(
          REWORDED_VOICEMAIL[1],
          REWORDED_VOICEMAIL[0],
        ),
      },
    };
    expect(digest(before)).toBe(baseline.canonBeforeRound15);
  });
  test("the owner-approved edits touched only their two fields", () => {
    const edited: Record<string, "body" | "title"> = {
      E_MARCUS_WESTCOAST: "body",
      E_PORT_ELLERY_IP: "title",
    };
    const rest = evidenceBeforeRound15().map((i) => (edited[i.id] ? { ...i, [edited[i.id]]: "" } : i));
    expect(digest(rest)).toBe(baseline.evidenceOutsideOwnerEdits);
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

describe("correspondence and browsing variety (AW-016, AW-017)", () => {
  const ordinaryIn = (app: string) =>
    content.filter((c) => c.app === app && !c.evidenceId);
  const minuteOf = (date: string) => /T\d\d:(\d\d)/.exec(date)?.[1];
  const words = (s: string) =>
    (s.match(/[A-Za-z0-9’'][A-Za-z0-9’'.-]*/g) || []).length;

  test("no text message or email body appears more than once", () => {
    for (const app of ["Relay", "Postbox"]) {
      const seen = new Map<string, number>();
      for (const item of content.filter((c) => c.app === app)) {
        const key = normalize(item.body);
        seen.set(key, (seen.get(key) || 0) + 1);
      }
      const repeated = [...seen].filter(([, n]) => n > 1);
      expect(repeated.length, app).toBe(0);
    }
  });
  test("every ordinary message and email carries its own time of day", () => {
    const dated = [...ordinaryIn("Relay"), ...emails];
    expect(dated.every((c) => minuteOf(c.date) !== undefined)).toBe(true);
    const counts = new Map<string, number>();
    for (const c of dated)
      counts.set(minuteOf(c.date)!, (counts.get(minuteOf(c.date)!) || 0) + 1);
    // Not dominated by any single minute value, and spread across the hour.
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(4);
    expect(counts.size).toBeGreaterThanOrEqual(30);
    const hours = new Set(dated.map((c) => c.date.slice(11, 13)));
    expect(hours.size).toBeGreaterThanOrEqual(12);
    // Replies are not spaced on a fixed clock: no single gap between
    // consecutive texts accounts for half of a thread's gaps (threads with
    // at least four gaps; the cut left some threads a single exchange).
    for (const thread of Object.keys(relayThreads)) {
      const gaps = new Map<number, number>();
      const times = messages
        .filter((m) => m.folder === thread)
        .map((m) => Date.parse(m.date + "Z"));
      for (let i = 1; i < times.length; i++)
        gaps.set(
          times[i] - times[i - 1],
          (gaps.get(times[i] - times[i - 1]) || 0) + 1,
        );
      if (times.length - 1 < 4) continue;
      expect(gaps.size, thread).toBeGreaterThanOrEqual(3);
      expect(
        Math.max(...gaps.values()) / (times.length - 1),
        thread,
      ).toBeLessThan(0.5);
    }
  });
  test("mail threads vary in length, sender and folder", () => {
    const lengths = mailThreads.map((t) => t.mail.length);
    expect(Math.min(...lengths)).toBe(1);
    expect(Math.max(...lengths)).toBe(3);
    expect(new Set(lengths).size).toBe(3);
    expect(new Set(mailThreads.map((t) => t.with)).size).toBeGreaterThanOrEqual(
      10,
    );
    const postbox = ordinaryIn("Postbox");
    // Every folder keeps ordinary mail, so none holds only a clue.
    for (const folder of [
      "Inbox",
      "Sent",
      "Drafts",
      "Junk",
      "Archive",
      "Rules",
    ])
      expect(
        postbox.filter((m) => m.folder === folder).length,
        folder,
      ).toBeGreaterThanOrEqual(2);
    // Wren writes like herself: contractions in nearly every reply.
    const replies = mailThreads.flatMap((t) =>
      t.mail.filter(([, who]) => who === "W").map(([, , body]) => body),
    );
    const casual = replies.filter((b) =>
      /\b\w+['’](s|t|re|ll|ve|m|d)\b/i.test(b),
    );
    expect(casual.length / replies.length).toBeGreaterThan(0.7);
  });
  test("notes and browsing history are distinct and kept to the cut", () => {
    expect(notes.length).toBe(20);
    expect(new Set(notes.map((n) => normalize(n.title))).size).toBe(
      notes.length,
    );
    expect(browserHistory.length).toBe(36);
    expect(new Set(browserHistory.map((v) => v.url)).size).toBe(
      browserHistory.length,
    );
    expect(new Set(browserHistory.map((v) => v.date)).size).toBe(
      browserHistory.length,
    );
    const pages = new Set(content.map((c) => c.id));
    for (const visit of browserHistory) {
      expect(visit.date.slice(0, 10) <= "2026-02-06", visit.id).toBe(true);
      if (visit.contentId) expect(pages.has(visit.contentId)).toBe(true);
      // An address with no cached page can never be gated, so it must not
      // name anyone the player has not met.
      else
        for (const key of [
          "owen",
          "callie",
          "reyes",
          "voss",
          "kessler",
          "dunleavy",
          "priya",
        ] as const)
          for (const part of canon.names[key].toLowerCase().split(" "))
            if (!["marcus", "eli"].includes(part))
              expect(visit.url.toLowerCase(), visit.id).not.toContain(part);
    }
  });
  test("ordinary content avoids reserved clue vocabulary", () => {
    const reserved = reservedVocabulary;
    // Authored research notes and saved pages that predate the everyday
    // archive and are part of the investigation by design.
    const research = new Set([
      "note_12",
      "note_13",
      "note_15",
      "note_16",
      "note_18",
      "note_21",
      "note_24",
      "web_lowtide",
      "web_town",
      "web_2009",
      "web_voss",
      "web_team",
      "web_hearth",
      "web_meddrop",
      "web_forum",
      "web_union",
    ]);
    const everyday = ["Relay", "Postbox", "Notes", "Driftwood"]
      .flatMap(ordinaryIn)
      .filter((c) => !research.has(c.id));
    expect(everyday.length).toBeGreaterThan(70);
    for (const c of everyday) expect(c.body, c.id).not.toMatch(reserved);
    // The source threads themselves, including subjects and correspondents.
    for (const t of mailThreads)
      for (const [, , body] of t.mail)
        expect(`${t.subject}\n${t.with}\n${body}`, t.subject).not.toMatch(
          reserved,
        );
    for (const [name, bursts] of Object.entries(relayThreads))
      for (const [start, lines] of bursts)
        for (const line of lines)
          expect(line, `${name} ${start}`).not.toMatch(reserved);
    // History addresses with no saved page are plain everyday browsing.
    for (const visit of browserHistory)
      if (!visit.contentId)
        expect(visit.url.replace(/[+/_.-]/g, " "), visit.id).not.toMatch(
          reserved,
        );
  });
  test("readable ordinary-life text stays within the one-hour cut", () => {
    const unique = (app: string) => {
      const seen = new Set<string>();
      let total = 0;
      for (const c of ordinaryIn(app))
        for (const line of c.body.split("\n")) {
          const key = line.trim();
          if (key && !seen.has(key)) {
            seen.add(key);
            total += words(key);
          }
        }
      return total;
    };
    const relay = unique("Relay"),
      postbox = unique("Postbox"),
      notesWords = unique("Notes"),
      web = unique("Driftwood");
    // Enough ordinary life around each clue to read as a real laptop...
    expect(relay).toBeGreaterThan(200);
    expect(postbox).toBeGreaterThan(900);
    expect(notesWords).toBeGreaterThan(1000);
    expect(web).toBeGreaterThan(800);
    // ...and no more: before the Round 14 cut these apps held about 23,000
    // distinct words; the cut keeps them under 5,000.
    expect(relay + postbox + notesWords + web).toBeLessThan(5000);
  });
});
