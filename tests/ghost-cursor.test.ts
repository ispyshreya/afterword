// Chapter 6 ghost cursor set piece: a second pointer renames a file on the
// desktop and drags it to the Recycle Bin, once per run, some time after the
// lockdown. It never goes for anything the story needs, everything it does
// can be undone (the bin always restores; Previous versions keeps the name),
// it ends cleanly when cancelled, and saves keep exactly what it did. Ids and
// mechanics only; no story prose.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById } from "../src/content";
import { acceptedCards, deductions } from "../src/content/deductions";
import { desktopPuzzles } from "../src/content/chapters";
import {
  GHOST_AFTER_LOCKDOWN,
  GHOST_GONE,
  GHOST_NOTE,
} from "../src/content/chapters/ch6";
import { CONTACTS_FILE } from "../src/content/recovered";
import { fileNameOf, fsView, HOME } from "../src/content/filesystem";
import { canSetFlag, viewOf } from "../src/content/visibility";
import { desktopFileNodes } from "../src/content/news";
import { LATEST_SAVE, versionsOf } from "../src/content/versions";
import { meets } from "../src/content/rules";
import {
  ghostCandidates,
  ghostMayNotTouch,
  ghostTarget,
  GHOST_NAME,
  GHOST_WATCH_SECONDS,
  nextGhostStep,
  savedGhost,
} from "../src/engine/systems/ghost";
import { isWatched } from "../src/engine/systems/watch";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import GhostCursor, { GHOST_TIMING } from "../src/engine/vfx/GhostCursor";
import { STICKY_NOTE } from "../src/engine/os/Desktop";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData() }));
const ticks = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
/** Chapter 6 with the lockdown just started. */
function lockedDown() {
  startAt(6);
  state().perform([{ lockdown: true }]);
}
const desktopNode = (id: string) =>
  fsView(viewOf(state())).files.find(
    (f) => f.id === id && f.parent === `${HOME}\\Desktop`,
  );
/** Run every step the record still has, then end it. */
function playThrough() {
  for (let step = nextGhostStep(state().ghost!); step; step = nextGhostStep(state().ghost!))
    state().ghostStep(step);
  state().ghostEnd(false);
}

describe("what it may go for", () => {
  test("its candidates are ordinary files: no card, no evidence, no puzzle item of its chapter", () => {
    const cards = new Set(
      deductions.flatMap((d) => d.slots.flatMap((s) => acceptedCards(s))),
    );
    for (const c of ghostCandidates) {
      const item = contentById[c.id];
      expect(item, c.id).toBeDefined();
      expect(cards.has(c.id)).toBe(false);
      expect(item.evidenceId).toBeUndefined();
      expect(item.folder).not.toBe("Drafts");
      expect(item.folder).not.toBe("T:");
      for (const p of desktopPuzzles.filter((x) => x.chapter >= 6))
        expect([p.payoff.item, (p.met as { opened?: string }).opened]).not.toContain(c.id);
    }
  });

  test("it never touches anything required, in any chapter", () => {
    const required = new Set([
      ...deductions.flatMap((d) => d.slots.flatMap((s) => acceptedCards(s))),
      ...content
        .filter(
          (i) =>
            i.evidenceId ||
            i.folder === "Drafts" ||
            i.folder === "T:" ||
            i.requires === "mounted",
        )
        .map((i) => i.id),
    ]);
    for (let c = 0; c <= 7; c++) {
      startAt(c);
      for (const id of required)
        if (contentById[id])
          expect(ghostMayNotTouch(id, state()), `${c} ${id}`).toBe(true);
      // A desktop puzzle's own files are safe while its chapter runs.
      for (const p of desktopPuzzles.filter((x) => x.chapter >= c))
        expect(ghostMayNotTouch(p.payoff.item, state())).toBe(true);
    }
  });

  test("in Chapter 6 it goes for the document on the desktop: rename, then the bin", () => {
    lockedDown();
    expect(ghostTarget(state())).toEqual({
      id: CONTACTS_FILE,
      steps: ["rename", "trash"],
    });
  });

  test("a pinned file is never its target: it takes the sticky note instead, or nothing", () => {
    lockedDown();
    state().pin(CONTACTS_FILE, contentById[CONTACTS_FILE]);
    expect(ghostTarget(state())).toEqual({ id: STICKY_NOTE, steps: ["trash"] });
    state().pin(STICKY_NOTE, contentById[STICKY_NOTE]);
    expect(ghostTarget(state())).toBeNull();
    state().perform([{ ghostCursor: true }]);
    expect(state().ghost).toBeNull();
  });

  test("before Chapter 6 the document is a puzzle file and out of reach", () => {
    startAt(5);
    expect(ghostMayNotTouch(CONTACTS_FILE, state())).toBe(true);
  });
});

