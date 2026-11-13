// "New" marks and chat notifications (round 14, N1-N3), Postbox Send notes
// (A4) and the ways back into the chat (A5).
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "vitest";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { content } from "../src/content";
import { ContentItem } from "../src/content/types";
import {
  appHasNews,
  appNewsFrom,
  clearApp,
  clearOpened,
  desktopFileIds,
  desktopFileNodes,
  desktopFiles,
  nextAppNews,
  newsKey,
  newsSources,
  nextFresh,
  placeHasNews,
  toolAffects,
  toolNewsId,
} from "../src/content/news";
import {
  draftSendState,
  SEND_NOTES,
  SEND_OPEN_TOAST,
} from "../src/content/sending";
import { draftSendAction } from "../src/content/media";
import { storyRules, toolUnlocks } from "../src/content/chapters";
import { drafts } from "../src/content/library";
import { evidenceById } from "../src/content/evidence";
import { fsView } from "../src/content/filesystem";
import { viewOf } from "../src/content/visibility";
import {
  chapterStartState,
  puzzleDots,
} from "../src/engine/state/startAtChapter";
import {
  GameData,
  initialData,
  pickData,
  useGame,
} from "../src/engine/state/store";
import { setLookingAt, startNews, syncNews } from "../src/engine/systems/news";
import {
  CHAT_TOAST_MAX_MS,
  CHAT_TOAST_MS,
  chatDelivered,
  chatPreview,
  CHAT_PREVIEW_CHARS,
  dismissChatNotice,
  foldChatNotice,
  setChatVisible,
  unreadCount,
  useNotices,
} from "../src/engine/os/Notifications";
import { useChatPace } from "../src/engine/systems/chatPacer";
import { startMenuApps } from "../src/engine/os/StartMenu";
import { triggers } from "../src/engine/systems/triggers";

const state = () => useGame.getState();
/** Let the news system run (it waits for the current action to finish). */
const settle = () => new Promise((r) => setTimeout(r, 0));
/** A chapter's starting state with nothing marked new. */
const at = (chapter: number): GameData => ({
  ...chapterStartState(chapter, initialData()),
  started: true,
  run: "main",
  fresh: [],
  appNews: [],
});
/** Put a state in place the way a load does: nothing in it is new. */
async function loadState(s: GameData) {
  useGame.setState({ ...initialData(), ...s });
  triggers.emit("chatSettle");
  await settle();
}

let stop: () => void;
beforeAll(() => {
  stop = startNews();
});
afterAll(() => stop());

