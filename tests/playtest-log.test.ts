// The opt-in offline playtest log (round 14, P1): what counts as active play,
// what is recorded and when, that older settings files load with it off, and
// that a full run's report holds no story text. Ids and numbers only; no
// story prose lives in this file.
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { canon } from "../src/content/canon";
import { content } from "../src/content";
import { beats, lineText } from "../src/content/chat";
import { acceptedCards, deductions } from "../src/content/deductions";
import { evidence } from "../src/content/evidence";
import { people } from "../src/content/people";
import { chatPinId } from "../src/content/pins";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import {
  defaultSettings,
  initialData,
  useGame,
} from "../src/engine/state/store";
import { askHint, HINT_TIERS } from "../src/engine/systems/hints";
import {
  addActiveSecond,
  addProgress,
  durationLabel,
  emptyPlaytestLog,
  IDLE_AFTER_SECONDS,
  isActivePlay,
  playtestReport,
  QUESTION_IDS,
  readPlaytestLog,
  REPORT_TEXT,
  secondsSinceProgress,
} from "../src/engine/systems/playtest";
import {
  ACTIVITY_EVENTS,
  loadPlaytest,
  playtestEvent,
  playtestSecond,
  startPlaytestRecorder,
  usePlaytest,
} from "../src/engine/systems/playtestRecorder";
import { triggers } from "../src/engine/systems/triggers";
import { PlaytestLog } from "../src/apps/Settings/Settings";

const state = () => useGame.getState();
const log = () => usePlaytest.getState().log;
const withLog = (on: boolean) => ({
  settings: { ...defaultSettings, playtestLog: on },
});
/** A started run of the player's own assignment at the start of `chapter`. */
function startAt(chapter: number, on = true) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    ...withLog(on),
    run: "main",
    started: true,
  });
}
/** Pin every card of a page and solve it through the store. */
function solvePage(id: string) {
  const d = deductions.find((x) => x.id === id)!;
  const answers = d.slots.map((slot) => {
    if (slot.type !== "card") return slot.answer;
    const pinned = acceptedCards(slot).find((c) =>
      state().evidence.includes(c),
    );
    if (pinned) return pinned;
    const bubble = state().chatLog.findIndex(
      (m) => m.evidenceId === slot.answer,
    );
    state().pin(bubble >= 0 ? chatPinId(bubble) : slot.answer);
    return slot.answer;
  });
  expect(state().solve(id, answers), id).toBe(true);
}
const seconds = (n: number) => {
  for (let i = 0; i < n; i++) playtestSecond(true);
};

// The recorder hears the game through the trigger bus, as in the app.
const stopBus = triggers.subscribe(playtestEvent);
afterAll(() => stopBus());
beforeEach(() => {
  useGame.setState({ ...initialData() });
  loadPlaytest(undefined);
});

describe("what counts as active play", () => {
  test("on screen, in front and used within the idle limit", () => {
    const base = { visible: true, focused: true, secondsSinceInput: 0 };
    expect(isActivePlay(base)).toBe(true);
    expect(
      isActivePlay({ ...base, secondsSinceInput: IDLE_AFTER_SECONDS - 1 }),
    ).toBe(true);
    expect(
      isActivePlay({ ...base, secondsSinceInput: IDLE_AFTER_SECONDS }),
    ).toBe(false);
    expect(isActivePlay({ ...base, visible: false })).toBe(false);
    expect(isActivePlay({ ...base, focused: false })).toBe(false);
    expect(IDLE_AFTER_SECONDS).toBe(180);
    expect(isActivePlay({ ...base, secondsSinceInput: 179 })).toBe(true);
    expect(isActivePlay({ ...base, secondsSinceInput: 180 })).toBe(false);
  });
  test("an inactive second, the option off, or a replay records nothing", () => {
    startAt(1, true);
    playtestSecond(false);
    expect(log().activeSeconds).toBe(0);
    startAt(1, false);
    seconds(5);
    expect(log().activeSeconds).toBe(0);
    useGame.setState({
      ...chapterStartState(1, initialData()),
      ...withLog(true),
      run: "select",
      started: true,
    });
    seconds(5);
    expect(log().activeSeconds).toBe(0);
    startAt(1, true);
    useGame.setState({ completedWith: "E0" });
    seconds(5);
    expect(log().activeSeconds).toBe(0);
  });
  test("durations never look like a clock time", () => {
    expect(durationLabel(0)).toBe("0 s");
    expect(durationLabel(59)).toBe("59 s");
    expect(durationLabel(65)).toBe("1 min 05 s");
    expect(durationLabel(3725)).toBe("1 h 02 min");
    for (const n of [0, 61, 600, 3599, 3600, 86400])
      expect(durationLabel(n)).not.toMatch(/\d:\d/);
  });
});

