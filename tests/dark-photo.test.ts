// Chapter 4 photo-adjust puzzle: the writing lives in the picture's own
// pixels and only reads after Snapshots' Adjust; the solve goes through the
// store; Chapter Select and older saves stay completable. Ids and mechanics
// only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById, revealedFlag } from "../src/content";
import {
  DARK_NOTE,
  DARK_PHOTO,
  DARK_WORDS,
  nightShotsNote,
} from "../src/content/recovered";
import {
  ADJUST_TOOL,
  DARK_SOLVED,
  darkPuzzle,
} from "../src/content/chapters/ch4";
import { startReveals } from "../src/content/chapters";
import { hasHiddenWriting } from "../src/content/media";
import { newsKey, newsSources } from "../src/content/news";
import { appItems, viewOf } from "../src/content/visibility";
import { fsView } from "../src/content/filesystem";
import {
  ADJUST_MAX,
  ADJUST_MIN,
  ADJUST_STEP,
  adjustPixels,
  adjustValue,
  darkPhoto,
  NO_ADJUST,
  PAGE_LINES,
  PHOTO_H,
  PHOTO_W,
  READ_SETTINGS,
  READABLE_CONTRAST,
  Surface,
  writingContrast,
  writingReadable,
} from "../src/engine/procedural/darkPhoto";
import { fontCharacters, glyphCell } from "../src/engine/procedural/pixelFont";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import {
  chapterStartState,
  puzzleDots,
} from "../src/engine/state/startAtChapter";
import { missingMustDo } from "../src/engine/state/progression";
import {
  AdjustPanel,
  EASE_PER_FRAME,
  easeToward,
} from "../src/apps/Snapshots/Snapshots";
import { readDarkPhoto } from "./desktop-puzzles";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData() }));

/** Every slider position a player can reach. */
const positions = Array.from(
  { length: (ADJUST_MAX - ADJUST_MIN) / ADJUST_STEP + 1 },
  (_, i) => ADJUST_MIN + i * ADJUST_STEP,
);

describe("the writing is in the picture and reads only once adjusted", () => {
  test("the picture is drawn into real pixels at the photo size", () => {
    const { data, surface } = darkPhoto();
    expect(data).toHaveLength(PHOTO_W * PHOTO_H * 4);
    expect(surface).toHaveLength(PHOTO_W * PHOTO_H);
    // As taken, the whole picture sits close to black.
    let brightest = 0;
    for (let i = 0; i < data.length; i += 4)
      brightest = Math.max(brightest, data[i], data[i + 1], data[i + 2]);
    expect(brightest).toBeLessThan(8);
  });

  test("every ink pixel is a stroke of the written lines, in the font", () => {
    for (const [, text] of PAGE_LINES)
      for (const c of text) expect(fontCharacters).toContain(c);
    const { surface } = darkPhoto();
    const ink = surface.filter((s) => s === Surface.Ink).length;
    const strokes = PAGE_LINES.flatMap(([, text]) => [...text]).reduce(
      (n, c) => {
        let cells = 0;
        for (let r = 0; r < 7; r++)
          for (let k = 0; k < 5; k++) if (glyphCell(c, k, r)) cells++;
        return n + cells;
      },
      0,
    );
    expect(ink).toBe(strokes);
    expect(ink).toBeGreaterThan(400);
  });

  test("as taken the writing is unreadable (pixel contrast)", () => {
    expect(writingContrast(NO_ADJUST)).toBeLessThan(1.1);
    // Pencil and paper are at most a few levels apart, deep in the black.
    const { data, surface } = darkPhoto();
    const at = (s: Surface) => surface.findIndex((x) => x === s) * 4;
    for (let ch = 0; ch < 3; ch++)
      expect(
        Math.abs(data[at(Surface.Paper) + ch] - data[at(Surface.Ink) + ch]),
      ).toBeLessThanOrEqual(3);
    expect(writingReadable(NO_ADJUST)).toBe(false);
  });

  test("Adjust brings it out on the same pixels", () => {
    expect(writingContrast(READ_SETTINGS)).toBeGreaterThanOrEqual(4.5);
    expect(writingReadable(READ_SETTINGS)).toBe(true);
  });

  test("contrast alone, darkening, or blowing it out never reads", () => {
    for (const c of positions) {
      expect(writingReadable({ brightness: 0, contrast: c })).toBe(false);
      expect(writingReadable({ brightness: -50, contrast: c })).toBe(false);
    }
    expect(writingReadable({ brightness: 100, contrast: 100 })).toBe(false);
  });

  test("a band of settings reads, not one magic position", () => {
    const readable = positions.flatMap((b) =>
      positions.filter((c) => writingReadable({ brightness: b, contrast: c })),
    );
    expect(readable.length).toBeGreaterThan(40);
    expect(readable.length).toBeLessThan(positions.length ** 2 / 4);
  });

  test("zero is the photo as taken; brightness and contrast act per channel", () => {
    for (const v of [0, 7, 19, 128, 255])
      expect(adjustValue(v, NO_ADJUST)).toBe(v);
    const { data } = darkPhoto();
    expect(adjustPixels(data, NO_ADJUST)).toEqual(data);
    expect(adjustValue(20, { brightness: 16, contrast: 0 })).toBe(40);
    expect(adjustValue(160, { brightness: 0, contrast: 50 })).toBe(192);
  });

  test("the transcription says exactly what the picture says", () => {
    const body = contentById[DARK_WORDS].body.replace(/’/g, "'");
    for (const [, text] of PAGE_LINES) expect(body).toContain(text);
  });

  test("only this one photo has writing to bring out", () => {
    expect(content.filter(hasHiddenWriting).map((i) => i.id)).toEqual([
      DARK_PHOTO,
    ]);
  });
});

