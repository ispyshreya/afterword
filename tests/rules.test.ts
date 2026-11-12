// The rule engine and its actions (BUILD_SPEC section 7, "Trigger system").
// Rules are looked up by id; no story prose in this file.
import { isWatched } from "../src/engine/systems/watch";
import { beforeEach, describe, expect, test } from "vitest";
import { storyRules } from "../src/content/chapters";
import {
  Action,
  chapterRules,
  GameEvent,
  matches,
  meets,
  Rule,
  RuleState,
} from "../src/content/rules";
import { lockEvents, hearthLog } from "../src/content/smarthome";
import { contentById } from "../src/content";
import { initialData, slotKey, useGame } from "../src/engine/state/store";
import { runRules } from "../src/engine/systems/rules";
import { triggers } from "../src/engine/systems/triggers";
import { readSaves } from "../src/engine/state/saves";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { toolsForChapter } from "../src/engine/systems/tools";

const state = () => useGame.getState();
beforeEach(() => {
  useGame.setState({ ...initialData(), started: true });
});
const rule = (id: string) => storyRules.find((r) => r.id === id)!;
/** Fire the event a rule waits for, in its own chapter. */
function trigger(id: string, extra: Partial<GameEvent> = {}) {
  const r = rule(id);
  const scope = r.when.chapter;
  const chapter =
    typeof scope === "number" ? scope : (scope?.min ?? state().chapter);
  useGame.setState({ chapter });
  const ids = r.when.id;
  state().fire({
    type: r.when.event,
    id: Array.isArray(ids) ? ids[0] : ids,
    value: r.when.value,
    app: r.when.app,
    seconds: r.when.seconds ?? r.when.atLeast,
    idle: r.when.idle,
    ...extra,
  });
}
const marcus = () => state().chatLog.filter((m) => m.who === "Marcus");

const blank: RuleState = {
  chapter: 0,
  flags: [],
  deductionsSolved: [],
  evidence: [],
  openedFiles: {},
  chatLog: [],
  chatChoices: [],
  closedAccounts: [],
  tags: {},
  mounted: false,
  mountSeconds: 0,
  lockdownAt: null,
  objectivesDone: [],
  extraObjectives: [],
  photosTagged: [],
};

describe("matching", () => {
  const r = (when: Rule["when"]): Rule => ({ id: "t", when, do: [] });
  test("event, id lists, excluded ids and values", () => {
    const x = r({ event: "fileOpened", id: ["a", "b"] });
    expect(matches(x, { type: "fileOpened", id: "b" }, 0)).toBe(true);
    expect(matches(x, { type: "fileOpened", id: "c" }, 0)).toBe(false);
    expect(matches(x, { type: "appOpened", id: "a" }, 0)).toBe(false);
    const y = r({ event: "reportSubmitted", notId: ["a"] });
    expect(matches(y, { type: "reportSubmitted", id: "a" }, 0)).toBe(false);
    expect(matches(y, { type: "reportSubmitted", id: "z" }, 0)).toBe(true);
    const z = r({ event: "toolUsed", id: "T", value: "on" });
    expect(matches(z, { type: "toolUsed", id: "T", value: "off" }, 0)).toBe(
      false,
    );
  });
  test("chapter scope: exact by default, ranges when declared", () => {
    const [own] = chapterRules(3, [r({ event: "appOpened" })]);
    expect(matches(own, { type: "appOpened" }, 3)).toBe(true);
    expect(matches(own, { type: "appOpened" }, 4)).toBe(false);
    const [from] = chapterRules(3, [
      r({ event: "appOpened", chapter: { min: 3 } }),
    ]);
    expect(matches(from, { type: "appOpened" }, 2)).toBe(false);
    expect(matches(from, { type: "appOpened" }, 7)).toBe(true);
  });
  test("search queries, playback positions and idle time", () => {
    const q = r({ event: "searchRun", query: "Tide" });
    expect(matches(q, { type: "searchRun", value: "low tide pod" }, 0)).toBe(
      true,
    );
    expect(matches(q, { type: "searchRun", value: "harbor" }, 0)).toBe(false);
    const p = r({ event: "playback", id: "f", atLeast: 10 });
    expect(matches(p, { type: "playback", id: "f", seconds: 9 }, 0)).toBe(
      false,
    );
    expect(matches(p, { type: "playback", id: "f", seconds: 12 }, 0)).toBe(
      true,
    );
    const i = r({ event: "timeInChapter", idle: 360 });
    expect(matches(i, { type: "timeInChapter", idle: 360 }, 0)).toBe(true);
    expect(matches(i, { type: "timeInChapter", idle: 361 }, 0)).toBe(false);
  });
  test("conditions", () => {
    const s = { ...blank, chapter: 4, flags: ["f"], closedAccounts: ["x"] };
    expect(meets({ chapter: 4 }, s)).toBe(true);
    expect(meets({ before: 4 }, s)).toBe(false);
    expect(meets({ notFlag: "f" }, s)).toBe(false);
    expect(meets({ all: [{ flag: "f" }, { closed: "x" }] }, s)).toBe(true);
    expect(meets({ any: [{ flag: "g" }, { not: { flag: "g" } }] }, s)).toBe(
      true,
    );
    expect(meets({ lockdown: false }, s)).toBe(true);
    expect(
      meets({ mountedFor: 5 }, { ...s, mounted: true, mountSeconds: 5 }),
    ).toBe(true);
  });
});

