// Round 15 stealth: the tray ghost's eyes rule in every chapter. Ids and
// mechanics only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { cameraLit, isWatched, trayEyesOpen } from "../src/engine/systems/watch";
import { useFx } from "../src/engine/vfx/fxStore";
import Taskbar from "../src/engine/os/Taskbar";
import type { WindowSystem } from "../src/engine/os/WindowManager";
import { AFTIE_TRAY_ASLEEP, ICONS_16 } from "../src/art-next/icons";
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
