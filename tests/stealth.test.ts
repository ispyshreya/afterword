// Round 15 stealth: the tray ghost's eyes rule in every chapter. Ids and
// mechanics only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import {
  AWAY_SECONDS,
  cameraLit,
  isAway,
  isWatched,
  PRESENCE_CYCLE,
  trayEyesOpen,
} from "../src/engine/systems/watch";
import { triggers } from "../src/engine/systems/triggers";
import Chat from "../src/apps/Chat/Chat";
import { useFx } from "../src/engine/vfx/fxStore";
import Taskbar from "../src/engine/os/Taskbar";
import type { WindowSystem } from "../src/engine/os/WindowManager";
import { AFTIE_TRAY_ASLEEP, ICONS_16 } from "../src/art-next/icons";
import { content, contentById, revealedFlag } from "../src/content";
import { DARK_NOTE } from "../src/content/recovered";
import { appItems, viewOf } from "../src/content/visibility";
import { newsKey, newsSources } from "../src/content/news";
import {
  AMBIENT_REST,
  AMBIENT_SETTLE,
  AMBIENT_WATCH_SECONDS,
  STEALTH_FROM_CHAPTER,
} from "../src/content/chapters/stealth";
import { pickData, restoredData } from "../src/engine/state/store";
import {
  CAUGHT_GRACE,
  CAUGHT_NOTE,
  caughtBeats,
  RELOCK_SECONDS,
  watchedItems,
} from "../src/content/chapters/stealth";
import { beatById } from "../src/content/chat";
import {
  caughtWipeBeats,
  HURRY_AFTER_LOCKDOWN,
  HURRY_LOCKDOWN_SECONDS,
  WIPE_CUT_SECONDS,
  WIPE_FLOOR_SECONDS,
} from "../src/content/chapters/stealth";
import { lockdownRoutine, PERMISSIONS_TOAST } from "../src/content/chapters/ch6";
import { lockdownOrder } from "../src/content/chapters";
import {
  LOCKDOWN_DONE_SECONDS,
  LOCKDOWN_STEP_SECONDS,
  toolsLockingWithin,
} from "../src/engine/systems/tools";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";
import { EvidenceReader } from "../src/apps/AppRouter";
import { spriteSvg, type Sprite } from "../src/art-next/core";

const state = () => useGame.getState();
const tick = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
const CHAPTERS = [0, 1, 2, 3, 4, 5, 6, 7];

/** The tray ghost as the taskbar draws it right now. */
function trayGhost() {
  Object.assign(useGame.getInitialState(), useGame.getState());
  Object.assign(useFx.getInitialState(), useFx.getState());
  const wm = { windows: [] } as unknown as WindowSystem;
  const out = renderToStaticMarkup(
    createElement(Taskbar, { wm, open: () => {}, onToggleStart: () => {} }),
  );
  const button = /<button class="tray-icon tray-aftie"[^>]*>[\s\S]*?<\/button>/.exec(
    out,
  )![0];
  return {
    flagged: button.includes("data-watched"),
    src: /src="([^"]+)"/.exec(button)![1].replace(/&amp;/g, "&"),
  };
}
const srcOf = (sprite: Sprite) =>
  `data:image/svg+xml,${encodeURIComponent(spriteSvg(sprite))}`;
const OPEN = srcOf(ICONS_16.Aftie),
  SHUT = srcOf(AFTIE_TRAY_ASLEEP);

beforeEach(() => {
  useGame.setState({ ...initialData() });
  useFx.setState({ ledBlink: false });
});