describe("the engine", () => {
  test("fired rules are written to the trigger log", () => {
    const before = triggers.firedRules().length;
    trigger("ch1.deletionsPinned");
    const log = triggers.firedRules();
    expect(log.length).toBeGreaterThan(before);
    expect(log.at(-1)!.id).toBe("ch1.deletionsPinned");
    expect(log.at(-1)!.value).toBe("evidencePinned");
  });

  test("once-only rules fire once", () => {
    trigger("ch1.deletionsPinned");
    const n = marcus().length;
    trigger("ch1.deletionsPinned");
    expect(marcus().length).toBe(n);
    expect(state().firedRules).toContain("ch1.deletionsPinned");
  });

  test("rules are scoped by the chapter the event happened in", () => {
    const seen: string[] = [];
    const rules = chapterRules(2, [
      { id: "a", when: { event: "appOpened" }, do: [{ advanceChapter: true }] },
      { id: "b", when: { event: "appOpened" }, do: [{ sfx: "pin" }] },
    ]);
    useGame.setState({ chapter: 2 });
    const host = {
      state: () => state(),
      markFired: () => {},
      run: (a: Action, r: Rule) => {
        seen.push(r.id);
        if ("advanceChapter" in a) useGame.setState({ chapter: 3 });
      },
    };
    runRules({ type: "appOpened" }, host, rules);
    expect(seen).toEqual(["a", "b"]);
  });

  test("the spec's nine events all reach the bus", () => {
    const types = new Set<string>();
    const off = triggers.subscribe((e) => types.add(e.type));
    useGame.setState({ chapter: 3 });
    state().openEvidence(Object.keys(contentById)[0]);
    state().fire({ type: "appOpened", id: "Notes" });
    state().searched("Postbox", "query");
    state().pin(
      Object.values(contentById).find(
        (i) => i.app === "Notes" && !i.evidenceId,
      )!.id,
    );
    state().solve("D9.9", []);
    state().useTool("Catalog", "Desktop");
    state().tick();
    state().setting("crt", true);
    state().choose("ch0.smalltalk", "advice");
    useGame.setState({ chapter: 3 });
    state().fire({ type: "deductionSolved", id: "none" });
    off();
    for (const t of [
      "fileOpened",
      "appOpened",
      "searchRun",
      "evidencePinned",
      "deductionSolved",
      "chatChoice",
      "toolUsed",
      "timeInChapter",
      "settingChanged",
    ])
      expect(types, t).toContain(t);
  });
});

