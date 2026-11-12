// Session 6: window geometry, the desktop icon grid, the virtual filesystem,
// the Recycle Bin manifest and the shell's small OS touches (roadmap 2.1,
// 2.2, 2.3 and 3.4). Assertions use ids, paths and counts only.
import { beforeEach, describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  clampMove,
  NOTCH_H,
  evictionCandidate,
  intersects,
  MAX_WINDOWS,
  MIN_H,
  MIN_W,
  placeWindow,
  preferredRect,
  Rect,
  resizeRect,
  STAGE_H,
  STAGE_W,
  TASKBAR_H,
} from "../src/engine/os/windowGeometry";
import {
  allocateIcons,
  ICON_GRID_BOTTOM,
  ICON_ROWS,
} from "../src/engine/os/iconGrid";
import { desktopIconCells, desktopIconOrder } from "../src/engine/os/Desktop";
import { recentDocuments, startSearch } from "../src/engine/os/StartMenu";
import { shiftMonth } from "../src/apps/Calendar/Calendar";
import { content } from "../src/content";
import { canon } from "../src/content/canon";
import { dateTimeLabel } from "../src/content/dates";
import {
  fsView,
  HOME,
  normalizePath,
  visibleFiles,
} from "../src/content/filesystem";
import {
  BATCH_COUNT,
  deletedBatch,
  formatSize,
  SEASON2_FOLDER,
} from "../src/content/recycle";
import {
  canSetFlag,
  hiddenShown,
  myFilesItems,
  PlayerView,
  viewOf,
} from "../src/content/visibility";
import { toolsForChapter } from "../src/engine/systems/tools";
import { initialData, useGame } from "../src/engine/state/store";
import { decodeSave } from "../src/engine/state/saves";