describe("new marks follow what appears, and nothing else (N2, N3)", () => {
  test("a new chapter marks exactly what appeared in it", async () => {
    for (let c = 0; c < 7; c++) {
      await loadState(at(c));
      expect(state().fresh, `chapter ${c} start`).toEqual([]);
      const before = new Set(newsSources(state()));
      state().advance(c + 1);
      await settle();
      const now = newsSources(state());
      const appeared = now.filter((k) => !before.has(k));
      expect(new Set(state().fresh), `chapter ${c} -> ${c + 1}`).toEqual(
        new Set(appeared),
      );
    }
  });

  test("marks are the same when nothing is known about which items are clues", () => {
    // The same items with every clue marker removed.
    const stripped: ContentItem[] = content.map((i) => {
      const copy = { ...i };
      delete copy.evidenceId;
      delete copy.event;
      return copy;
    });
    for (let c = 0; c <= 7; c++) {
      const s = { ...at(c), mounted: c === 7 };
      expect(newsSources(s, stripped), `chapter ${c}`).toEqual(
        newsSources(s, content),
      );
      // And the marks a step would make are the same, item for item.
      const next = { ...s, chapter: Math.min(7, c + 1) };
      expect(
        nextFresh([], newsSources(s, stripped), newsSources(next, stripped)),
      ).toEqual(nextFresh([], newsSources(s), newsSources(next)));
    }
  });

  test("the news code never reads which items matter", () => {
    for (const file of [
      "src/content/news.ts",
      "src/engine/systems/news.ts",
      "src/engine/os/NewsDot.tsx",
    ]) {
      const src = readFileSync(file, "utf8");
      // No module that knows the story's answers is imported...
      for (const m of src.matchAll(/from "([^"]+)"/g))
        expect(m[1], file).not.toMatch(
          /evidence|deductions|pins|canon|endings|progression|reveal|people/,
        );
      // ...and no field that marks an item as one is read.
      expect(src, file).not.toMatch(/evidence(Id|ById)?|mustDo|accepts|answer/);
      expect(src, `${file} names a content id`).not.toMatch(/E_[A-Z]/);
    }
  });

  test("a step marks every newly visible thing of a kind, never a chosen few", () => {
    const before = ["Postbox::a", "Relay::b"];
    const now = [
      "Postbox::a",
      "Relay::b",
      "Postbox::c",
      "Postbox::d",
      "My Files::folder:X",
    ];
    expect(nextFresh([], before, now)).toEqual([
      "Postbox::c",
      "Postbox::d",
      "My Files::folder:X",
    ]);
    // Marks whose thing is gone are dropped; marks still standing are kept.
    expect(nextFresh(["Postbox::a", "Relay::gone"], now, now)).toEqual([
      "Postbox::a",
    ]);
  });

  test("a tool unlock marks its console tile and the app it changes", async () => {
    await loadState(at(2));
    expect(state().toolAvailable("Metadata Inspector")).toBe(false);
    state().flag("threadTagged");
    await settle();
    const fresh = state().fresh;
    expect(fresh).toContain(newsKey("Console", "Metadata Inspector"));
    for (const app of toolAffects["Metadata Inspector"])
      expect(fresh).toContain(newsKey(app, toolNewsId("Metadata Inspector")));
  });

  test("the Decryptor marks Notes", async () => {
    await loadState(at(5));
    state().perform([{ unlockTool: "Decryptor" }]);
    useGame.setState({
      deductionsSolved: [...state().deductionsSolved, "D5.1"],
    });
    await settle();
    expect(state().fresh).toContain(newsKey("Notes", toolNewsId("Decryptor")));
    expect(placeHasNews(state().fresh, "Notes")).toBe(true);
  });

  test("a new drive and a hidden folder are marked in My Files", async () => {
    await loadState(at(4));
    state().flag("showHidden");
    await settle();
    const folders = state().fresh.filter((k) =>
      k.startsWith("My Files::folder:"),
    );
    expect(folders.length).toBeGreaterThan(0);
    await loadState(at(7));
    state().mount();
    await settle();
    expect(state().fresh).toContain(newsKey("My Files", "folder:T:"));
  });

  test("opening clears a mark: the item, the folder, the tile, the app", async () => {
    await loadState(at(2));
    state().flag("threadTagged");
    await settle();
    useGame.setState({ fresh: [...state().fresh, newsKey("Postbox", "m1")] });
    state().openEvidence("m1");
    expect(state().fresh).not.toContain(newsKey("Postbox", "m1"));
    state().seen(newsKey("Console", "Metadata Inspector"));
    expect(state().fresh).not.toContain(
      newsKey("Console", "Metadata Inspector"),
    );
    state().seenApp("Postbox");
    expect(placeHasNews(state().fresh, "Postbox")).toBe(false);
    // The pure helpers agree.
    expect(clearOpened(["Relay::x", "Postbox::y"], "x")).toEqual([
      "Postbox::y",
    ]);
    expect(clearApp(["Notes::tool:Decryptor", "Notes::n1"], "Notes")).toEqual([
      "Notes::n1",
    ]);
    expect(clearApp(["Desktop::TIDEPOOL"], "TIDEPOOL")).toEqual([]);
  });

  test("a load marks nothing; Chapter Select marks only what the chapter's puzzles arrive with", async () => {
    await loadState(at(1));
    expect(state().fresh).toEqual([]);
    useGame.setState({ ...initialData() });
    expect(state().load({ state: pickData(at(6)), version: 1 })).toBe(true);
    await settle();
    expect(state().fresh).toEqual([]);
    for (let c = 0; c <= 7; c++) {
      await state().startAtChapter(c);
      await settle();
      expect(state().fresh, `chapter ${c}`).toEqual(puzzleDots(c));
      expect(new Set(state().appNews), `chapter ${c}`).toEqual(
        new Set(puzzleDots(c).map((k) => k.split("::")[0])),
      );
    }
    expect(puzzleDots(3).length).toBeGreaterThan(0);
    // A save's own marks come back with it.
    const saved = {
      ...pickData(at(2)),
      fresh: [newsKey("Console", "Recovery")],
    };
    expect(state().load({ state: saved, version: 1 })).toBe(true);
    await settle();
    expect(state().fresh).toEqual([newsKey("Console", "Recovery")]);
  });

  test("every console tool that changes an app names a real app", () => {
    for (const [tool, apps] of Object.entries(toolAffects)) {
      expect(Object.keys(toolUnlocks)).toContain(tool);
      for (const app of apps) expect(startMenuApps(true)).toContain(app);
    }
  });
});