describe("every action does what it says", () => {
  const run = (a: Action) => state().perform([a]);
  test("flags, tools, files, corruption, notes", () => {
    run({ setFlag: "x" });
    expect(state().flags).toContain("x");
    run({ clearFlag: "x" });
    expect(state().flags).not.toContain("x");
    run({ unlockTool: "Decryptor" });
    expect(state().toolsUnlocked).toContain("Decryptor");
    run({ revealFile: "some_file" });
    expect(state().flags).toContain("revealed:some_file");
    run({ setCorruption: 3 });
    expect(state().corruption).toBe(3);
    run({ notebookNote: "n" });
    run({ notebookNote: "n" });
    expect(state().notebookNotes).toEqual(["n"]);
    run({ readPriya: "p" });
    expect(state().priyaNotes).toEqual(["p"]);
  });
  test("chat, timed evidence lines and toasts", () => {
    run({ chat: "ch5.forwarded" });
    expect(marcus().length).toBe(2);
    const line = storyRules.find((r) => r.id.endsWith(".open"))!.do[0] as {
      sayEvidence: string;
      delay: number;
    };
    run({ sayEvidence: line.sayEvidence, delay: 10 });
    expect(state().pendingChats).toHaveLength(1);
    run({ toast: "hello" });
    expect(state().toastText).toBe("hello");
  });
  test("objectives", () => {
    run({
      addObjective: {
        id: "o",
        text: "Do a thing",
        counter: { of: { flags: ["y"] }, target: 1 },
      },
    });
    expect(state().extraObjectives.map((o) => o.id)).toEqual(["o"]);
    run({ completeObjective: "o2" });
    expect(state().objectivesDone).toEqual(["o2"]);
  });
  test("LED and set pieces go to the visual layer", () => {
    const seen: string[] = [];
    const off = triggers.subscribe((e) =>
      seen.push(`${e.type}:${e.id}:${e.value ?? ""}`),
    );
    run({ ledBlink: 2, hold: 900 });
    run({ playSetPiece: "flicker" });
    run({ sfx: "pin" });
    off();
    expect(seen).toContain("led:2:900");
    expect(seen).toContain("setPiece:flicker:");
  });
  test("lockdown starts once", () => {
    useGame.setState({ playtimeSeconds: 40 });
    run({ lockdown: true });
    useGame.setState({ playtimeSeconds: 90 });
    run({ lockdown: true });
    expect(state().lockdownAt).toBe(40);
  });
  test("chapter, wipe and ending", () => {
    run({ advanceChapter: true });
    expect(state().chapter).toBe(1);
    useGame.setState({ chapter: 7, mounted: true });
    run({ startWipe: true });
    expect(state().wipeSeconds).toBe(300);
    run({ endGame: "A" });
    expect(state().ending).toBe("A");
  });
  test("checkpoint saves the chapter checkpoint slot", async () => {
    useGame.setState({ chapter: 5, playtimeSeconds: 77 });
    run({ checkpoint: true });
    await new Promise((r) => setTimeout(r, 0));
    const saves = await readSaves();
    expect(
      (
        saves[slotKey("chapter5", "main")] as {
          state: { playtimeSeconds: number };
        }
      ).state.playtimeSeconds,
    ).toBe(77);
  });
});

