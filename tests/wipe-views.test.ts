// Remote wipe deletion policy across app views (AW-025, set piece 8). Every
// data-backed app applies the same per-item wipe rule as the explorer, open
// views included. Test names stay spoiler-free; ids below are data.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById, keyRecordingId, survivesWipe } from "../src/content";
import {
  appItems,
  binBatchEntries,
  browsableApps,
  historyVisits,
  hearthItems,
  medDropItems,
  medDropOrderShown,
  PlayerView,
  pulseDayWiped,
  pulseItems,
  tallyItems,
  viewOf,
  WIPE_POLICY,
} from "../src/content/visibility";
import { visibleFiles, nodeSurvivesWipe } from "../src/content/filesystem";
import { health } from "../src/content/health";
import { deletedBatch, deletedFolders } from "../src/content/recycle";
import { toolsForChapter } from "../src/engine/systems/tools";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";
import { initialData, useGame } from "../src/engine/state/store";
import { openNode, viewerId } from "../src/engine/os/openFile";
import Waveline from "../src/apps/Waveline/Waveline";
import Snapshots from "../src/apps/Snapshots/Snapshots";
import Notes from "../src/apps/Notes/Notes";
import MyFiles from "../src/apps/MyFiles/MyFiles";
import Pulse from "../src/apps/Pulse/Pulse";
import Tally from "../src/apps/Tally/Tally";
import MedDrop from "../src/apps/MedDrop/MedDrop";
import HearthHome from "../src/apps/HearthHome/HearthHome";
import Corkboard, { boardCards } from "../src/apps/Corkboard/Corkboard";
import AppRouter from "../src/apps/AppRouter";

const LATE_FLAGS = [
  "recovered",
  "showHidden",
  "listenerAppeared",
  "sessionDecrypted",
];
const state = (wipeSeconds: number | null, flags = LATE_FLAGS) => ({
  chapter: 7,
  flags,
  toolsUnlocked: toolsForChapter(7, []),
  deductionsSolved: [],
  lockdownAt: null,
  playtimeSeconds: 0,
  mounted: true,
  wipeSeconds,
  restoredFiles: [],
});
const viewAt = (wipeSeconds: number | null, flags = LATE_FLAGS): PlayerView =>
  viewOf(state(wipeSeconds, flags));