describe("app icon dots clear when the app is opened (D5)", () => {
  test("a new chapter dots exactly the apps that gained marks", async () => {
    for (let c = 0; c < 7; c++) {
      await loadState(at(c));
      expect(state().appNews, `chapter ${c} start`).toEqual([]);
      state().advance(c + 1);
      await settle();
      const places = new Set(state().fresh.map((k) => k.split("::")[0]));
      expect(new Set(state().appNews), `chapter ${c} -> ${c + 1}`).toEqual(
        places,
      );
    }
  });

  test("opening an app clears its icon dot; each new item keeps its mark until opened", async () => {
    await loadState(at(4));
    state().flag("showHidden");
    await settle();
    const folders = state().fresh.filter((k) => k.startsWith("My Files::"));
    expect(folders.length).toBeGreaterThan(1);
    expect(appHasNews(state().fresh, state().appNews, "My Files")).toBe(true);
    state().seenApp("My Files");
    expect(appHasNews(state().fresh, state().appNews, "My Files")).toBe(false);
    // The items inside are still new, one by one.
    expect(state().fresh.filter((k) => k.startsWith("My Files::"))).toEqual(
      folders,
    );
    state().seen(folders[0]);
    expect(state().fresh).not.toContain(folders[0]);
    expect(state().fresh).toContain(folders[1]);
    // Something else arriving later dots the icon again.
    await loadState({ ...at(7), fresh: [], appNews: [] });
    state().mount();
    await settle();
    expect(appHasNews(state().fresh, state().appNews, "My Files")).toBe(true);
  });

  test("a tool's mark on the app it changes clears with the app's icon dot", async () => {
    await loadState(at(2));
    state().flag("threadTagged");
    await settle();
    for (const app of toolAffects["Metadata Inspector"]) {
      expect(appHasNews(state().fresh, state().appNews, app), app).toBe(true);
      state().seenApp(app);
      expect(appHasNews(state().fresh, state().appNews, app), app).toBe(false);
      expect(placeHasNews(state().fresh, app), app).toBe(false);
    }
    // The console tile is an item of its own and keeps its mark.
    expect(state().fresh).toContain(newsKey("Console", "Metadata Inspector"));
  });

  test("things arriving in the app in front don't dot its icon", async () => {
    await loadState(at(4));
    const stop = setLookingAt(() => "My Files");
    try {
      state().flag("showHidden");
      await settle();
    } finally {
      stop();
    }
    expect(placeHasNews(state().fresh, "My Files")).toBe(true);
    expect(state().appNews).not.toContain("My Files");
  });

  test("icon dots follow the marks alone (clue-neutral)", () => {
    // Pure: a place is dotted when it gains any mark, whatever the item.
    expect(
      nextAppNews([], ["Postbox::a"], ["Postbox::a", "Relay::b", "Notes::c"]),
    ).toEqual(["Relay", "Notes"]);
    // A place with no marks left is no longer dotted.
    expect(nextAppNews(["Relay", "Postbox"], ["Relay::b"], [])).toEqual([]);
    // Swapping which items are which changes nothing about the dots.
    const a = nextAppNews([], [], ["Postbox::x", "Postbox::y"]);
    const b = nextAppNews([], [], ["Postbox::y", "Postbox::x"]);
    expect(a).toEqual(b);
    for (const file of ["src/content/news.ts", "src/engine/systems/news.ts"])
      expect(readFileSync(file, "utf8")).not.toMatch(/evidence|answer/);
  });

  test("a save from before icon dots exists dots every place it marked", () => {
    const old = {
      ...pickData(at(3)),
      fresh: [newsKey("Console", "Recovery"), newsKey("Postbox", "m1")],
    } as Partial<GameData>;
    delete old.appNews;
    useGame.setState({ ...initialData() });
    expect(state().load({ state: old, version: 1 })).toBe(true);
    expect(new Set(state().appNews)).toEqual(new Set(["Console", "Postbox"]));
    expect(appNewsFrom([])).toEqual([]);
  });
});