describe("the recorder's idle limit in the running game", () => {
  /** A stand-in browser window: events, focus and visibility. */
  function fakeBrowser() {
    const win = new EventTarget(),
      doc = Object.assign(new EventTarget(), {
        visibilityState: "visible",
        hasFocus: () => true,
      });
    const g = globalThis as Record<string, unknown>;
    const before = { window: g.window, document: g.document };
    g.window = win;
    g.document = doc;
    return {
      win,
      restore() {
        g.window = before.window;
        g.document = before.document;
      },
    };
  }
  /** Run the recorder for `n` clock seconds; returns active seconds added. */
  function run(n: number) {
    const from = log().activeSeconds;
    vi.advanceTimersByTime(n * 1000);
    return log().activeSeconds - from;
  }
  function withRecorder(body: (win: EventTarget) => void) {
    vi.useFakeTimers({ now: 0 });
    const browser = fakeBrowser();
    startAt(1, true);
    const stop = startPlaytestRecorder(() => true);
    try {
      body(browser.win);
    } finally {
      stop();
      browser.restore();
      vi.useRealTimers();
    }
  }

  test("play counts up to 179 s after the last input and stops at 180 s", () =>
    withRecorder(() => {
      expect(run(179)).toBe(179);
      expect(run(1)).toBe(0);
      expect(run(60)).toBe(0);
    }));

  test("scrolling in any window counts as being there", () =>
    withRecorder((win) => {
      expect(ACTIVITY_EVENTS).toContain("scroll");
      run(200);
      // A scroll event from an app window's list or reader.
      win.dispatchEvent(new Event("scroll"));
      expect(run(179)).toBe(179);
      expect(run(5)).toBe(0);
    }));

  test("a recording or video playing counts as being there", () =>
    withRecorder(() => {
      run(200);
      // Players report their position while playing, every second or less.
      for (let i = 0; i < 300; i++) {
        state().playback("episode1", i);
        expect(run(1)).toBe(1);
      }
      // Stopped: the idle limit runs from the last reported position.
      expect(run(178)).toBe(178);
      expect(run(5)).toBe(0);
    }));

  test("mouse and keyboard still count", () =>
    withRecorder((win) => {
      run(200);
      for (const type of ["pointermove", "keydown", "wheel", "pointerdown"]) {
        win.dispatchEvent(new Event(type));
        expect(run(3), type).toBe(3);
        run(200);
      }
    }));
});

describe("what is recorded", () => {
  test("time per chapter and the longest stretch without progress", () => {
    let l = emptyPlaytestLog();
    for (let i = 0; i < 30; i++) l = addActiveSecond(l, 1);
    l = addProgress(l, 1);
    for (let i = 0; i < 10; i++) l = addActiveSecond(l, 1);
    l = addProgress(l, 2);
    for (let i = 0; i < 50; i++) l = addActiveSecond(l, 2);
    expect(l.activeSeconds).toBe(90);
    expect(l.chapters["1"]).toEqual({ activeSeconds: 40, longestStall: 30 });
    expect(l.chapters["2"]).toEqual({ activeSeconds: 50, longestStall: 50 });
    expect(secondsSinceProgress(l)).toBe(50);
    expect(l.chapter).toBe(2);
  });
  test("hints, wrong solves, pins and solves through the real store", () => {
    startAt(1);
    seconds(20);
    const [first] = deductions.filter((d) => d.chapter === 1);
    askHint(first.id);
    askHint(first.id);
    expect(log().hints[first.id]).toBe(2);
    expect(state().solve(first.id, [])).toBe(false);
    expect(log().wrongSolves[first.id]).toBe(1);
    expect(secondsSinceProgress(log())).toBe(20);
    solvePage(first.id);
    expect(log().solved).toEqual([first.id]);
    expect(secondsSinceProgress(log())).toBe(0);
    seconds(7);
    expect(secondsSinceProgress(log())).toBe(7);
    expect(log().chapters["1"].activeSeconds).toBe(27);
  });
  test("asking after the last hint tier does not count again", () => {
    startAt(2);
    const [page] = deductions.filter((d) => d.chapter === 2);
    for (let i = 0; i < HINT_TIERS + 2; i++) askHint(page.id);
    expect(log().hints[page.id]).toBe(HINT_TIERS);
  });
  test("nothing is recorded while the option is off", () => {
    startAt(1, false);
    const [page] = deductions.filter((d) => d.chapter === 1);
    askHint(page.id);
    state().solve(page.id, []);
    solvePage(page.id);
    expect(log()).toEqual(emptyPlaytestLog());
  });
});

