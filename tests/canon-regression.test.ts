// Roadmap 4.2: every player-visible string agrees with src/content/canon.ts.
// The corpus is every string exported by every content module plus every
// line of every other source file under src/ (UI text written in place).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { canon } from "../src/content/canon";
import {
  datedEventWords,
  nightEventWords,
  supportingNightTimes,
} from "../src/content/canonChecks";
import {
  canonicalNightTimes,
  collectStrings,
  CorpusEntry,
  scanCorpus,
} from "./canon-scan";

const root = join(__dirname, "..");
const contentModules = import.meta.glob<Record<string, unknown>>(
  ["../src/content/**/*.ts", "!../src/content/canon.ts", "!../src/content/canonChecks.ts"],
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
    // Fixtures are built from the content tables at run time, so this file
    // carries no story wording of its own.
    const fake = (text: string) => scanCorpus([{ source: "fixture", text }]);
    const [event, word] = Object.entries(nightEventWords)
      .map(([k, re]) => {
        const sample = re!.source
          .split("|")
          .map((w) => w.replace(/\\b|[?()\\]/g, ""))
          .find((w) => /^[a-z ]+$/i.test(w) && re!.test(w));
        return [k, sample] as const;
      })
      .find(([k, w]) => w && canonicalNightTimes.has(k as never))!;
    const time = canonicalNightTimes.get(event as never)!;
    const iso = canon.dates[event as keyof typeof canon.dates];
    const day = new Date(iso.slice(0, 10) + "T12:00:00Z");
    const label = `${day.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${day.getUTCDate()}`;
    const shift = (t: string, by: number) => {
      const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + by;
      return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    };
    // A wrong time: the nearest later minute that no canon event or
    // supporting detail uses.
    const taken = new Set([...canonicalNightTimes.values(), ...supportingNightTimes]);
    let offset = 3;
    while (taken.has(shift(time, offset))) offset++;
    const wrong = shift(time, offset);
    expect(fake(`${label} ${time} AM ${word}.`)).toEqual([]);
    expect(fake(`${label} ${wrong} AM ${word}.`).length).toBe(2);
    expect(fake(`${word} at ${wrong} AM.`)[0].rule).toBe(
      `night-event:${event}`,
    );
    expect(fake(`${iso.slice(0, 10)}T${wrong}:00`)[0].rule).toBe(
      "night-timestamp",
    );
    // Daytime and ranges are not claims about the night.
    expect(fake(`${label} lunch at 1:22 PM, a call 1:00–1:40.`)).toEqual([]);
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
    // A dated event and a word that names it, read from the content table.
    const [dated, re] = Object.entries(datedEventWords)[0];
    const word = re!.source
      .split("|")
      .map((w) => w.replace(/\\b|[?():]/g, ""))
      .find((w) => /^[a-z ]+$/i.test(w) && re!.test(w))!;
    const when = canon.dates[dated as keyof typeof canon.dates].slice(0, 10);
    const [y, mo, d] = when.split("-").map(Number);
    const month = new Date(Date.UTC(y, mo - 1, d)).toLocaleString("en-US", {
      month: "long",
      timeZone: "UTC",
    });
    expect(fake(`It was ${word} on ${month} ${d}, ${y}.`)).toEqual([]);
    expect(fake(`It was ${word} on ${month} ${(d % 27) + 1}, ${y}.`)).toContain(
      `event-date:${dated}`,
    );
  });
});