describe("Snapshots' Adjust panel", () => {
  const html = renderToStaticMarkup(
    createElement(AdjustPanel, { value: NO_ADJUST, onChange: () => {} }),
  );

  test("two labelled range sliders and a reset, all reachable by keyboard", () => {
    const sliders = html.match(/<input[^>]*type="range"[^>]*>/g) ?? [];
    expect(sliders).toHaveLength(2);
    for (const s of sliders) {
      expect(s).toContain(`min="${ADJUST_MIN}"`);
      expect(s).toContain(`max="${ADJUST_MAX}"`);
      expect(s).toContain(`step="${ADJUST_STEP}"`);
      expect(s).not.toContain("tabindex");
    }
    expect(html).toMatch(/<label[^>]*><span>Brightness<\/span><input/);
    expect(html).toMatch(/<label[^>]*><span>Contrast<\/span><input/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Reset<\/button>/);
  });

  test("a keyboard player reaches a readable setting in a few presses", () => {
    // Arrow keys move one step; count presses from the photo as taken.
    const presses =
      READ_SETTINGS.brightness / ADJUST_STEP +
      READ_SETTINGS.contrast / ADJUST_STEP;
    expect(presses).toBeLessThanOrEqual(30);
    expect(READ_SETTINGS.brightness % ADJUST_STEP).toBe(0);
    expect(READ_SETTINGS.contrast % ADJUST_STEP).toBe(0);
  });

  test("with Reduce Flashing the picture follows in small steps", () => {
    let v = ADJUST_MIN,
      frames = 0;
    while (v !== ADJUST_MAX) {
      const next = easeToward(v, ADJUST_MAX);
      expect(Math.abs(next - v)).toBeLessThanOrEqual(EASE_PER_FRAME);
      v = next;
      frames++;
    }
    // Dark to full bright takes most of a second at 60 frames a second.
    expect(frames).toBeGreaterThanOrEqual(45);
    expect(easeToward(10, 12)).toBe(12);
  });
});

describe("the puzzle in play", () => {
  test("the photo turns up in Snapshots at the start of Chapter 4, marked new", () => {
    startAt(3);
    expect(appItems("Snapshots", viewOf(state())).map((i) => i.id)).not.toContain(
      DARK_PHOTO,
    );
    startAt(4);
    const ids = appItems("Snapshots", viewOf(state())).map((i) => i.id);
    expect(ids).toContain(DARK_PHOTO);
    expect(ids).not.toContain(DARK_WORDS);
    expect(newsSources(state())).toContain(newsKey("Snapshots", DARK_PHOTO));
    // Wren's note about the light turns up with it (chapters/stealth.ts).
    expect(startReveals(4)).toEqual([DARK_NOTE, DARK_PHOTO]);
    // Chapter Select starts the chapter with the mark, as in play.
    expect(state().fresh).toContain(newsKey("Snapshots", DARK_PHOTO));
    expect(puzzleDots(4)).toContain(newsKey("Snapshots", DARK_PHOTO));
    // The words are never a file of their own.
    const files = fsView(viewOf(state()), content).files.map((f) => f.id);
    expect(files).not.toContain(DARK_WORDS);
  });

  test("the teaching note is in Notes by the puzzle's chapter", () => {
    startAt(4);
    expect(appItems("Notes", viewOf(state())).map((i) => i.id)).toContain(
      nightShotsNote.id,
    );
  });

  test("opening it is meeting it; an unreadable adjustment does nothing", () => {
    startAt(4);
    state().openEvidence(DARK_PHOTO);
    expect(missingMustDo(state()).map((m) => m.id)).toContain(
      darkPuzzle.mustDo.id,
    );
    state().useTool(ADJUST_TOOL, "IMG_other");
    expect(state().flags).not.toContain(DARK_SOLVED);
  });

  test("once readable, the words come out and the must-do item is done", () => {
    startAt(4);
    readDarkPhoto();
    expect(state().flags).toContain(DARK_SOLVED);
    expect(state().flags).toContain(revealedFlag(DARK_WORDS));
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      darkPuzzle.mustDo.id,
    );
  });

  test("the payoff is the words, for the chapter's last page", () => {
    expect(darkPuzzle.payoff).toEqual({ item: DARK_WORDS, feeds: "D4.2" });
    expect(READABLE_CONTRAST).toBe(3);
  });
});

describe("saves from before the photo existed", () => {
  /** A save as it was written before: no photo flags, no mark. */
  function olderSave(chapter: number) {
    startAt(chapter);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    saved.flags = saved.flags.filter(
      (f: string) => f !== revealedFlag(DARK_PHOTO) && f !== DARK_SOLVED,
    );
    saved.fresh = [];
    return saved;
  }

  test("a save inside Chapter 4 gets the photo, marked new, and can finish it", () => {
    const data = restoredData(olderSave(4));
    expect(data.flags).toContain(revealedFlag(DARK_PHOTO));
    expect(data.fresh).toContain(newsKey("Snapshots", DARK_PHOTO));
    useGame.setState({ ...data, started: true });
    expect(appItems("Snapshots", viewOf(state())).map((i) => i.id)).toContain(
      DARK_PHOTO,
    );
    readDarkPhoto();
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      darkPuzzle.mustDo.id,
    );
  });

  test("a later save gets the photo quietly; an earlier one does not", () => {
    const later = restoredData(olderSave(6));
    expect(later.flags).toContain(revealedFlag(DARK_PHOTO));
    expect(later.fresh).not.toContain(newsKey("Snapshots", DARK_PHOTO));
    const earlier = restoredData(olderSave(3));
    expect(earlier.flags).not.toContain(revealedFlag(DARK_PHOTO));
  });
});