describe("the tray ghost's eyes follow one rule in every chapter", () => {
  test("open exactly while the camera light is on", () => {
    const at = { playtimeSeconds: 100 };
    expect(trayEyesOpen({ ...at, watchedUntil: 0 })).toBe(false);
    expect(trayEyesOpen({ ...at, watchedUntil: 100 })).toBe(false);
    expect(trayEyesOpen({ ...at, watchedUntil: 101 })).toBe(true);
    expect(trayEyesOpen({ ...at }, true)).toBe(true);
    for (const watchedUntil of [0, 50, 100, 101, 400])
      for (const blinking of [false, true])
        expect(trayEyesOpen({ ...at, watchedUntil }, blinking)).toBe(
          cameraLit({ ...at, watchedUntil }, blinking),
        );
  });

  test.each(CHAPTERS)("chapter %i: shut unwatched, open watched, shut again after", (chapter) => {
    startAt(chapter);
    expect(isWatched(state())).toBe(false);
    expect(trayGhost()).toEqual({ flagged: false, src: SHUT });
    state().perform([{ watch: 5 }]);
    expect(isWatched(state())).toBe(true);
    expect(trayGhost()).toEqual({ flagged: true, src: OPEN });
    tick(5);
    expect(isWatched(state())).toBe(false);
    expect(trayGhost()).toEqual({ flagged: false, src: SHUT });
  });

  test.each(CHAPTERS)("chapter %i: a one-off blink of the light opens them for the blink", (chapter) => {
    startAt(chapter);
    useFx.setState({ ledBlink: true });
    expect(trayGhost()).toEqual({ flagged: true, src: OPEN });
    useFx.setState({ ledBlink: false });
    expect(trayGhost()).toEqual({ flagged: false, src: SHUT });
  });

  test("the blink is the light's own state, shared with the tray", () => {
    const fx = readFileSync("src/engine/vfx/StoryEffects.tsx", "utf8");
    expect(fx).toMatch(/led = useFx\(\(s\) => s\.ledBlink\)/);
    expect(fx).toMatch(/useFx\.setState\(\{ ledBlink: on \}\)/);
  });
});

/** An ordinary item (no card) of an early chapter in this app. */
const ordinary = (app: string) =>
  content.find((i) => i.app === app && i.chapter <= 1 && !i.evidenceId)!.id;
const notesNow = () => appItems("Notes", viewOf(state())).map((i) => i.id);

describe("S4: Wren's note about the light", () => {
  test("turns up in Notes as Chapter 4 starts, marked new, and not before", () => {
    for (const chapter of [0, 1, 2, 3]) {
      startAt(chapter);
      expect(notesNow(), `${chapter}`).not.toContain(DARK_NOTE);
    }
    for (const chapter of [4, 5, 6, 7]) {
      startAt(chapter);
      expect(notesNow(), `${chapter}`).toContain(DARK_NOTE);
    }
    // In play the news system marks what newly shows (content/news.ts).
    startAt(3);
    expect(newsSources(state())).not.toContain(newsKey("Notes", DARK_NOTE));
    startAt(4);
    expect(newsSources(state())).toContain(newsKey("Notes", DARK_NOTE));
  });

  test("a save from before the note gets it on load", () => {
    startAt(5);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    saved.flags = saved.flags.filter(
      (f: string) => f !== revealedFlag(DARK_NOTE),
    );
    const data = restoredData(saved);
    expect(data.flags).toContain(revealedFlag(DARK_NOTE));
  });

  test("it says to wait for the dark, in Wren's own hand", () => {
    const note = contentById[DARK_NOTE];
    expect(note.app).toBe("Notes");
    expect(note.chapter).toBe(STEALTH_FROM_CHAPTER);
    expect(note.body).toMatch(/wait for the dark/);
    expect(note.body).toMatch(/— W$/);
  });
});

describe("the watched desktop from Chapter 4 on", () => {
  const photo = ordinary("Snapshots"),
    note = ordinary("Notes");

  test("opening things brings the light on now and then, never at once", () => {
    startAt(4);
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(false);
    tick(AMBIENT_SETTLE);
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(true);
    tick(AMBIENT_WATCH_SECONDS);
    expect(isWatched(state())).toBe(false);
    // It rests in the dark before it can come on again.
    state().openEvidence(note);
    expect(isWatched(state())).toBe(false);
    tick(AMBIENT_REST);
    state().openEvidence(note);
    expect(isWatched(state())).toBe(true);
  });

  test.each([0, 1, 2])("chapter %i: opening things never brings it on", (chapter) => {
    startAt(chapter);
    tick(AMBIENT_SETTLE + AMBIENT_REST);
    state().openEvidence(photo);
    state().openEvidence(note);
    expect(isWatched(state())).toBe(false);
  });

  test.each([4, 5, 6, 7])("chapter %i: the light comes on with no word from the chat", (chapter) => {
    startAt(chapter);
    tick(AMBIENT_SETTLE);
    const lines = state().chatLog.length;
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(true);
    expect(state().chatLog.length).toBe(lines);
  });

  test("not while the supervisor is in a long scripted silence", () => {
    startAt(4);
    tick(AMBIENT_SETTLE);
    useGame.setState((s) => ({
      chatLog: [
        ...s.chatLog,
        {
          who: "Marcus",
          text: "…",
          chapter: 4,
          at: s.playtimeSeconds,
          holdAfter: 60000,
        },
      ],
    }));
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(false);
  });
});