describe("chat notifications (N1)", () => {
  beforeEach(() => {
    dismissChatNotice();
    setChatVisible(false);
  });

  test("lines in a burst fold into one toast with a count", () => {
    const first = foldChatNotice(null, 4, 1000);
    expect(first).toMatchObject({
      index: 4,
      count: 1,
      until: 1000 + CHAT_TOAST_MS,
    });
    const second = foldChatNotice(first, 5, 1400);
    expect(second).toMatchObject({ index: 4, count: 2 });
    // A long burst never keeps the toast up past the cap.
    let n = second;
    for (let t = 2000; t < 40000; t += 1000) n = foldChatNotice(n, 6, t);
    expect(n.until - n.shownAt).toBeLessThanOrEqual(CHAT_TOAST_MAX_MS);
    // After it has gone, the next line starts a new toast.
    expect(foldChatNotice(first, 9, first.until + 1)).toMatchObject({
      index: 9,
      count: 1,
    });
  });

  test("a closed chat announces the line and counts it unread", () => {
    useGame.setState({
      ...initialData(),
      chatLog: [
        { who: "Marcus", text: "hello", chapter: 0, at: 0 },
        { who: "Marcus", text: "first line\nsecond line", chapter: 0, at: 5 },
      ],
      chatSeen: 1,
    });
    useChatPace.setState({ shown: 2 });
    chatDelivered(1, 10);
    chatDelivered(1, 10);
    expect(useNotices.getState().chat).toMatchObject({ index: 1, count: 2 });
    expect(unreadCount(state().chatLog, state().chatSeen, 2)).toBe(1);
    // Opening the chat reads everything and clears the toast.
    setChatVisible(true);
    expect(state().chatSeen).toBe(2);
    expect(useNotices.getState().chat).toBeNull();
    // While it is open, new lines are read at once and never announced.
    chatDelivered(1, 20);
    expect(useNotices.getState().chat).toBeNull();
  });

  test("the toast shows the first line, shortened", () => {
    expect(chatPreview("first line\nsecond line")).toBe("first line");
    expect(chatPreview("\n  padded  ")).toBe("padded");
    const long = chatPreview("x".repeat(400));
    expect(long.length).toBeLessThanOrEqual(CHAT_PREVIEW_CHARS);
    expect(long.endsWith("…")).toBe(true);
  });

  test("player lines and typing-only entries are never unread", () => {
    const log = [
      { who: "You" as const, text: "hi", chapter: 0, at: 0 },
      { who: "Marcus" as const, text: "", chapter: 0, at: 0, ghost: true },
      { who: "Marcus" as const, text: "ok", chapter: 0, at: 1 },
    ];
    expect(unreadCount(log, 0, 3)).toBe(1);
    expect(unreadCount(log, 0, 2)).toBe(0);
  });
});

