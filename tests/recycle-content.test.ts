// Recycle Bin restoration (AW-014): every entry in the deleted batch opens
// real, readable content once restored, restored entries leave the bin for
// their original folder, and that state survives a save. Assertions use ids,
// paths, kinds and counts only.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById } from "../src/content";
import { fsView, kindOfName, FsNode } from "../src/content/filesystem";
import {
  deletedBatch,
  isAuthoredBatchFile,
} from "../src/content/recycle";
import { seasonTwoFiles } from "../src/content/seasonTwo";
import { audioProfile, readerIllustration } from "../src/content/media";
import { PlayerView, viewOf } from "../src/content/visibility";
import { toolsForChapter } from "../src/engine/systems/tools";
import { nodeItem } from "../src/engine/os/openFile";
import { initialData, useGame } from "../src/engine/state/store";
import { readSaves } from "../src/engine/state/saves";
import { transcriptLines } from "../src/engine/audio/transcript";
import MyFiles from "../src/apps/MyFiles/MyFiles";
import { reservedVocabulary } from "./reserved-vocabulary";

function viewAt(
  chapter: number,
  flags: string[],
  restoredFiles: string[] = [],
): PlayerView {
  return viewOf({
    chapter,
    flags,
    toolsUnlocked: toolsForChapter(chapter, []),
    deductionsSolved: [],
    lockdownAt: null,
    playtimeSeconds: 0,
    mounted: false,
    wipeSeconds: null,
    restoredFiles,
  });
}
const pathOf = (f: (typeof deletedBatch)[number]) => `${f.folder}\\${f.name}`;
const nodeAt = (files: FsNode[], path: string) =>
  files.find((n) => n.path === path);
/** The content kind a reader needs for a file name. */
const expectedKind = (name: string) => {
  const k = kindOfName(name);
  return k === "app" ? "text" : k;
};