describe("window geometry (AW-009, AW-010, AW-035)", () => {
  test("twelve windows of one app never open on the same corner", () => {
    const placed: Rect[] = [];
    for (let i = 0; i < MAX_WINDOWS; i++) placed.push(placeWindow("Postbox", placed));
    const corners = placed.map((r) => `${r.x},${r.y}`);
    expect(new Set(corners).size).toBe(MAX_WINDOWS);
    for (const r of placed) {
      expect(r.x + r.w).toBeLessThanOrEqual(STAGE_W);
      expect(r.y + r.h).toBeLessThanOrEqual(STAGE_H - TASKBAR_H);
    }
  });
  test("a preferred spot that is taken falls back to the cascade", () => {
    const chat = placeWindow("Chat", []);
    expect(chat).toEqual(preferredRect("Chat"));
    const second = placeWindow("Chat", [chat]);
    expect(`${second.x},${second.y}`).not.toBe(`${chat.x},${chat.y}`);
  });
  test("resizing from any edge stops at 360x240", () => {
    const start = { x: 300, y: 200, w: 600, h: 400 };
    for (const edge of ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const) {
      const r = resizeRect(start, edge, edge.includes("w") ? 900 : -900, edge.includes("n") ? 900 : -900);
      expect(r.w).toBeGreaterThanOrEqual(MIN_W);
      expect(r.h).toBeGreaterThanOrEqual(MIN_H);
    }
    expect(resizeRect(start, "se", -1000, -1000)).toMatchObject({ w: MIN_W, h: MIN_H, x: 300, y: 200 });
    // The opposite edge stays put when resizing from the left or top.
    const left = resizeRect(start, "nw", 50, 30);
    expect(left.x + left.w).toBe(start.x + start.w);
    expect(left.y + left.h).toBe(start.y + start.h);
  });
  test("dragging keeps 40px of the title bar on the stage", () => {
    // Never above the camera notch, so the notch never covers a title bar.
    expect(clampMove({ x: -5000, y: -50, w: 600, h: 400 })).toMatchObject({ x: -560, y: NOTCH_H });
    expect(clampMove({ x: 5000, y: 5000, w: 600, h: 400 }).x).toBe(STAGE_W - 40);
  });
  test("resizing a partially off-screen window keeps its title bar reachable", () => {
    const starts = [
      { x: -700, y: 0, w: 740, h: 548 },
      { x: 1240, y: 654, w: 740, h: 548 },
    ];
    for (const start of starts)
      for (const edge of ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const)
        for (const delta of [-1000, -40, 40, 1000]) {
          const r = resizeRect(start, edge, delta, delta);
          expect(r.x + r.w).toBeGreaterThanOrEqual(40);
          expect(r.x).toBeLessThanOrEqual(STAGE_W - 40);
          expect(r.y).toBeGreaterThanOrEqual(NOTCH_H);
          expect(r.y).toBeLessThanOrEqual(STAGE_H - TASKBAR_H - 28);
          expect(r.w).toBeGreaterThanOrEqual(MIN_W);
          expect(r.h).toBeGreaterThanOrEqual(MIN_H);
        }
  });
  test("eviction protects the visible focused window when newer windows are minimized", () => {
    expect(evictionCandidate([
      { id: "a", z: 1, opened: 1, minimized: false },
      { id: "b", z: 2, opened: 2, minimized: true },
      { id: "c", z: 3, opened: 3, minimized: true },
    ])).toBe("b");
  });
  test("eviction can select the oldest window when every window is minimized", () => {
    expect(evictionCandidate([
      { id: "a", z: 3, opened: 1, minimized: true },
      { id: "b", z: 2, opened: 2, minimized: true },
    ])).toBe("a");
  });
  test("the 13th window closes the oldest window that is not focused", () => {
    const windows = [
      { id: "a", z: 9, opened: 1 },
      { id: "b", z: 2, opened: 2 },
      { id: "c", z: 5, opened: 3 },
    ];
    expect(evictionCandidate(windows)).toBe("b");
    expect(evictionCandidate([{ id: "a", z: 1, opened: 1 }, { id: "b", z: 2, opened: 2 }])).toBe("a");
  });
  test("window geometry is held in state, not written only to the DOM", () => {
    const wm = readFileSync("src/engine/os/WindowManager.tsx", "utf8");
    expect(wm).toMatch(/move\(id: string, x: number, y: number\)/);
    expect(wm).toMatch(/resize\(id: string, rect: Rect\)/);
    expect(readFileSync("src/styles/global.css", "utf8")).not.toMatch(/resize:\s*both/);
  });
});

describe("desktop icon grid (AW-046, AW-047)", () => {
  test("every icon, including late ones, has its own cell above the taskbar", () => {
    const cells = Object.values(desktopIconCells);
    expect(cells.length).toBe(desktopIconOrder.length);
    cells.forEach((a, i) =>
      cells.forEach((b, j) => {
        if (i !== j) expect(intersects(a, b)).toBe(false);
      }),
    );
    expect(ICON_GRID_BOTTOM).toBeLessThanOrEqual(STAGE_H - TASKBAR_H);
  });
  test("the grid fills twelve rows before starting a new column", () => {
    const cells = allocateIcons(Array.from({ length: 14 }, (_, i) => "i" + i));
    expect(cells.i11.x).toBe(cells.i0.x);
    expect(cells.i12.x).toBeGreaterThan(cells.i0.x);
    expect(cells.i12.y).toBe(cells.i0.y);
    expect(ICON_ROWS).toBe(12);
  });
  test("the Case File opens clear of every desktop icon", () => {
    const caseFile = preferredRect("Case File")!;
    for (const cell of Object.values(desktopIconCells))
      expect(intersects(cell, caseFile)).toBe(false);
  });
});

/** A player at a chapter with every flag they can have set. */
function viewAt(chapter: number, flags: string[], extra: Partial<Parameters<typeof viewOf>[0]> = {}): PlayerView {
  return viewOf({
    chapter,
    flags,
    toolsUnlocked: toolsForChapter(chapter, []),
    deductionsSolved: [],
    lockdownAt: null,
    playtimeSeconds: 0,
    mounted: false,
    wipeSeconds: null,
    ...extra,
  });
}

