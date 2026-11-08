// Canonical research paths (AW-029): every file BUILD_SPEC section 11 lists
// in the Season 2 research folder exists as a real filesystem node with
// content, and a node that another app also shows follows that app's gating.
// File names are read from the spec, so this file carries no story text.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { contentById } from "../src/content";
import { fsView, visibleFiles } from "../src/content/filesystem";
import { SEASON2_FOLDER } from "../src/content/recycle";
import { appItems, PlayerView, viewOf } from "../src/content/visibility";
import { toolsForChapter } from "../src/engine/systems/tools";
import { nodeItem } from "../src/engine/os/openFile";

const spec = readFileSync("BUILD_SPEC.md", "utf8");
const researchLine = spec
  .split("\n")
  .find((l) => /^\s*research\\\s+\S/.test(l))!;
const researchFiles = researchLine
  .replace(/^\s*research\\\s+/, "")
  .split(",")
  .map((s) => s.trim());
const RESEARCH = `${SEASON2_FOLDER}\\research`;

function viewAt(chapter: number, flags: string[] = []): PlayerView {
  return viewOf({
    chapter,
    flags,
    toolsUnlocked: toolsForChapter(chapter, []),
    deductionsSolved: [],
    lockdownAt: null,
    playtimeSeconds: 0,
    mounted: false,
    wipeSeconds: null,
  });
}

describe("canonical research paths (AW-029)", () => {
  test("the spec lists the research folder's files", () => {
    expect(researchFiles.length).toBe(3);
  });

  test("every listed research file is a real node with readable content by the last chapter", () => {
    const fs = fsView(viewAt(7, ["recovered"]));
    expect(fs.exists(RESEARCH)).toBe(true);
    const names = fs.children(RESEARCH).map((n) => n.name);
    for (const name of researchFiles) {
      expect(names, name).toContain(name);
      const node = fs.children(RESEARCH).find((n) => n.name === name)!;
      expect(node.path).toBe(`${RESEARCH}\\${name}`);
      expect(node.indexing).toBeFalsy();
      const item = contentById[node.contentRef!];
      expect(item.body.length, name).toBeGreaterThan(40);
      expect(nodeItem(node).id).toBe(item.id);
    }
  });

  test("a research file shown on another app surface appears in the folder from the same chapter", () => {
    const shared = researchFiles
      .map((name) =>
        visibleFiles(viewAt(7, ["recovered"])).find(
          (n) => n.path === `${RESEARCH}\\${name}`,
        ),
      )
      .filter((n) => n && contentById[n.contentRef!].app !== "My Files");
    expect(shared.length).toBeGreaterThan(0);
    for (const node of shared) {
      const item = contentById[node!.contentRef!];
      for (let chapter = 0; chapter <= 7; chapter++) {
        const v = viewAt(chapter, chapter >= 1 ? ["recovered"] : []);
        const onSurface = appItems(item.app, v).some((i) => i.id === item.id);
        const inFolder = visibleFiles(v).some((n) => n.path === node!.path);
        expect(inFolder, `chapter ${chapter}`).toBe(onSurface);
      }
      // Pinning the file pins the same record the other surface pins.
      expect(nodeItem(node!).evidenceId).toBe(item.evidenceId);
    }
  });
});