describe("stored logs and older profiles", () => {
  test("a missing or damaged log loads empty; unknown entries are dropped", () => {
    for (const raw of [undefined, null, 3, "x", [], {}])
      expect(readPlaytestLog(raw)).toEqual(emptyPlaytestLog());
    const read = readPlaytestLog({
      activeSeconds: 100,
      chapters: {
        "1": { activeSeconds: 60, longestStall: 20 },
        x: {},
        "9": {},
      },
      hints: { "D1.1": 2, "not a question": 4, "D1.2": -1 },
      wrongSolves: { "D1.1": "3" },
      solved: ["D1.1", "D1.1", "something else", 7],
      lastProgressAt: 500,
      chapter: 12,
    });
    expect(read.chapters).toEqual({
      "1": { activeSeconds: 60, longestStall: 20 },
    });
    expect(read.hints).toEqual({ "D1.1": 2 });
    expect(read.wrongSolves).toEqual({});
    expect(read.solved).toEqual(["D1.1"]);
    expect(read.lastProgressAt).toBe(100);
    expect(read.chapter).toBeNull();
    // A stored log round-trips unchanged.
    expect(readPlaytestLog(JSON.parse(JSON.stringify(read)))).toEqual(read);
  });
  /** Settings as the app merges a stored file over the defaults. */
  const merged = (stored: object) => ({ ...defaultSettings, ...stored });
  test("a settings file from before the log loads with it off", () => {
    const old = {
      master: 70,
      music: 0,
      sfx: 81,
      ambience: 61,
      voice: 98,
      textSize: 100,
      transcriptSpeed: "normal",
      reduceMotion: false,
      reduceFlashing: false,
      crt: false,
      fullscreen: false,
      bootSeen: true,
    };
    expect(defaultSettings.playtestLog).toBe(false);
    expect(merged(old).playtestLog).toBe(false);
    useGame.setState({
      ...initialData(),
      settings: merged(old),
      started: true,
    });
    seconds(5);
    expect(log().activeSeconds).toBe(0);
  });
  const backup = join(".scratch", "owner-save-backup-2026-11-09");
  const temp: string[] = [];
  afterAll(() =>
    temp.forEach((d) => rmSync(d, { recursive: true, force: true })),
  );
  test.runIf(existsSync(join(backup, "settings.json")))(
    "the owner's backup settings and saves still load with the log off",
    () => {
      const dir = mkdtempSync(join(tmpdir(), "afterword-playtest-"));
      temp.push(dir);
      for (const file of ["settings.json", "autosave.json", "chapter5.json"])
        if (existsSync(join(backup, file)))
          copyFileSync(join(backup, file), join(dir, file));
      const stored = JSON.parse(
        readFileSync(join(dir, "settings.json"), "utf8"),
      );
      expect(stored.playtestLog).toBeUndefined();
      const settings = merged(stored);
      expect(settings.playtestLog).toBe(false);
      // Her profile has no playtest.json: an empty log.
      loadPlaytest(null);
      expect(log()).toEqual(emptyPlaytestLog());
      for (const file of ["autosave.json", "chapter5.json"]) {
        if (!existsSync(join(dir, file))) continue;
        useGame.setState({ ...initialData(), settings });
        expect(
          state().load(JSON.parse(readFileSync(join(dir, file), "utf8"))),
          file,
        ).toBe(true);
        expect(state().settings.playtestLog).toBe(false);
        useGame.setState({ started: true });
        seconds(3);
        const [page] = deductions.filter((d) => d.chapter === state().chapter);
        if (page) askHint(page.id);
        expect(log()).toEqual(emptyPlaytestLog());
      }
    },
  );
});