describe("virtual filesystem (AW-029, AW-030)", () => {
  test("every key path from the spec is navigable once its content exists", () => {
    const late = viewAt(7, ["recovered", "showHidden", "listenerAppeared", "sessionDecrypted"], {
      mounted: true,
    });
    const fs = fsView(late);
    for (const path of [
      `${HOME}\\Desktop`,
      `${HOME}\\Documents\\LOW TIDE\\S1 - Harrow Street Fire`,
      SEASON2_FOLDER,
      `${SEASON2_FOLDER}\\episodes`,
      `${SEASON2_FOLDER}\\scripts`,
      `${SEASON2_FOLDER}\\research`,
      `${HOME}\\Documents\\LOW TIDE\\Assets`,
      `${HOME}\\Documents\\recovery`,
      `${HOME}\\Downloads`,
      `${HOME}\\Music`,
      `${HOME}\\Pictures`,
      `${HOME}\\Videos`,
      `${HOME}\\.cache\\tp`,
      "C:\\Afterword_Intake",
      "T:",
    ])
      expect(fs.exists(path), path).toBe(true);
    const names = (path: string) => fs.children(path).map((n) => n.name);
    expect(names(`${SEASON2_FOLDER}\\episodes`)).toContain("ep01.wav");
    expect(names(`${SEASON2_FOLDER}\\scripts`)).toContain("ep01_script.pdf");
    expect(names(`${HOME}\\Documents\\LOW TIDE\\Assets`)).toEqual(
      expect.arrayContaining(["lowtide_outro.wav", "lowtide_logo.png"]),
    );
    expect(names(`${HOME}\\Documents\\recovery`)).toContain("days.xlsx");
    expect(names(`${HOME}\\Desktop`)).toEqual(
      expect.arrayContaining(["READ_ME_LISTENER.txt", "tidepool.lnk"]),
    );
  });
  test("folders that hold nothing yet stay out of the tree", () => {
    const fs = fsView(viewAt(0, []));
    expect(fs.exists("C:\\Afterword_Intake")).toBe(false);
    expect(fs.exists(SEASON2_FOLDER)).toBe(false);
    expect(fs.exists("T:")).toBe(false);
    expect(fs.exists(`${HOME}\\.cache`)).toBe(false);
    expect(fs.exists(`${HOME}\\Documents`)).toBe(true);
  });
  test("every visible file sits in a visible folder, with a unique path", () => {
    for (const chapter of [0, 2, 4, 7]) {
      const fs = fsView(viewAt(chapter, ["recovered", "showHidden"], { mounted: chapter === 7 }));
      const paths = fs.files.map((f) => f.path);
      expect(new Set(paths).size).toBe(paths.length);
      for (const f of fs.files) expect(fs.exists(f.parent), f.path).toBe(true);
    }
  });
  test("My Files lists exactly what the visibility rules allow", () => {
    const v = viewAt(4, ["recovered", "showHidden"]);
    const ids = new Set(visibleFiles(v).map((f) => f.contentRef).filter(Boolean));
    for (const item of myFilesItems(v)) expect(ids.has(item.id), item.id).toBe(true);
  });
  test("Show hidden respects tool availability, including after lockdown", () => {
    const before = viewAt(4, ["showHidden"]);
    expect(hiddenShown(before)).toBe(true);
    expect(fsView(before).exists(`${HOME}\\.cache\\tp`)).toBe(true);
    const locked = viewOf({
      chapter: 6,
      flags: ["showHidden"],
      toolsUnlocked: toolsForChapter(6, []),
      deductionsSolved: [],
      lockdownAt: 0,
      playtimeSeconds: 100000,
      mounted: false,
      wipeSeconds: null,
    });
    expect(canSetFlag("showHidden", locked)).toBe(false);
    expect(hiddenShown(locked)).toBe(false);
    expect(fsView(locked).exists(`${HOME}\\.cache\\tp`)).toBe(false);
    expect(fsView(viewAt(3, ["showHidden"])).exists(`${HOME}\\.cache`)).toBe(false);
  });
  test("typed addresses are normalized", () => {
    expect(normalizePath("c:/users/wren/")).toBe("C:\\users\\wren");
    expect(normalizePath("~\\Documents")).toBe(`${HOME}\\Documents`);
    expect(normalizePath("T:\\")).toBe("T:");
  });
});