describe("chapter beats", () => {
  test("the prologue queue moves the story on when every task is done", () => {
    state().newGame();
    for (const f of ["consoleOpened", "desktopCataloged"]) state().flag(f);
    state().closeAccount("Streamly");
    state().tick();
    expect(state().chapter).toBe(0);
    const photos = Object.values(contentById)
      .filter((i) => i.app === "Snapshots" && i.chapter === 0)
      .slice(0, 5);
    photos.forEach((p) => state().tag(p.id, "Keep for Family"));
    // The photographs also bring the prologue's required aside, so nothing
    // else has to be asked or done.
    state().tick();
    expect(state().chapter).toBe(1);
  });

  test("a nudge after six idle minutes in early chapters only", () => {
    for (let c = 0; c <= 7; c++) {
      useGame.setState({
        ...initialData(),
        started: true,
        chapter: c,
        playtimeSeconds: 1000,
        lastProgressAt: 1000,
      });
      const before = marcus().length;
      for (let i = 0; i < 360; i++) state().tick();
      expect(marcus().length > before, `chapter ${c}`).toBe(c <= 4);
    }
  });

  test("message thread tagging grants the inspector once", () => {
    useGame.setState({ chapter: 2, toolsUnlocked: toolsForChapter(2, []) });
    const thread = Object.values(contentById).find((i) => i.app === "Relay")!;
    state().tag(thread.folder, "Personal");
    expect(state().flags).toContain("threadTagged");
    const n = marcus().length;
    state().tag(thread.folder, "Financial");
    expect(marcus().length).toBe(n);
    expect(state().toolAvailable("Metadata Inspector")).toBe(true);
  });

  test("the webcam light and a reaction answer the first look at a log entry", () => {
    const seen: string[] = [];
    const off = triggers.subscribe(
      (e) => e.type === "watch" && seen.push("watch"),
    );
    trigger("ch3.unlockSeen");
    trigger("ch3.unlockSeen");
    off();
    // The light comes on as the watched state (engine/systems/watch.ts).
    expect(seen).toEqual(["watch"]);
    expect(isWatched(state())).toBe(true);
    expect(state().openBeats).toContain("ch3.unlockReact");
  });

  test("incident reports: closed case, bounced, forwarded", () => {
    const accused = rule("ch5.accused").when.id as string[];
    const staff = rule("ch5.bounced").when.id as string[];
    useGame.setState({ chapter: 5 });
    state().submitReport(staff[0]);
    expect(state().toastText).toMatch(/bounced/);
    state().submitReport("someone_else");
    expect(state().notebookNotes).toHaveLength(1);
    expect(state().ending).toBeNull();
    state().submitReport(accused[0]);
    expect(state().ending).toBe("E0");
    // After the chapter, naming them is just forwarded.
    useGame.setState({ ...initialData(), started: true, chapter: 6 });
    state().submitReport(accused[0]);
    expect(state().ending).toBeNull();
    expect(state().notebookNotes).toHaveLength(1);
  });

  test("the lockdown speech: four lines, the real clock, either trigger, once", () => {
    for (const first of ["ch6.lockdownOpened", "ch6.lockdownPinned"]) {
      useGame.setState({
        ...initialData(),
        started: true,
        chapter: 6,
        playtimeSeconds: 3725,
        inGameClock: "2026-03-17T10:02:05",
      });
      const before = marcus().length;
      if (first.endsWith("Pinned")) {
        const id = rule(first).when.id as string;
        state().pin(id);
      } else state().openEvidence(rule(first).when.id as string);
      const said = marcus().slice(before);
      expect(said, first).toHaveLength(4);
      expect(said[0].text).toContain("10:02 AM");
      expect(state().lockdownAt).toBe(3725);
      expect(state().toastText).toMatch(/Permissions/);
      // The other trigger doesn't repeat it.
      const other =
        first === "ch6.lockdownOpened"
          ? "ch6.lockdownPinned"
          : "ch6.lockdownOpened";
      if (other.endsWith("Pinned")) state().pin(rule(other).when.id as string);
      else state().openEvidence(rule(other).when.id as string);
      expect(marcus().length - before).toBe(4);
    }
  });

  test("the last chapter: a new file, then the wipe on a timer or when the video ends", () => {
    useGame.setState({ chapter: 7, chapterSeconds: 0 });
    for (let i = 0; i < 19; i++) state().tick();
    expect(state().flags).not.toContain("listenerAppeared");
    state().tick();
    expect(state().flags).toContain("listenerAppeared");
    expect(state().flags).toContain("revealed:listener");
    useGame.setState({ mounted: true, mountSeconds: 0 });
    for (let i = 0; i < 180; i++) state().tick();
    expect(state().wipeSeconds).not.toBeNull();
    expect(marcus().at(-1)!.text.length).toBeGreaterThan(0);

    useGame.setState({
      ...initialData(),
      started: true,
      chapter: 7,
      mounted: true,
    });
    const video = rule("ch7.videoEnded").when;
    state().playback(video.id as string, video.atLeast! - 1);
    expect(state().wipeSeconds).toBeNull();
    state().playback(video.id as string, video.atLeast!);
    expect(state().wipeSeconds).toBe(300);
  });

  test("Chapter Select replays the same rules (once-only rules stay fired)", () => {
    const s = chapterStartState(4, initialData());
    expect(s.firedRules).toContain("ch1.deletionsPinned");
    expect(s.firedRules).toContain("ch3.firstCrack");
  });
});

describe("the door log has one source", () => {
  test("every front-door row comes from the lock events", () => {
    const rows = hearthLog.filter((i) => i.folder === "Front Door");
    const plain = lockEvents.filter((e) => !e.evidenceId);
    expect(rows.map((r) => r.id).sort()).toEqual(plain.map((e) => e.id).sort());
    for (const e of plain) {
      const row = rows.find((r) => r.id === e.id)!;
      expect(row.date).toBe(e.date);
      expect(row.body).toContain(`${e.action} — ${e.method}`);
    }
  });
  test("lock events that are evidence match their evidence items", () => {
    for (const e of lockEvents.filter((x) => x.evidenceId)) {
      const item = contentById[e.evidenceId!];
      expect(item.date).toBe(e.date);
      expect(item.body).toContain(`${e.action} — ${e.method}`);
    }
  });
});
