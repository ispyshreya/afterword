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