describe("Recycle Bin manifest (AW-014)", () => {
  test("the deleted batch has the spec's count, all at the canon deletion time", () => {
    expect(deletedBatch.length).toBe(BATCH_COUNT);
    expect(BATCH_COUNT).toBe(312);
    for (const f of deletedBatch) {
      expect(f.deletedAt).toBe(canon.dates.deletion);
      expect(f.folder.startsWith(SEASON2_FOLDER)).toBe(true);
      expect(f.size).toBeGreaterThan(0);
    }
  });
  test("no padded copies: real names, unique within each folder", () => {
    const seen = new Set<string>();
    for (const f of deletedBatch) {
      expect(f.name).not.toMatch(/copy/i);
      expect(f.name).toMatch(/^[\w.-]+\.[a-z0-9]{3,5}$/i);
      const key = `${f.folder}\\${f.name}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
    for (const i of content) expect(i.title).not.toMatch(/ · copy \d/);
    expect(new Set(deletedBatch.map((f) => f.name.split(".").pop())).size).toBeGreaterThan(5);
  });
  test("authored episodes and scripts are part of the batch", () => {
    const refs = deletedBatch.filter((f) => f.contentRef).map((f) => f.contentRef);
    for (let n = 1; n <= 8; n++) {
      expect(refs).toContain(`episode${n}`);
      expect(refs).toContain(`script${n}`);
    }
  });
  test("restoring one file brings back only that file; Restore All brings back the folder", () => {
    const one = deletedBatch.find((f) => f.folder.endsWith("\\tape"))!;
    const none = fsView(viewAt(1, []));
    expect(none.exists(SEASON2_FOLDER)).toBe(false);
    const single = fsView(viewAt(1, [], { restoredFiles: [one.id] }));
    expect(single.children(one.folder).map((n) => n.name)).toEqual([one.name]);
    const all = fsView(viewAt(1, ["recovered"]));
    expect(all.children(one.folder).length).toBeGreaterThan(50);
    // Chapter-gated recordings come back but are still indexing.
    const episode = all.children(`${SEASON2_FOLDER}\\episodes`).find((n) => n.name === "ep05.wav")!;
    expect(episode.indexing).toBe(true);
  });
  test("sizes read like a file explorer", () => {
    expect(formatSize(2048)).toBe("2 KB");
    expect(formatSize(3.5 * 1024 * 1024)).toBe("3.5 MB");
  });
});

describe("restore in the store", () => {
  beforeEach(() => useGame.setState({ ...initialData(), started: true, chapter: 1, flags: ["vaultUnlocked"], toolsUnlocked: toolsForChapter(1, []) }));
  test("a single restore is recorded without restoring the whole season", () => {
    const one = deletedBatch[0];
    useGame.getState().restore([one.id]);
    expect(useGame.getState().restoredFiles).toEqual([one.id]);
    expect(useGame.getState().flags).not.toContain("recovered");
  });
  test("older saves load with an empty restore list and current saves preserve it", () => {
    const { restoredFiles: _, ...older } = initialData();
    expect(() => decodeSave(older)).not.toThrow();
    expect(useGame.getState().load(older)).toBe(true);
    expect(useGame.getState().restoredFiles).toEqual([]);
    const current = { ...initialData(), restoredFiles: [deletedBatch[0].id] };
    expect(useGame.getState().load(current)).toBe(true);
    expect(useGame.getState().restoredFiles).toEqual(current.restoredFiles);
  });
  test("malformed restore lists are rejected without replacing current progress", () => {
    const restoredFiles = [deletedBatch[0].id];
    useGame.setState({ restoredFiles });
    for (const invalid of [null, "invalid", {}, [1], ["valid", null]]) {
      expect(useGame.getState().load({ ...initialData(), restoredFiles: invalid })).toBe(false);
      expect(useGame.getState().restoredFiles).toEqual(restoredFiles);
    }
  });
  test("Restore All restores the season", () => {
    useGame.getState().restore(deletedBatch.map((f) => f.id), true);
    expect(useGame.getState().flags).toContain("recovered");
  });
  test("restoring the last file one by one counts as all", () => {
    const ids = deletedBatch.map((f) => f.id);
    useGame.getState().restore(ids.slice(0, -1));
    expect(useGame.getState().flags).not.toContain("recovered");
    useGame.getState().restore(ids.slice(-1));
    expect(useGame.getState().flags).toContain("recovered");
  });
});

describe("OS feel (AW-036, AW-037, AW-049, AW-050)", () => {
  test("start menu lists recent documents newest first and searches files", () => {
    const fs = fsView(viewAt(0, []));
    const [a, b, c] = fs.files;
    const recent = recentDocuments(fs.files, { [a.id]: 5, [b.id]: 50, [c.id]: 20, nope: 99 });
    expect(recent.map((f) => f.id)).toEqual([b.id, c.id, a.id]);
    const found = startSearch(a.name.slice(0, 5), ["My Files", "Notes"], fs.files);
    expect(found.files.map((f) => f.id)).toContain(a.id);
    expect(startSearch("files", ["My Files", "Notes"], []).programs).toEqual(["My Files"]);
    expect(startSearch("  ", ["My Files"], fs.files).files).toEqual([]);
  });
  test("month picker steps across years", () => {
    expect(shiftMonth("2025-12", 1)).toBe("2026-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    const calendar = readFileSync("src/apps/Calendar/Calendar.tsx", "utf8");
    expect(calendar).not.toContain('type="month"');
  });
  test("tray has wifi, volume, battery and Aftie; the clock shows the real weekday", () => {
    const tray = readFileSync("src/engine/os/Taskbar.tsx", "utf8");
    for (const icon of ["Wifi", "Volume", "Battery"]) expect(tray).toContain(`name="${icon}"`);
    expect(tray).toContain("tray-aftie");
    expect(dateTimeLabel("2026-02-07T01:47:00")).toBe("Feb 7, 2026 · 1:47 AM");
  });
  test("custom cursors cover I-beam, busy, drag, resize and the drip", () => {
    const css = readFileSync("src/styles/global.css", "utf8");
    for (const sel of ['[data-busy="0"]', "[data-dragging]", '[data-drip="0"]', ".resize-se", ".address-input"])
      expect(css).toContain(sel);
  });
  test("windows animate: open from a point, minimize to the tab, close puff, settle", () => {
    const wm = readFileSync("src/engine/os/WindowManager.tsx", "utf8");
    expect(wm).toContain('kind: "minimize"');
    expect(wm).toContain("ClosePuff");
    expect(wm).toContain("settle");
    expect(wm).toContain("origin");
  });
  test("every list surface offers Open in its context menu", () => {
    for (const file of [
      "src/apps/Postbox/Postbox.tsx",
      "src/apps/Notes/Notes.tsx",
      "src/apps/Snapshots/Snapshots.tsx",
      "src/apps/Waveline/Waveline.tsx",
      "src/apps/Calendar/Calendar.tsx",
      "src/apps/Driftwood/Driftwood.tsx",
      "src/apps/HearthHome/HearthHome.tsx",
    ])
      expect(readFileSync(file, "utf8"), file).toContain("clickTarget(");
  });
});