describe("saves stay compatible", () => {
  test("a save from before marks and unread counts loads with everything read", () => {
    const old = pickData(at(3)) as Partial<GameData>;
    delete old.fresh;
    delete old.chatSeen;
    useGame.setState({ ...initialData() });
    expect(state().load({ state: old, version: 1 })).toBe(true);
    expect(state().fresh).toEqual([]);
    expect(state().chatSeen).toBe(state().chatLog.length);
  });

  const backup = join(
    process.cwd(),
    ".scratch",
    "owner-save-backup-2026-11-09",
  );
  test.runIf(existsSync(backup))(
    "the owner's autosave and checkpoint load with no unread lines and no marks",
    async () => {
      const dir = mkdtempSync(join(tmpdir(), "afterword-news-"));
      try {
        for (const name of ["autosave.json", "chapter5.json"]) {
          copyFileSync(join(backup, name), join(dir, name));
          const save = JSON.parse(readFileSync(join(dir, name), "utf8"));
          expect(save.state.fresh).toBeUndefined();
          useGame.setState({ ...initialData() });
          expect(state().load(save), name).toBe(true);
          await settle();
          const s = state();
          expect(s.chapter).toBe(save.state.chapter);
          expect(s.fresh).toEqual([]);
          expect(s.appNews).toEqual([]);
          expect(s.chatSeen).toBe(s.chatLog.length);
          expect(unreadCount(s.chatLog, s.chatSeen, s.chatLog.length)).toBe(0);
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});

describe("Postbox Send says what it waits for (A4)", () => {
  const ids = [...drafts.map((d) => d.id), "E_OWEN_DRAFT"];

  test("before the end every draft reads the same", () => {
    for (let c = 0; c <= 6; c++) {
      const notes = new Set(
        ids.map((id) => JSON.stringify(draftSendState(id, at(c)))),
      );
      expect(notes.size, `chapter ${c}`).toBe(1);
      expect(draftSendState(ids[0], at(c))).toEqual({
        ready: false,
        note: SEND_NOTES.early,
      });
    }
  });

  test("the last chapter says what is still needed, then opens", () => {
    const s = at(7);
    expect(draftSendState("E_OWEN_DRAFT", s).note).toBe(SEND_NOTES.beforeMount);
    const mounted = { ...s, mounted: true };
    expect(draftSendState("E_OWEN_DRAFT", mounted).note).toBe(
      SEND_NOTES.beforeWipe,
    );
    const wiping = { ...mounted, wipeSeconds: 200 };
    expect(draftSendState("E_OWEN_DRAFT", wiping)).toEqual({
      ready: true,
      note: SEND_NOTES.ready,
    });
    for (const d of drafts) {
      expect(draftSendAction(d.id)).toBeNull();
      expect(draftSendState(d.id, wiping).ready).toBe(false);
    }
    expect(evidenceById.E_OWEN_DRAFT.folder).toBe("Drafts");
  });

  test("the notes are plain words: no hidden names, files or passwords", () => {
    for (const note of Object.values(SEND_NOTES)) {
      expect(note).not.toMatch(/\.(wav|mp4|pdf|txt)\b/);
      expect(note).not.toMatch(/[A-Z]{4,}\d/);
    }
  });

  test("a toast says so when sending opens", async () => {
    await loadState({ ...at(7), mounted: true });
    useGame.setState({ toastText: "" });
    state().startWipe();
    expect(state().toastText).toBe(SEND_OPEN_TOAST);
    expect(storyRules.some((r) => r.id === "ch7.wipeStarted")).toBe(true);
  });
});

describe("the chat can always be reopened (A5)", () => {
  test("from the Start menu, the taskbar, the tray and the console", () => {
    expect(startMenuApps(false)).toContain("Chat");
    const taskbar = readFileSync("src/engine/os/Taskbar.tsx", "utf8");
    expect(taskbar).toMatch(/className=\{`task-chat/);
    expect(taskbar).toMatch(
      /tray-aftie[\s\S]*onClick=\{\(\) => open\("Chat"\)\}/,
    );
    const console = readFileSync("src/console/ExecutorConsole.tsx", "utf8");
    expect(console).toMatch(
      /console-chat[\s\S]*onClick=\{\(\) => open\("Chat"\)\}/,
    );
  });
});

test("the news system can be synced by hand", () => {
  expect(() => syncNews()).not.toThrow();
});

describe("desktop file icons from the desktop's own files", () => {
  test("match the icons worked out from the whole device, in every chapter and after a rename or a throw", () => {
    let seen = 0;
    for (let chapter = 0; chapter <= 7; chapter++) {
      const s = chapterStartState(chapter, initialData());
      const id = desktopFileIds[0];
      for (const variant of [
        s,
        { ...s, renamed: { ...s.renamed, [id]: "renamed.txt" } },
        { ...s, trashed: [...s.trashed, id] },
      ]) {
        const v = viewOf(variant);
        const whole = desktopFileNodes(fsView(v).files);
        expect(desktopFiles(v)).toEqual(whole);
        seen += whole.length;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