describe("when it comes", () => {
  test("once, some time after the lockdown, with the camera light on", () => {
    lockedDown();
    ticks(GHOST_AFTER_LOCKDOWN - 2);
    expect(state().ghost).toBeNull();
    ticks(4);
    const r = state().ghost!;
    expect(r).toMatchObject({ target: CONTACTS_FILE, state: "running" });
    expect(isWatched(state())).toBe(true);
    expect(state().watchedUntil).toBeGreaterThanOrEqual(r.at + GHOST_WATCH_SECONDS);
    playThrough();
    const done = state().ghost;
    ticks(120);
    expect(state().ghost).toEqual(done);
    // A second start never runs it again.
    state().ghostStart();
    expect(state().ghost).toEqual(done);
  });

  test("never before the lockdown, and never outside Chapter 6", () => {
    startAt(6);
    ticks(GHOST_AFTER_LOCKDOWN * 3);
    expect(state().ghost).toBeNull();
    startAt(7);
    state().perform([{ lockdown: true }]);
    ticks(GHOST_AFTER_LOCKDOWN * 2);
    expect(state().ghost).toBeNull();
  });

  test("the condition counts from the lockdown", () => {
    lockedDown();
    const at = state().lockdownAt!;
    const s = (t: number) => ({ ...state(), playtimeSeconds: at + t });
    expect(meets({ lockdownFor: GHOST_AFTER_LOCKDOWN }, s(GHOST_AFTER_LOCKDOWN - 1))).toBe(false);
    expect(meets({ lockdownFor: GHOST_AFTER_LOCKDOWN }, s(GHOST_AFTER_LOCKDOWN))).toBe(true);
    expect(meets({ lockdownFor: 1 }, { ...state(), lockdownAt: null })).toBe(false);
  });
});

describe("what it does, and undoing it", () => {
  test("it renames the file, then throws it in the bin", () => {
    lockedDown();
    state().ghostStart();
    state().ghostStep("rename");
    expect(desktopNode(CONTACTS_FILE)!.name).toBe(GHOST_NAME);
    expect(state().ghost).toMatchObject({
      renamedFrom: fileNameOf(contentById[CONTACTS_FILE]),
      renamedTo: GHOST_NAME,
    });
    state().ghostStep("trash");
    expect(state().trashed).toEqual([CONTACTS_FILE]);
    expect(desktopNode(CONTACTS_FILE)).toBeUndefined();
    expect(desktopFileNodes(fsView(viewOf(state())).files)).toEqual([]);
  });

  test("the bin gives it back even with Recovery locked, and Previous versions gives the name back", () => {
    lockedDown();
    const before = desktopNode(CONTACTS_FILE)!;
    state().ghostStart();
    playThrough();
    // The lockdown takes the console's Recovery tool away.
    useGame.setState({ lockdownAt: state().lockdownAt! - 600 });
    expect(canSetFlag("recovered", viewOf(state()))).toBe(false);
    state().restoreTrashed([CONTACTS_FILE]);
    expect(state().trashed).toEqual([]);
    expect(desktopNode(CONTACTS_FILE)!.name).toBe(GHOST_NAME);
    const rows = versionsOf(CONTACTS_FILE, state());
    expect(rows[0]).toMatchObject({ id: "rename", name: before.name, save: LATEST_SAVE });
    state().restoreVersion(CONTACTS_FILE, "rename");
    expect(desktopNode(CONTACTS_FILE)).toEqual(before);
    expect(state().renamed).toEqual({});
    // The rename row leaves the list once the name is back.
    expect(versionsOf(CONTACTS_FILE, state()).map((r) => r.id)).not.toContain("rename");
  });

  test("renaming it back by hand works as well", () => {
    lockedDown();
    state().ghostStart();
    playThrough();
    state().restoreTrashed([CONTACTS_FILE]);
    state().rename(CONTACTS_FILE, fileNameOf(contentById[CONTACTS_FILE]), "text");
    expect(desktopNode(CONTACTS_FILE)!.name).toBe(fileNameOf(contentById[CONTACTS_FILE]));
  });

  test("a sticky-note run only throws the note away, and the bin gives it back", () => {
    lockedDown();
    state().pin(CONTACTS_FILE, contentById[CONTACTS_FILE]);
    const pinned = [...state().evidence];
    state().ghostStart();
    playThrough();
    expect(state().trashed).toEqual([STICKY_NOTE]);
    expect(state().renamed).toEqual({});
    // Pins are never touched.
    expect(state().evidence).toEqual(pinned);
    state().restoreTrashed([STICKY_NOTE]);
    expect(desktopNode(STICKY_NOTE)).toBeDefined();
  });

  test("when it is gone the Notebook says things can be brought back", () => {
    lockedDown();
    state().ghostStart();
    playThrough();
    expect(state().flags).toContain(GHOST_GONE);
    expect(state().notebookNotes).toContain(GHOST_NOTE);
    expect(GHOST_NOTE).toMatch(/Recycle Bin/);
    expect(GHOST_NOTE).toMatch(/older versions/);
    expect(state().chatLog.at(-1)?.who).toBe("Marcus");
  });
});

