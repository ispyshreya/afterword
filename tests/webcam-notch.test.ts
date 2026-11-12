// The camera notch: a small dark tab, top-centre, always on show, with the
// camera light in its socket. Geometry, contrast and accessibility rules.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  clampMove,
  MAXIMIZED,
  NOTCH_H,
  resizeRect,
  STAGE_W,
  WORK_AREA,
} from "../src/engine/os/windowGeometry";

const css = readFileSync("src/styles/global.css", "utf8");
/** The declarations of the first rule with exactly this selector. */
function rule(selector: string): Record<string, string> {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("\n}", at));
  const out: Record<string, string> = {};
  for (const decl of body.replace(/\/\*[\s\S]*?\*\//g, "").split(/;\s*(?=[a-z-]+:)/)) {
    const i = decl.indexOf(":");
    if (i > 0) out[decl.slice(0, i).trim()] = decl.slice(i + 1).trim().replace(/;$/, "");
  }
  return out;
}
const px = (v: string) => Number(v.replace("px", ""));
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("the camera notch", () => {
  const notch = rule(".webcam-notch"),
    led = rule(".webcam-led"),
    lit = rule(".webcam-led.on");

  test("sits top-centre, is NOTCH_H tall and never takes the pointer", () => {
    expect(notch.top).toBe("0");
    expect(notch.left).toBe("50%");
    expect(px(notch.height)).toBe(NOTCH_H);
    expect(px(notch["margin-left"])).toBe(-px(notch.width) / 2);
    expect(notch["pointer-events"]).toBe("none");
    expect(led["pointer-events"]).toBe("none");
  });

  test("the light's socket is inside the notch, with the lit copy in the same place", () => {
    const half = px(notch.width) / 2,
      left = px(led["margin-left"]),
      size = px(led.width);
    expect(left).toBeGreaterThan(-half);
    expect(left + size).toBeLessThan(half);
    expect(px(led.top) + px(led.height)).toBeLessThan(NOTCH_H);
    // The lit light and the ending's held light reuse the same geometry.
    expect(lit.top ?? led.top).toBe(led.top);
    const held = rule(".webcam-led.on.held");
    expect(held["margin-left"]).toBe(led["margin-left"]);
    expect(held.top).toBe(led.top);
  });

  test("stacks above windows and below the lit light", () => {
    expect(Number(notch["z-index"])).toBeLessThan(Number(led["z-index"]));
    expect(Number(led["z-index"])).toBeLessThan(Number(lit["z-index"]));
  });

  test("lit, the light is a brighter green with a glow, readable on the notch", () => {
    expect(lit["box-shadow"]).toMatch(/#7cffb2/);
    expect(contrast(lit.background, notch.background)).toBeGreaterThan(7);
    // Off, the socket is still a visible shape on the dark notch.
    expect(contrast(led.background, notch.background)).toBeGreaterThan(1.3);
    // The rim keeps the notch distinct from the darkest wallpaper.
    const rim = notch["box-shadow"].match(/#[0-9a-f]{6}/)![0];
    expect(contrast(rim, "#120b18")).toBeGreaterThan(3);
    expect(contrast(notch.background, "#fff6ec")).toBeGreaterThan(3);
  });

  test("no corruption level hides or recolours it", () => {
    expect(css).not.toMatch(/data-corruption[^{]*\.webcam-(notch|led)/);
  });

  test("Reduce Flashing: steady light, no glow animation; blinks become one steady light", () => {
    expect(
      rule('[data-reduce-flashing="true"] .webcam-led.on.watching').animation,
    ).toBe("none !important");
    const effects = readFileSync("src/engine/vfx/StoryEffects.tsx", "utf8");
    expect(effects).toMatch(/if \(settings\.current\.reduceFlashing\) \{/);
  });

  test("the notch and light are decoration for assistive technology", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(/<div className="webcam-notch" aria-hidden="true">/);
    expect(app).toMatch(/<div className="webcam-led" aria-hidden="true" \/>/);
  });
});

describe("windows keep their title bars below the notch", () => {
  test("dragging and resizing stop at the notch", () => {
    expect(clampMove({ x: STAGE_W / 2 - 100, y: -40, w: 400, h: 300 }).y).toBe(
      NOTCH_H,
    );
    const start = { x: 400, y: 60, w: 500, h: 400 };
    expect(resizeRect(start, "n", 0, -500).y).toBe(NOTCH_H);
  });
  test("placement and maximize already start below it", () => {
    expect(MAXIMIZED.y).toBeGreaterThanOrEqual(NOTCH_H);
    expect(WORK_AREA.y).toBeGreaterThanOrEqual(NOTCH_H);
  });
});