describe("restored files have real content (AW-014)", () => {
  test("every manifest entry names a content item of the right type", () => {
    expect(deletedBatch).toHaveLength(312);
    for (const f of deletedBatch) {
      const item = contentById[f.contentRef];
      expect(item, f.name).toBeDefined();
      expect(item.body.trim().length, f.name).toBeGreaterThan(40);
      if (!isAuthoredBatchFile(f)) {
        expect(item.title).toBe(f.name);
        expect(item.kind, f.name).toBe(expectedKind(f.name));
      }
    }
    expect(seasonTwoFiles).toHaveLength(
      deletedBatch.filter((f) => !isAuthoredBatchFile(f)).length,
    );
  });

  test("once restored, every file opens its own reader, never a generic card", () => {
    const fs = fsView(viewAt(7, ["recovered"]));
    for (const f of deletedBatch) {
      const node = nodeAt(fs.files, pathOf(f));
      expect(node, f.name).toBeDefined();
      expect(node!.indexing, f.name).toBeFalsy();
      expect(node!.contentRef, f.name).toBe(f.contentRef);
      expect(nodeItem(node!).id, f.name).toBe(f.contentRef);
    }
  });

  test("each file type uses its reader: pictures paint, recordings play, sheets have rows", () => {
    for (const item of seasonTwoFiles) {
      if (item.kind === "image")
        expect(readerIllustration(item), item.title).not.toBeNull();
      if (item.kind === "audio") {
        expect(audioProfile(item).duration, item.title).toBeGreaterThan(0);
        expect(transcriptLines(item.body).length, item.title).toBeGreaterThan(0);
      }
      if (item.kind === "sheet")
        expect(
          item.body.split("\n").filter((l) => l.includes("\t")).length,
          item.title,
        ).toBeGreaterThan(3);
    }
    const kinds = new Set(seasonTwoFiles.map((i) => i.kind));
    for (const k of ["text", "pdf", "image", "audio", "sheet"])
      expect(kinds.has(k as never), k).toBe(true);
  });

  test("production files are readable from the first restore; authored episodes keep their schedule", () => {
    const fs = fsView(viewAt(1, ["recovered"]));
    for (const f of deletedBatch) {
      const node = nodeAt(fs.files, pathOf(f))!;
      const item = contentById[f.contentRef];
      expect(!!node.indexing, f.name).toBe(item.chapter > 1);
      if (!isAuthoredBatchFile(f)) expect(node.indexing, f.name).toBeFalsy();
    }
  });

  test("production files read as ordinary life and stay within a repetition budget", () => {
    const names =
      /\b(marcus|hale|afterword|tom[aá]s|daniel|nand)\b/i;
    for (const item of seasonTwoFiles) {
      expect(item.body, item.title).not.toMatch(reservedVocabulary);
      expect(item.body, item.title).not.toMatch(names);
      expect(item.evidenceId).toBeUndefined();
      expect(item.chapter).toBe(0);
    }
    expect(new Set(seasonTwoFiles.map((i) => i.body)).size).toBe(
      seasonTwoFiles.length,
    );
    // Long lines (sentences, not headers) appear in at most ten files.
    const counts = new Map<string, number>();
    for (const item of seasonTwoFiles)
      for (const line of new Set(item.body.split("\n").map((l) => l.trim())))
        if (line.split(/\s+/).length >= 8)
          counts.set(line, (counts.get(line) || 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(10);
    expect(counts.size).toBeGreaterThan(450);
  });
});

// Static rendering reads the store's server snapshot (its initial-state
// object), so mirror live state into it before each render.
function syncSnapshot() {
  Object.assign(useGame.getInitialState(), useGame.getState());
}
const renderBin = () => {
  syncSnapshot();
  return renderToStaticMarkup(
    createElement(MyFiles, { bin: true, open: () => {} }),
  );
};
const binIds = (html: string) =>
  [...html.matchAll(/data-bin-id="([^"]+)"/g)].map((m) => m[1]);

describe("restore moves files out of the bin (AW-014)", () => {
  beforeEach(() => {
    useGame.setState({
      ...initialData(),
      started: true,
      chapter: 1,
      flags: ["vaultUnlocked"],
      toolsUnlocked: toolsForChapter(1, []),
    });
    syncSnapshot();
  });

  test("a restored entry leaves the bin and appears at its original path", () => {
    const one = deletedBatch.find((f) => f.folder.endsWith("\\tape"))!;
    expect(binIds(renderBin())).toContain(one.id);
    useGame.getState().restore([one.id]);
    const after = binIds(renderBin());
    expect(after).not.toContain(one.id);
    expect(after).toHaveLength(312);
    const fs = fsView(viewOf(useGame.getState()));
    expect(nodeAt(fs.files, pathOf(one))?.contentRef).toBe(one.contentRef);
  });

  test("Restore All empties the batch from the bin", () => {
    useGame.getState().restore(binIds(renderBin()), true);
    const html = renderBin();
    expect(binIds(html)).toEqual([]);
    expect(html).toContain("313 restored");
  });

  test("restoring saves at once, and the saved run keeps the files out of the bin", async () => {
    const one = deletedBatch[5];
    useGame.getState().restore([one.id]);
    await new Promise((r) => setTimeout(r, 0));
    const saved = (await readSaves()) as Record<string, { state: unknown }>;
    useGame.setState({ ...initialData() });
    expect(useGame.getState().load(saved.autosave.state)).toBe(true);
    expect(useGame.getState().restoredFiles).toContain(one.id);
    expect(binIds(renderBin())).not.toContain(one.id);
  });

  test("an older save that restored everything loads with an empty bin", () => {
    const { restoredFiles: _, ...older } = initialData();
    expect(
      useGame.getState().load({ ...older, chapter: 2, flags: ["recovered"] }),
    ).toBe(true);
    const ids = binIds(renderBin());
    expect(ids.some((id) => deletedBatch.some((f) => f.id === id))).toBe(false);
  });
});