/** Put the store (and the snapshot server rendering reads) in this state. */
function at(wipeSeconds: number | null, flags = LATE_FLAGS) {
  useGame.setState({
    ...initialData(),
    started: true,
    ...state(wipeSeconds, flags),
  });
  Object.assign(useGame.getInitialState(), useGame.getState());
}
const render = (el: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(el);
/** Markup between an element's opening tag and the next closing tag of it. */
function section(html: string, open: string, close: string) {
  const start = html.indexOf(open);
  expect(start).toBeGreaterThanOrEqual(0);
  return html.slice(start, html.indexOf(close, start));
}
const count = (html: string, needle: string) => html.split(needle).length - 1;
const noop = () => {};
beforeEach(() => at(null));

/** Moments of the wipe checked: start, every batch edge, and the end. */
const MOMENTS = [WIPE_TOTAL_SECONDS, 240, 181, 120, 60, 41, 1];

describe("deletion policy", () => {
  test("every browsable app, the board, the video player and file viewers have a written policy", () => {
    for (const app of [
      ...browsableApps.filter((a) => a !== "Console Settings"),
      "Corkboard",
      "Reel",
      "Document",
      "Notebook",
    ])
      expect(WIPE_POLICY[app], app).toBeTruthy();
  });

  test("apps the policy deletes lose items during the wipe; kept surfaces don't change", () => {
    for (const [app, policy] of Object.entries(WIPE_POLICY)) {
      if (!browsableApps.includes(app)) continue;
      const before = appItems(app, viewAt(null)).length,
        after = appItems(app, viewAt(1)).length;
      if (policy.rule === "kept") expect(after, app).toBe(before);
      else expect(after, app).toBeLessThanOrEqual(before);
    }
    // The large lists visibly shrink.
    for (const app of [
      "My Files",
      "Notes",
      "Snapshots",
      "Waveline",
      "Relay",
      "Calendar",
      "Postbox",
      "Driftwood",
      "Hearth Home",
      "Pulse",
    ])
      expect(appItems(app, viewAt(1)).length, app).toBeLessThan(
        appItems(app, viewAt(null)).length,
      );
  });

  test("an item leaves every app at the same moment it leaves the explorer", () => {
    for (const s of MOMENTS) {
      const files = visibleFiles(viewAt(null));
      const inApps = new Set(
        ["My Files", "Waveline", "Snapshots", "Notes", "Corkboard"].flatMap(
          (app) => appItems(app, viewAt(s)).map((i) => i.id),
        ),
      );
      for (const n of files)
        if (n.contentRef && !n.indexing && inApps.has(n.contentRef))
          expect(nodeSurvivesWipe(n, s), n.path).toBe(true);
      for (const app of ["Waveline", "Snapshots", "Notes"])
        for (const i of appItems(app, viewAt(null))) {
          const node = files.find((n) => n.contentRef === i.id);
          if (node)
            expect(appItems(app, viewAt(s)).some((x) => x.id === i.id)).toBe(
              nodeSurvivesWipe(node, s),
            );
        }
    }
  });

  test("the exempt items survive to the end", () => {
    const end = viewAt(1);
    expect(
      appItems("Postbox", end).filter((i) => i.folder === "Drafts"),
    ).toEqual(
      appItems("Postbox", viewAt(null)).filter((i) => i.folder === "Drafts"),
    );
    expect(appItems("Driftwood", end).some((i) => i.id === "web_tips")).toBe(
      true,
    );
    for (const i of appItems("My Files", viewAt(null)).filter(
      (i) => i.folder === "T:",
    ))
      expect(appItems("My Files", end).some((x) => x.id === i.id)).toBe(true);
    expect(survivesWipe(contentById[keyRecordingId], 1)).toBe(true);
  });

  test("lists shrink monotonically, in batches", () => {
    for (const app of [
      "Waveline",
      "Snapshots",
      "Relay",
      "Hearth Home",
      "Pulse",
    ]) {
      let previous = Infinity,
        changes = 0;
      for (let s = WIPE_TOTAL_SECONDS; s >= 1; s--) {
        const n = appItems(app, viewAt(s)).length;
        expect(n, app).toBeLessThanOrEqual(previous);
        if (n < previous && previous !== Infinity) changes++;
        previous = n;
      }
      expect(changes, app).toBeLessThanOrEqual(15);
    }
  });
});

describe("rendered list counts during the wipe match the model", () => {
  test("recordings list", () => {
    for (const s of [null, ...MOMENTS]) {
      at(s);
      const html = render(createElement(Waveline, { fileId: "Waveline" }));
      const rows = count(
        section(html, '<aside class="audio-sidebar">', "</aside>"),
        "<button",
      );
      expect(rows, String(s)).toBe(appItems("Waveline", viewAt(s)).length + 1);
    }
    // The audited moment: one minute left.
    expect(appItems("Waveline", viewAt(60)).length + 1).toBeLessThan(
      appItems("Waveline", viewAt(null)).length + 1,
    );
  });

  test("photographs, notes and the research board", () => {
    for (const s of [null, ...MOMENTS]) {
      at(s);
      const v = viewAt(s);
      expect(
        count(render(createElement(Snapshots)), 'class="polaroid"'),
        String(s),
      ).toBe(appItems("Snapshots", v).length);
      expect(
        count(
          section(
            render(createElement(Notes, { open: noop })),
            '<aside class="notes-sidebar">',
            "</aside>",
          ),
          'draggable="true"',
        ),
        String(s),
      ).toBe(appItems("Notes", v).length);
      expect(
        count(render(createElement(Corkboard)), 'class="cork-card"'),
        String(s),
      ).toBe(boardCards(useGame.getState(), s).length);
    }
    expect(boardCards(useGame.getState(), 1).length).toBeLessThanOrEqual(
      boardCards(useGame.getState(), null).length,
    );
  });

  test("recycle bin entries", () => {
    const flags = ["showHidden", "listenerAppeared", "sessionDecrypted"];
    for (const s of [null, ...MOMENTS]) {
      at(s, flags);
      const v = viewAt(s, flags);
      // The batch is listed by the folders it deleted.
      const expected =
        deletedFolders(binBatchEntries(v)).length +
        appItems("Recycle Bin", v).filter((i) => !i.evidenceId).length;
      expect(
        count(
          render(createElement(MyFiles, { bin: true, open: noop })),
          "data-bin-id=",
        ),
        String(s),
      ).toBe(expected);
    }
    expect(binBatchEntries(viewAt(1)).length).toBeLessThan(deletedBatch.length);
  });

  test("browser history, device log, health days, orders and the sheet", () => {
    const full = historyVisits(viewAt(null)).length;
    expect(historyVisits(viewAt(1)).length).toBeLessThan(full);
    expect(
      historyVisits(viewAt(1)).some((h) => h.contentId === "web_tips"),
    ).toBe(historyVisits(viewAt(null)).some((h) => h.contentId === "web_tips"));
    expect(hearthItems(viewAt(1)).length).toBeLessThan(
      hearthItems(viewAt(null)).length,
    );
    // Pulse: a day's record and its sheet leave together.
    const v1 = viewAt(1);
    const wipedDays = health.filter((d) => pulseDayWiped(d.date, v1));
    expect(wipedDays.length).toBeGreaterThan(0);
    expect(pulseItems(v1).length).toBe(
      pulseItems(viewAt(null)).length - wipedDays.length,
    );
    // Orders and the sheet are present before the wipe and at most gone after.
    expect(medDropItems(viewAt(null)).length).toBeGreaterThan(0);
    expect(tallyItems(viewAt(null)).length).toBe(1);
    for (const s of MOMENTS) {
      at(s);
      const sheetGone = tallyItems(viewAt(s)).length === 0,
        orderGone = !medDropOrderShown(viewAt(s));
      expect(render(createElement(Tally)).includes("data-wiped")).toBe(
        sheetGone,
      );
      expect(render(createElement(MedDrop)).includes("data-wiped")).toBe(
        orderGone,
      );
    }
  });

  test("the health app shows a removed day as removed", () => {
    // The app opens on its final day; find the first moment that day goes.
    const day = health[health.length - 1].date;
    const s = MOMENTS.find((m) => pulseDayWiped(day, viewAt(m)));
    at(null);
    expect(render(createElement(Pulse))).not.toContain("data-wiped");
    if (s !== undefined) {
      at(s);
      expect(render(createElement(Pulse))).toContain("data-wiped");
    }
  });

  test("smart-home log renders without removed entries", () => {
    at(1);
    const html = render(createElement(HearthHome));
    for (const i of hearthItems(viewAt(null)))
      if (
        !hearthItems(viewAt(1)).some((x) => x.id === i.id) &&
        i.folder === "Front Door"
      )
        expect(html).not.toContain(i.body.split("\n")[0]);
  });
});

describe("views that are already open", () => {
  test("a recording window opened on a file shows it as removed once the wipe takes it", () => {
    const listed = appItems("Waveline", viewAt(null));
    let target: { id: string; at: number } | null = null;
    for (const i of listed) {
      const s = MOMENTS.find((m) => !survivesWipe(i, m));
      if (s !== undefined) {
        target = { id: i.id, at: s };
        break;
      }
    }
    expect(target).not.toBeNull();
    at(WIPE_TOTAL_SECONDS);
    const open = render(createElement(Waveline, { fileId: target!.id }));
    expect(open).toContain(`data-wave="${target!.id}"`);
    expect(open).not.toContain("data-wiped");
    // Same window, later in the wipe.
    at(target!.at);
    const later = render(createElement(Waveline, { fileId: target!.id }));
    expect(later).toContain("data-wiped");
    expect(later).not.toContain(`data-wave="${target!.id}"`);
    expect(
      count(
        section(later, '<aside class="audio-sidebar">', "</aside>"),
        "<button",
      ),
    ).toBe(appItems("Waveline", viewAt(target!.at)).length + 1);
  });

  test("a document viewer closes over a removed file; exempt files stay readable", () => {
    at(null);
    const files = visibleFiles(viewAt(null)).filter(
      (n) => n.kind !== "folder" && n.kind !== "drive" && n.contentRef,
    );
    const doomed = files.find(
      (n) =>
        !nodeSurvivesWipe(n, 1) &&
        contentById[n.contentRef!].kind !== "audio" &&
        contentById[n.contentRef!].kind !== "video",
    )!;
    const kept = files.find(
      (n) =>
        n.path.startsWith("T:") && contentById[n.contentRef!].kind === "pdf",
    )!;
    expect(doomed && kept).toBeTruthy();
    const opened: string[] = [];
    const open = ((app: string, id?: string) =>
      opened.push(id ?? app)) as never;
    openNode(open, doomed);
    openNode(open, kept);
    const view = (node: typeof doomed) =>
      render(
        createElement(AppRouter, {
          app: "Document",
          id: viewerId(node.id),
          open,
        }),
      );
    expect(view(doomed)).not.toContain("This file is no longer here.");
    at(1);
    expect(view(doomed)).toContain("This file is no longer here.");
    expect(view(kept)).not.toContain("This file is no longer here.");
  });
});
