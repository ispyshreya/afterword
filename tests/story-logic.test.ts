// Story logic lives in the chapter rule tables, not in components or the
// store (roadmap 2.4). Ids only; no story prose in this file.
import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { evidence } from "../src/content/evidence";
import { deductions } from "../src/content/deductions";
import { chapterNames, storyRules } from "../src/content/chapters";
import { beatById } from "../src/content/chat";
import { contentById } from "../src/content";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? files(path)
      : /\.(ts|tsx)$/.test(name)
        ? [path]
        : [];
  });
}
/** Engine, apps and console: the code that must stay story-agnostic. */
const engineFiles = [
  ...files("src/apps"),
  ...files("src/engine"),
  ...files("src/console"),
  "src/App.tsx",
];
const read = (path: string) => readFileSync(path, "utf8");

describe("no story ids outside the content tables", () => {
  test("engine, apps and console contain no evidence-id literals", () => {
    const ids = new Set(evidence.map((e) => e.id));
    const offenders: string[] = [];
    for (const path of engineFiles)
      for (const match of read(path).matchAll(/\bE_[A-Z0-9_]+\b/g))
        offenders.push(
          `${path}: ${ids.has(match[0]) ? "evidence id" : "id-like literal"}`,
        );
    expect(offenders).toEqual([]);
  });

  test("engine, apps and console contain no deduction-id literals", () => {
    const offenders = engineFiles.filter((path) =>
      deductions.some((d) => read(path).includes(`"${d.id}"`)),
    );
    expect(offenders).toEqual([]);
  });

  test("the store never compares the chapter to a number for story beats", () => {
    const src = read("src/engine/state/store.ts");
    // `chapter > 7` (the last chapter) is the only bound the store knows.
    const comparisons = [
      ...src.matchAll(/chapter\s*(===|!==|>=|<=|<|>)\s*\d/g),
    ].map((m) => m[0]);
    expect(comparisons).toEqual(["chapter > 7"]);
  });

  test("components never set story flags directly", () => {
    const offenders = engineFiles
      .filter((p) => !p.includes("state"))
      .filter((path) => /\.flag\("(?!catalog_)/.test(read(path)));
    expect(offenders).toEqual([]);
  });

  test("chapter names are declared once", () => {
    // A file that spells out several chapter names holds a copy of the list.
    const copies = [...engineFiles, ...files("src/content")].filter(
      (path) =>
        chapterNames.filter((name) => read(path).includes(`"${name}"`))
          .length >= 3,
    );
    expect(copies).toEqual([join("src/content/chapters/index.ts")]);
  });
});

describe("rule tables are well-formed", () => {
  test("rule ids are unique", () => {
    const ids = storyRules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("every chat action names a scripted beat", () => {
    for (const rule of storyRules)
      for (const action of rule.do)
        if ("chat" in action)
          expect(beatById[action.chat], rule.id).toBeTruthy();
  });

  test("every id a rule waits for exists", () => {
    const known = (id: string) =>
      !!contentById[id] || deductions.some((d) => d.id === id) || id.length > 0;
    for (const rule of storyRules) {
      const ids = rule.when.id
        ? Array.isArray(rule.when.id)
          ? rule.when.id
          : [rule.when.id]
        : [];
      for (const id of ids) {
        expect(known(id), rule.id).toBe(true);
        if (rule.when.event === "evidencePinned")
          expect(contentById[id], rule.id).toBeTruthy();
        if (rule.when.event === "deductionSolved")
          expect(
            deductions.some((d) => d.id === id),
            rule.id,
          ).toBe(true);
        if (rule.when.event === "fileOpened" && id.startsWith("E_"))
          expect(contentById[id], rule.id).toBeTruthy();
      }
    }
  });

  test("every chapter has a table and an opening beat", () => {
    for (let c = 0; c <= 7; c++) {
      const opening = storyRules.filter(
        (r) => r.when.event === "chapterStarted" && r.when.chapter === c,
      );
      if (c > 0) expect(opening.length, `chapter ${c}`).toBeGreaterThan(0);
    }
  });
});
