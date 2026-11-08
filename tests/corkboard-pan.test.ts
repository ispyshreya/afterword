// AW-053: Corkboard drag-to-pan alongside zoom and scrollbars. Cards keep
// their own drag (pinning) and click. Assertions use ids and numbers only.
import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import {
  CorkSurface,
  MAX_ZOOM,
  MIN_ZOOM,
  PAN_THRESHOLD,
  panScroll,
  startsPan,
  stepZoom,
} from "../src/apps/Corkboard/Corkboard";

describe("Corkboard drag-to-pan", () => {
  const start = { x: 100, y: 100, left: 200, top: 50 };
  test("dragging the board moves the view opposite to the pointer", () => {
    expect(panScroll(start, 60, 80)).toEqual({ left: 240, top: 70 });
    expect(panScroll(start, 150, 110)).toEqual({ left: 150, top: 40 });
  });
  test("panning never scrolls before the board's top-left corner", () => {
    expect(panScroll(start, 900, 900)).toEqual({ left: 0, top: 0 });
  });
  test("only empty board space starts a pan; cards keep drag and click", () => {
    const fake = (hit: boolean) =>
      ({ closest: () => (hit ? {} : null) }) as unknown as Element;
    expect(startsPan(fake(false))).toBe(true);
    expect(startsPan(fake(true))).toBe(false);
    expect(startsPan(null)).toBe(true);
    expect(PAN_THRESHOLD).toBeGreaterThan(0);
  });
  test("zoom steps stay in tenths within the range", () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(0.7, -1)).toBe(MIN_ZOOM);
    expect(stepZoom(1.5, 1)).toBe(MAX_ZOOM);
    let z = 1;
    for (let i = 0; i < 3; i++) z = stepZoom(z, -1);
    expect(z).toBe(0.7);
  });
  test("cards stay draggable for pinning on the surface", () => {
    const html = renderToStaticMarkup(
      createElement(CorkSurface, {
        knowledge: {
          chapter: 4,
          flags: [],
          deductionsSolved: [],
          evidence: [],
          openedFiles: {},
        },
      }),
    );
    expect(html).toContain('class="cork-card"');
    expect(html).toContain('draggable="true"');
  });
  test("the board viewport is focusable and labelled for keyboard scrolling", () => {
    const src = readFileSync("src/apps/Corkboard/Corkboard.tsx", "utf8");
    expect(src).toContain("tabIndex={0}");
    expect(src).toContain('aria-label="Zoom in"');
    expect(src).toContain("setPointerCapture");
  });
});
