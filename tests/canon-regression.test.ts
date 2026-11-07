// Roadmap 4.2: every player-visible string agrees with src/content/canon.ts.
// The corpus is every string exported by every content module plus every
// line of every other source file under src/ (UI text written in place).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { canon } from "../src/content/canon";
import {
  canonicalNightTimes,
  collectStrings,
  CorpusEntry,
  scanCorpus,
} from "./canon-scan";

const root = join(__dirname, "..");
const contentModules = import.meta.glob<Record<string, unknown>>(
  ["../src/content/**/*.ts", "!../src/content/canon.ts"],
  { eager: true },
);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "content" ? [] : sourceFiles(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
}

function buildCorpus(): CorpusEntry[] {
  const corpus: CorpusEntry[] = [];
  for (const [file, mod] of Object.entries(contentModules))
    collectStrings(file.replace("../", ""), mod, corpus);
  for (const file of sourceFiles(join(root, "src"))) {
    const name = relative(root, file).replace(/\\/g, "/");
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (!/^\s*(\/\/|\*|\/\*)/.test(line))
          corpus.push({ source: `${name}:${i + 1}`, text: line });
      });
  }
  return corpus;
}

const corpus = buildCorpus();
const report = (conflicts: ReturnType<typeof scanCorpus>) =>
  conflicts
    .map((c) => `${c.rule} at ${c.source}: found "${c.found}", canon ${c.expected}`)
    .join("\n");

/** Replace the first occurrence of `from` in one corpus entry with `to`. */
function mutate(entry: CorpusEntry, from: string | RegExp, to: string) {
  return { ...entry, text: entry.text.replace(from, to) };
}

describe("canon regression (4.2)", () => {
  it("reads a large corpus from every content module and the UI source", () => {
    expect(Object.keys(contentModules).length).toBeGreaterThanOrEqual(30);
    expect(corpus.length).toBeGreaterThan(9000);
  });

  it("no string contradicts a canonical time, date, name or identifier", () => {
    const conflicts = scanCorpus(corpus);
    expect(conflicts, report(conflicts)).toEqual([]);
  });

  it("catches a deliberately wrong time for every canonical event on the night", () => {
    let events = 0;
    for (const [event, time] of canonicalNightTimes) {
      const h = Number(time.slice(0, 2));
      const m = time.slice(3);
      // Shift the minute by 7: never another canonical or supporting time.
      const wrongMinute = String((Number(m) + 7) % 60).padStart(2, "0");
      const iso = new RegExp(`T${time}`);
      const clock = new RegExp(`(?<![\\d:])0?${h}:${m}(?!\\d)`);
      const wrong = corpus
        .filter((e) => iso.test(e.text) || clock.test(e.text))
        .map((e) =>
          iso.test(e.text)
            ? mutate(e, iso, `T${time.slice(0, 3)}${wrongMinute}`)
            : mutate(e, clock, `${h}:${wrongMinute}`),
        );
      if (!wrong.length) continue;
      events++;
      // At least one real mention of this time is caught once it is wrong.
      const caught = wrong.filter((e) => scanCorpus([e]).length > 0);
      expect(caught.length, `${event} ${time}`).toBeGreaterThan(0);
    }
    expect(events).toBe(canonicalNightTimes.size);
  });

  it("catches a wrong time written into new text about the night", () => {
    const fake = (text: string) => scanCorpus([{ source: "fixture", text }]);
    const unlock = canonicalNightTimes.get("unlock")!;
    expect(fake(`Feb 7 ${unlock} AM Unlocked — Desktop App.`)).toEqual([]);
    expect(fake("Feb 7 01:22 AM Unlocked — Desktop App.").length).toBe(2);
    expect(fake("The doorbell saved a frame at 1:19 AM.")[0].rule).toBe(
      "night-event:doorbell",
    );
    expect(fake("2026-02-07T01:44:00")[0].rule).toBe("night-timestamp");
    // Daytime and ranges are not claims about the night.
    expect(fake("Feb 7 lunch at 1:22 PM, voicemail check 1:00–1:40.")).toEqual(
      [],
    );
  });

  it("catches wrong dates, names, episode details and identifiers", () => {
    const fake = (text: string) =>
      scanCorpus([{ source: "fixture", text }]).map((c) => c.rule);
    const [first, last] = canon.names.wren.split(" ");
    const [, otherLast] = canon.names.tess.split(" ");
    expect(fake(`${first} ${otherLast} said hello.`)).toContain("name-pair");
    expect(fake(`${first} ${last.slice(0, -2)}${last.slice(-1)} wrote back.`)).toContain(
      "name-spelling",
    );
    expect(fake(`${canon.names.wren} wrote back.`)).toEqual([]);
    const ep = canon.episodes[2];
    expect(fake(`Ep 3 — ${ep.title}`)).toEqual([]);
    expect(fake(`Ep 4 — ${ep.title}`)).toContain("episode-title");
    expect(fake(`3. ${ep.title} — 2025-10-08`)).toContain("episode-date");
    expect(fake(`Episode 9 was scheduled for February 11.`)).toContain(
      "episode-date",
    );
    expect(fake(`Logged on WREN-MBQ as EXEC-0420.`)).toEqual([
      "executor-id",
      "device",
    ]);
    expect(fake(`Day ${canon.soberDays + 1}`)).toContain("day-count");
    const ruling = canon.dates.ruling.slice(0, 10);
    const [y, mo, d] = ruling.split("-").map(Number);
    const month = new Date(Date.UTC(y, mo - 1, d)).toLocaleString("en-US", {
      month: "long",
      timeZone: "UTC",
    });
    expect(fake(`The ruling came on ${month} ${d}, ${y}.`)).toEqual([]);
    expect(fake(`The ruling came on ${month} ${d + 1}, ${y}.`)).toContain(
      "event-date:ruling",
    );
  });
});