/** Play on to this second of the chapter's presence cycle. */
const toPhase = (phase: number) =>
  tick(
    (phase - (state().chapterSeconds % PRESENCE_CYCLE) + PRESENCE_CYCLE) %
      PRESENCE_CYCLE,
  );
const AWAY_FROM = PRESENCE_CYCLE - AWAY_SECONDS;
const say = () =>
  useGame.setState((s) => ({
    chatLog: [
      ...s.chatLog,
      { who: "Marcus", text: "hi", chapter: s.chapter, at: s.playtimeSeconds },
    ],
  }));

describe("S6: the supervisor steps away", () => {
  test("from Chapter 4 his status cycles to away, and back", () => {
    startAt(4);
    toPhase(AWAY_FROM - 1);
    expect(isAway(state())).toBe(false);
    tick(1);
    expect(isAway(state())).toBe(true);
    tick(AWAY_SECONDS - 1);
    expect(isAway(state())).toBe(true);
    tick(1);
    expect(isAway(state())).toBe(false);
  });

  test.each([0, 1, 2, 3])("chapter %i: never away", (chapter) => {
    startAt(chapter);
    for (let i = 0; i < PRESENCE_CYCLE; i++) {
      expect(isAway(state())).toBe(false);
      tick(1);
    }
  });

  test("anything he says brings him back for the rest of that stretch", () => {
    startAt(5);
    toPhase(AWAY_FROM + 5);
    expect(isAway(state())).toBe(true);
    say();
    expect(isAway(state())).toBe(false);
    tick(10);
    expect(isAway(state())).toBe(false);
    // The next stretch he is away again.
    toPhase(AWAY_FROM);
    expect(isAway(state())).toBe(true);
  });

  test("never away once the lockdown or the wipe has begun", () => {
    startAt(6);
    toPhase(AWAY_FROM);
    expect(isAway(state())).toBe(true);
    useGame.setState({ lockdownAt: state().playtimeSeconds });
    expect(isAway(state())).toBe(false);
    // The last chapter begins after the lockdown: he never steps away.
    startAt(7);
    for (let i = 0; i < PRESENCE_CYCLE; i++) {
      expect(isAway(state())).toBe(false);
      tick(1);
    }
    expect(isAway({ ...state(), lockdownAt: null, wipeSeconds: 200 })).toBe(
      false,
    );
  });

  test("stepping away puts the light out; it cannot come on while he is away", () => {
    startAt(4);
    toPhase(AWAY_FROM - 3);
    state().perform([{ watch: 30 }]);
    expect(isWatched(state())).toBe(true);
    tick(3);
    expect(isAway(state())).toBe(true);
    expect(isWatched(state())).toBe(false);
    expect(trayGhost()).toEqual({ flagged: false, src: SHUT });
    // Opening things in the dark does not wake it.
    tick(AMBIENT_REST);
    state().openEvidence(ordinary("Snapshots"));
    expect(isWatched(state())).toBe(false);
    // A one-off blink stays dark too.
    const blinks: string[] = [];
    const off = triggers.subscribe((e) => {
      if (e.type === "led") blinks.push(e.id ?? "");
    });
    state().perform([{ ledBlink: 1 }]);
    off();
    expect(blinks).toEqual([]);
  });

  test("his status says so, in the chat and on the tray", () => {
    const chat = () => {
      Object.assign(useGame.getInitialState(), useGame.getState());
      Object.assign(useFx.getInitialState(), useFx.getState());
      return renderToStaticMarkup(createElement(Chat));
    };
    const tray = () => {
      Object.assign(useGame.getInitialState(), useGame.getState());
      const wm = { windows: [] } as unknown as WindowSystem;
      return renderToStaticMarkup(
        createElement(Taskbar, { wm, open: () => {}, onToggleStart: () => {} }),
      );
    };
    startAt(4);
    toPhase(AWAY_FROM - 1);
    expect(chat()).toContain('data-presence="online"');
    expect(tray()).toMatch(/tray-aftie"[^>]*title="[^"]*· connected"/);
    tick(1);
    expect(chat()).toContain('data-presence="away"');
    expect(chat()).toMatch(/Head of Trust &amp; Safety · away/);
    expect(tray()).toMatch(/tray-aftie"[^>]*title="[^"]*· away"/);
  });
});

/** The first line of a chat beat. */
const lineOf = (beat: string) => beatById[beat].lines[0] as string;
const marcusSaid = () =>
  state()
    .chatLog.filter((m) => m.who === "Marcus")
    .map((m) => m.text);
/**
 * Bring the light on the way a player does, by opening an ordinary item
 * until it comes on, then let it settle.
 */
function lightOn() {
  for (let i = 0; i < 400 && !isWatched(state()); i++) {
    state().openEvidence(ordinary("Snapshots"));
    if (!isWatched(state())) tick(1);
  }
  expect(isWatched(state())).toBe(true);
  tick(CAUGHT_GRACE);
}
const lockedUntil = (id: string) => state().relocked[id] ?? 0;
const isLocked = (id: string) => lockedUntil(id) > state().playtimeSeconds;
const reader = (id: string) => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(
    createElement(EvidenceReader, { item: contentById[id] }),
  );
};

describe("S5: opening a watched item under the light", () => {
  const item = watchedItems(5)[0];

  test("every watched item exists, and the list only grows by chapter", () => {
    expect(watchedItems(4)).toEqual([]);
    for (const c of [5, 6, 7]) {
      for (const id of watchedItems(c)) expect(contentById[id], id).toBeDefined();
      expect(watchedItems(c)).toEqual(
        expect.arrayContaining(watchedItems(c - 1)),
      );
      expect(caughtBeats[c].every((b) => !!beatById[b])).toBe(true);
    }
  });

  test("draws a pointed question and locks the item for a minute, then it opens again", () => {
    startAt(5);
    lightOn();
    state().openEvidence(item);
    expect(marcusSaid()).toContain(lineOf("ch5.caught1"));
    expect(lineOf("ch5.caught1")).toMatch(/\?$/);
    expect(isLocked(item)).toBe(true);
    expect(lockedUntil(item) - state().playtimeSeconds).toBe(RELOCK_SECONDS);
    expect(state().notebookNotes).toContain(CAUGHT_NOTE);
    // Never a game over: the chapter and the run go on.
    expect(state().ending).toBeNull();
    expect(state().chapter).toBe(5);
    tick(RELOCK_SECONDS - 1);
    expect(isLocked(item)).toBe(true);
    tick(1);
    expect(isLocked(item)).toBe(false);
  });

  test("the reader shows the lock and a countdown, and only opens the item once it is free", () => {
    startAt(5);
    lightOn();
    state().openEvidence(item);
    const opened = state().openedFiles[item];
    expect(isLocked(item)).toBe(true);
    const html = reader(item);
    expect(html).toContain("data-relocked");
    expect(html).toContain("Locked by the device administrator");
    expect(html).toMatch(/relocked-time">1:00</);
    expect(html).not.toContain(contentById[item].body.slice(0, 40));
    tick(RELOCK_SECONDS);
    expect(reader(item)).not.toContain("data-relocked");
    expect(state().openedFiles[item]).toBe(opened);
    // The countdown follows the clock: the whole-game snapshot ignores
    // clock-only changes, so the reader reads the time through a selector.
    const src = readFileSync("src/apps/AppRouter.tsx", "utf8");
    expect(src).toMatch(
      /const lockedFor = useGame\(\(s\) =>\s*Math\.max\(0, \(s\.relocked\[item\.id\] \?\? 0\) - s\.playtimeSeconds\)/,
    );
  });

  test("the opening that brings the light on, or one the moment it comes on, is not seen", () => {
    startAt(5);
    tick(AMBIENT_SETTLE);
    state().openEvidence(item);
    expect(isWatched(state())).toBe(true);
    expect(isLocked(item)).toBe(false);
    state().openEvidence(watchedItems(5)[1]);
    expect(isLocked(watchedItems(5)[1])).toBe(false);
    tick(CAUGHT_GRACE);
    state().openEvidence(watchedItems(5)[1]);
    expect(isLocked(watchedItems(5)[1])).toBe(true);
  });

  test("one opening reported twice counts once", () => {
    startAt(5);
    lightOn();
    const lines = marcusSaid().length;
    state().openEvidence(item);
    state().openEvidence(item);
    expect(marcusSaid().length).toBe(lines + 1);
    expect(state().flags.filter((f) => f.startsWith("caught.5."))).toEqual([
      "caught.5.1",
    ]);
  });

  test("ordinary items, the dark and Chapter 4 draw nothing", () => {
    startAt(5);
    lightOn();
    state().openEvidence(ordinary("Notes"));
    expect(Object.keys(state().relocked)).toEqual([]);
    tick(AMBIENT_WATCH_SECONDS);
    expect(isWatched(state())).toBe(false);
    state().openEvidence(item);
    expect(isLocked(item)).toBe(false);
    startAt(4);
    lightOn();
    state().openEvidence(item);
    expect(isLocked(item)).toBe(false);
  });

  test("each time asks something new; the last question repeats", () => {
    startAt(5);
    const ids = watchedItems(5);
    for (let i = 0; i < 4; i++) {
      tick(AMBIENT_WATCH_SECONDS + AMBIENT_REST);
      lightOn();
      state().openEvidence(ids[i]);
      expect(isLocked(ids[i]), ids[i]).toBe(true);
    }
    const said = marcusSaid();
    for (const b of caughtBeats[5]) expect(said).toContain(lineOf(b));
    expect(said.filter((t) => t === lineOf("ch5.caught3")).length).toBe(2);
    // One handwritten line, however many times.
    expect(state().notebookNotes.filter((n) => n === CAUGHT_NOTE).length).toBe(1);
  });

  test("Chapter 6 before the lockdown and Chapter 7 before the wipe lock the item too", () => {
    startAt(6);
    expect(state().lockdownAt).toBeNull();
    lightOn();
    state().openEvidence("E_KEYNOTE_WATCH");
    expect(isLocked("E_KEYNOTE_WATCH")).toBe(true);
    expect(marcusSaid()).toContain(lineOf("ch6.caught1"));
    startAt(7);
    lightOn();
    state().openEvidence("listener");
    expect(isLocked("listener")).toBe(true);
    expect(marcusSaid()).toContain(lineOf("ch7.caught1"));
  });

  test("the lock table loads safely from any save", () => {
    startAt(5);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    delete saved.relocked;
    delete saved.watchedFrom;
    let data = restoredData(saved);
    expect(data.relocked).toEqual({});
    expect(data.watchedFrom).toBe(0);
    data = restoredData({
      ...saved,
      relocked: { [item]: 400, nothing_here: 5, web_team: "soon" },
      watchedFrom: "later",
    });
    expect(data.relocked).toEqual({ [item]: 400 });
    expect(data.watchedFrom).toBe(0);
    expect(restoredData({ ...saved, relocked: [1, 2] }).relocked).toEqual({});
  });
});

describe("S7: being seen late costs time, never the game", () => {
  test("after the lockdown has begun it brings the next locks closer instead", () => {
    startAt(6);
    state().perform(lockdownRoutine("a file"));
    const began = state().lockdownAt!;
    const first = lockdownOrder[0];
    expect(state().toolAvailable(first)).toBe(true);
    // Just before the first tool would lock, the light is on.
    tick(LOCKDOWN_STEP_SECONDS - 20);
    state().perform([{ watch: 10 }]);
    tick(CAUGHT_GRACE);
    const seen = state().playtimeSeconds - began;
    expect(seen).toBeLessThan(LOCKDOWN_STEP_SECONDS);
    const locked: string[] = [];
    const off = triggers.subscribe((e) => {
      if (e.type === "toolLocked") locked.push(e.id ?? "");
    });
    state().openEvidence("E_KEYNOTE_WATCH");
    off();
    expect(state().lockdownAt).toBe(began - HURRY_LOCKDOWN_SECONDS);
    expect(locked).toEqual([first]);
    expect(state().toolAvailable(first)).toBe(false);
    expect(state().toastText).toBe(PERMISSIONS_TOAST);
    expect(marcusSaid()).toContain(lineOf("ch6.caught1"));
    // The lock card is for before the lockdown; the item itself stays open.
    expect(isLocked("E_KEYNOTE_WATCH")).toBe(false);
    expect(state().ending).toBeNull();
    // The next tick does not lock the same tool twice.
    const again: string[] = [];
    const off2 = triggers.subscribe((e) => {
      if (e.type === "toolLocked") again.push(e.id ?? "");
    });
    tick(1);
    off2();
    expect(again).toEqual([]);
  });

  test("the hurried steps are exactly the ones jumped over", () => {
    expect(toolsLockingWithin(0, LOCKDOWN_STEP_SECONDS - 1)).toEqual([]);
    expect(toolsLockingWithin(LOCKDOWN_STEP_SECONDS - 1, LOCKDOWN_STEP_SECONDS)).toEqual([
      lockdownOrder[0],
    ]);
    expect(toolsLockingWithin(LOCKDOWN_STEP_SECONDS, LOCKDOWN_STEP_SECONDS + 30)).toEqual([]);
    expect(toolsLockingWithin(0, LOCKDOWN_DONE_SECONDS)).toEqual(lockdownOrder);
  });

  test("the opening that starts the lockdown is never also seen", () => {
    startAt(6);
    lightOn();
    state().openEvidence("E_PRIYA_NOTES");
    expect(state().lockdownAt).toBe(state().playtimeSeconds);
    expect(isLocked("E_PRIYA_NOTES")).toBe(false);
    expect(state().flags.some((f) => f.startsWith("caught.6."))).toBe(false);
    tick(HURRY_AFTER_LOCKDOWN - 1);
    // The light from before is still on, but the lockdown is too new.
    if (isWatched(state())) {
      state().openEvidence("E_KEYNOTE_WATCH");
      expect(state().flags.some((f) => f.startsWith("caught.6."))).toBe(false);
    }
  });

  test("once every tool has locked, being seen changes nothing more", () => {
    startAt(6);
    state().perform(lockdownRoutine("a file"));
    tick(LOCKDOWN_DONE_SECONDS);
    const at = state().lockdownAt;
    lightOn();
    state().openEvidence("E_KEYNOTE_WATCH");
    expect(state().lockdownAt).toBe(at);
    expect(marcusSaid()).toContain(lineOf("ch6.caught1"));
  });

  test("during the wipe it takes time off the wipe, never below the floor", () => {
    startAt(7);
    state().mount();
    state().startWipe();
    expect(state().wipeSeconds).toBe(WIPE_TOTAL_SECONDS);
    // The wipe's own watch is on; a moment later the drive's files count.
    expect(isWatched(state())).toBe(true);
    tick(CAUGHT_GRACE);
    const left = state().wipeSeconds!;
    state().openEvidence("testimony");
    expect(state().wipeSeconds).toBe(left - WIPE_CUT_SECONDS);
    expect(marcusSaid()).toContain(lineOf(caughtWipeBeats[0]));
    expect(lineOf(caughtWipeBeats[0])).toBe(lineOf(caughtWipeBeats[0]).toUpperCase());
    // Nothing locks during the wipe: the endings need these files.
    expect(isLocked("testimony")).toBe(false);
    expect(state().gate("finalActions")).toBe(true);
    // Near the end it stops at the floor and goes no lower.
    useGame.setState({ wipeSeconds: WIPE_FLOOR_SECONDS + 5 });
    tick(1);
    state().openEvidence("listener");
    expect(state().wipeSeconds).toBe(WIPE_FLOOR_SECONDS);
    tick(1);
    const atFloor = state().wipeSeconds!;
    state().openEvidence("dossier");
    expect(state().wipeSeconds).toBe(atFloor);
    expect(state().ending).toBeNull();
  });

  test("before the wipe the last chapter locks the item instead", () => {
    startAt(7);
    state().mount();
    lightOn();
    const before = state().wipeSeconds;
    state().openEvidence("dossier");
    expect(isLocked("dossier")).toBe(true);
    expect(state().wipeSeconds).toBe(before);
    // A recording plays outside the reader: it never locks.
    tick(AMBIENT_WATCH_SECONDS + AMBIENT_REST);
    lightOn();
    state().openEvidence("testimony");
    expect(isLocked("testimony")).toBe(false);
  });
});