describe("the report", () => {
  test("an empty log says so", () => {
    const text = playtestReport(emptyPlaytestLog(), "1.0.0");
    expect(text).toContain(REPORT_TEXT.none);
    expect(text).toContain("1.0.0");
  });
  test("a version that is not a version number is left out", () => {
    expect(playtestReport(emptyPlaytestLog(), "not a version")).not.toContain(
      "not a version",
    );
  });

  /** Every chapter played, every hint asked, a wrong solve on every page. */
  function fullRun() {
    for (let chapter = 0; chapter <= 7; chapter++) {
      startAt(chapter);
      seconds(30 + chapter * 7);
      for (const d of deductions.filter((x) => x.chapter === chapter)) {
        for (let i = 0; i < HINT_TIERS; i++) askHint(d.id);
        expect(state().solve(d.id, [])).toBe(false);
        seconds(11);
        solvePage(d.id);
        seconds(3);
      }
    }
    return playtestReport(log(), "1.0.0");
  }

  test("a full run's report covers every chapter and question", () => {
    const text = fullRun();
    for (let c = 0; c <= 7; c++) expect(text).toContain(`Chapter ${c}:`);
    for (const id of QUESTION_IDS)
      expect(text).toContain(`${id}: solved; 3 hints; 1 wrong solve`);
    expect(log().solved).toEqual(QUESTION_IDS);
  });

  /** Every piece of story text the game holds. */
  function storyText() {
    const out = new Set<string>();
    const add = (v: unknown) => {
      if (typeof v === "string" && v.trim()) out.add(v.trim());
    };
    const walk = (v: unknown): void => {
      if (typeof v === "string") add(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    for (const e of evidence) {
      add(e.title);
      add(e.body);
      add(e.evidenceId);
      walk(e.meta);
    }
    for (const c of content) {
      add(c.title);
      add(c.body);
      add(c.folder);
      walk(c.meta);
    }
    for (const d of deductions) {
      add(d.title);
      add(d.sentence);
      add(d.question);
      add(d.fact);
      walk(d.hints);
      for (const slot of d.slots) {
        add(slot.answer);
        if (slot.type === "word") walk(slot.options);
        else walk(acceptedCards(slot));
      }
    }
    for (const beat of beats) {
      for (const line of beat.lines) add(lineText(line));
      for (const choice of beat.choices ?? []) {
        add(choice.label);
        add(choice.say);
        for (const line of choice.reply ?? []) add(lineText(line));
      }
    }
    walk(people);
    walk(canon);
    return [...out];
  }

  test("a full run's report holds no story text", () => {
    const text = fullRun();
    const lower = text.toLowerCase();
    // 1. Take away the fixed report text: only numbers, question ids, the
    //    version and punctuation may be left.
    let rest = text;
    for (const fixed of Object.values(REPORT_TEXT))
      for (const word of fixed.split(/\s+/))
        rest = rest.replace(
          new RegExp(
            `(^|\\s)${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[\\s:;,.]|$)`,
            "gm",
          ),
          "$1",
        );
    const leftover = rest
      .split(/[\s:;,]+/)
      .map((t) => t.replace(/\.$/, ""))
      .filter(Boolean);
    for (const token of leftover)
      expect(token, "unexpected text in the report").toMatch(
        /^(\d+|D\d\.\d|1\.0\.0)$/,
      );
    // 2. No title, sentence, name, answer, chat line or canon value appears.
    const vocabulary = new Set(
      Object.values(REPORT_TEXT)
        .join(" ")
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter(Boolean),
    );
    const story = storyText();
    expect(story.length).toBeGreaterThan(500);
    const hits = story.filter((s) => {
      const words = s
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter(Boolean);
      // Text made only of the report's own words (a single common word, a
      // number) cannot carry story.
      if (!words.length || words.every((w) => vocabulary.has(w))) return false;
      // Question ids are the report's subject (content refers to them too).
      if (QUESTION_IDS.includes(s)) return false;
      const escaped = s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(lower);
    });
    expect(hits, "story text found in the report").toEqual([]);
    // 3. Not even one distinctive story word: every word in the report is
    //    one of the report's own.
    const reportWords = lower.split(/[^a-z]+/).filter((w) => w.length > 1);
    expect(reportWords.filter((w) => !vocabulary.has(w))).toEqual([]);
  });
});

describe("the Settings page", () => {
  test("the playtest log is off and has nothing to copy by default", () => {
    useGame.setState({ ...initialData() });
    const html = renderToStaticMarkup(createElement(PlaytestLog));
    expect(html).toContain("Record a playtest log");
    const box = /<span>Record a playtest log<\/span><input([^>]*)>/.exec(html);
    expect(box, "checkbox").toBeTruthy();
    expect(box![1]).not.toContain("checked");
    expect(html).toMatch(
      /<button disabled="">Copy my playtest report<\/button>/,
    );
    expect(html).toContain("Nothing recorded yet.");
  });
  test("with something recorded, the report can be copied", () => {
    startAt(1);
    seconds(65);
    const html = renderToStaticMarkup(createElement(PlaytestLog));
    expect(html).toMatch(/<button>Copy my playtest report<\/button>/);
    expect(html).toContain("Recorded so far: 1 min 05 s of active play");
  });
});