describe("cancelling", () => {
  test("cancelled before anything: nothing changes, it never comes back", () => {
    lockedDown();
    state().ghostStart();
    state().ghostEnd(true);
    expect(state().ghost?.state).toBe("cancelled");
    expect(state().renamed).toEqual({});
    expect(state().trashed).toEqual([]);
    state().ghostStep("rename");
    state().ghostStep("trash");
    expect(state().renamed).toEqual({});
    expect(state().trashed).toEqual([]);
    state().ghostStart();
    expect(state().ghost?.state).toBe("cancelled");
    expect(state().notebookNotes).toContain(GHOST_NOTE);
  });

  test("cancelled after the rename: the name can still be restored, the file was never binned", () => {
    lockedDown();
    state().ghostStart();
    state().ghostStep("rename");
    state().ghostEnd(true);
    expect(state().trashed).toEqual([]);
    expect(nextGhostStep(state().ghost!)).toBeNull();
    state().restoreVersion(CONTACTS_FILE, "rename");
    expect(state().renamed).toEqual({});
  });

  test("the chapter moving on or the wipe never leaves it half done", () => {
    // The layer ends a running record outside Chapter 6 (GhostCursor.tsx);
    // here: a running record has exactly the steps it has not done.
    lockedDown();
    state().ghostStart();
    expect(nextGhostStep(state().ghost!)).toBe("rename");
    state().ghostStep("rename");
    expect(nextGhostStep(state().ghost!)).toBe("trash");
    state().ghostStep("trash");
    expect(nextGhostStep(state().ghost!)).toBeNull();
  });
});

describe("on screen", () => {
  test("the layer is silent, lets every press through, and is drawn in pixels", () => {
    const css = readFileSync(join(__dirname, "../src/styles/global.css"), "utf8");
    const layer = /\.ghost-layer \{[^}]*\}/.exec(css)![0];
    expect(layer).toMatch(/pointer-events: none/);
    expect(css).toMatch(/\.ghost-cursor svg \{[^}]*image-rendering: pixelated/);
    // Nothing to show with no run under way.
    lockedDown();
    Object.assign(useGame.getInitialState(), useGame.getState());
    expect(renderToStaticMarkup(createElement(GhostCursor))).toBe("");
  });

  test("Reduce Motion moves it by fades: no step is longer than a glide", () => {
    expect(GHOST_TIMING.fade).toBeLessThan(GHOST_TIMING.approach);
    expect(GHOST_TIMING.fade).toBeLessThanOrEqual(200);
    // The rename box has no blinking caret in the stylesheet.
    const css = readFileSync(join(__dirname, "../src/styles/global.css"), "utf8");
    const caret = /\.ghost-caret \{[^}]*\}/.exec(css)![0];
    expect(caret).not.toMatch(/animation/);
  });
});

describe("saves", () => {
  test("what it did survives a save and load, and stays undoable", () => {
    lockedDown();
    state().ghostStart();
    playThrough();
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    useGame.setState({ ...initialData() });
    expect(state().load({ state: saved, version: 1, savedAt: "x" })).toBe(true);
    expect(state().ghost).toMatchObject({ target: CONTACTS_FILE, state: "done", trashed: true });
    expect(state().trashed).toEqual([CONTACTS_FILE]);
    expect(state().renamed[CONTACTS_FILE]).toBe(GHOST_NAME);
    state().restoreTrashed([CONTACTS_FILE]);
    state().restoreVersion(CONTACTS_FILE, "rename");
    expect(desktopNode(CONTACTS_FILE)!.name).toBe(fileNameOf(contentById[CONTACTS_FILE]));
  });

  test("a save made mid-run resumes with the steps it had left", () => {
    lockedDown();
    state().ghostStart();
    state().ghostStep("rename");
    const data = restoredData(JSON.parse(JSON.stringify(pickData(state()))));
    expect(data.ghost?.state).toBe("running");
    expect(nextGhostStep(data.ghost!)).toBe("trash");
  });

  test("older saves have no record, an empty bin list and every file in place", () => {
    lockedDown();
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    delete saved.ghost;
    delete saved.trashed;
    delete saved.versionRestored;
    const data = restoredData(saved);
    expect(data.ghost).toBeNull();
    expect(data.trashed).toEqual([]);
    expect(data.versionRestored).toEqual({});
  });

  test("damaged values fall back to their defaults", () => {
    expect(savedGhost({ target: "no-such-file", state: "done" })).toBeNull();
    expect(savedGhost({ target: CONTACTS_FILE, state: "dancing" })).toBeNull();
    expect(savedGhost("x")).toBeNull();
    expect(
      savedGhost({ target: CONTACTS_FILE, state: "done", steps: ["rename", "fly"], at: "x" }),
    ).toEqual({ target: CONTACTS_FILE, steps: ["rename"], at: 0, clock: "", state: "done" });
    lockedDown();
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    saved.trashed = [CONTACTS_FILE, CONTACTS_FILE, "no-such-file", 7];
    expect(restoredData(saved).trashed).toEqual([CONTACTS_FILE]);
    saved.trashed = "broken";
    expect(restoredData(saved).trashed).toEqual([]);
  });

  test("Chapter Select starts have no record", () => {
    for (const c of [6, 7]) {
      const s = chapterStartState(c, initialData());
      expect(s.ghost).toBeNull();
      expect(s.trashed).toEqual([]);
    }
  });
});
