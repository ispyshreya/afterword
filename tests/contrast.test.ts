// Roadmap 4.6: WCAG AA contrast for the colour pairs the release QA pass
// fixed, read from the stylesheets so a palette change cannot undo them.
// The full in-app sweep at corruption 0-5 is npm run test:a11y.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";

const tokens = readFileSync("src/styles/tokens.css", "utf8");
const css = readFileSync("src/styles/global.css", "utf8");
const token = (name: string) =>
  tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"))![1];
/** The colour a rule block sets for `prop`. */
function ruleColour(selector: string, prop = "color") {
  const at = css.indexOf(selector + " {");
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const block = css.slice(at, css.indexOf("}", at));
  return block.match(new RegExp(`\\b${prop}:\\s*(#[0-9a-f]{6})`, "i"))![1];
}

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel(n >> 16) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
};
export const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("contrast (WCAG AA)", () => {
  test("the formula matches known values", () => {
    expect(ratio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(ratio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  test("secondary text reads on cream, butter and the lilac selection", () => {
    const plum = token("plum");
    for (const bg of [token("cream"), token("lilac"), token("butter"), token("mint")])
      expect(ratio(plum, bg), `plum on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  test("body text reads on every pastel", () => {
    const ink = token("ink");
    for (const name of ["cream", "blush", "lilac", "mint", "sky", "butter", "peach"])
      expect(ratio(ink, token(name)), name).toBeGreaterThanOrEqual(4.5);
  });

  test("high-corruption title bars keep their titles readable", () => {
    const at = css.indexOf('[data-corruption="5"] .active > .titlebar {');
    const block = css.slice(at, css.indexOf("}", at));
    const stops = block.match(/#[0-9a-f]{6}/gi)!;
    expect(stops.length).toBe(2);
    for (const stop of stops)
      expect(ratio(token("ink"), stop), stop).toBeGreaterThanOrEqual(4.5);
  });

  test("the tally's last column and the portal heading mark", () => {
    const last = ruleColour(".sheet td:last-child");
    for (const bg of ["#ded6e5", "#fff6ec", "#fff0c6"])
      expect(ratio(last, bg), bg).toBeGreaterThanOrEqual(4.5);
    // Large text (108px): 3:1 against the lightest part of the sky behind it.
    expect(
      ratio(ruleColour(".portal-story h1 span"), "#e5d7d1"),
    ).toBeGreaterThanOrEqual(3);
  });

  test("playback labels read on every transport bar", () => {
    // The episode reel's "Playing" label: cream on its own dark bar.
    const episode = ruleColour(".episode-reel .transport");
    const episodeBar = ruleColour(".episode-reel .transport", "background");
    expect(ratio(episode, episodeBar)).toBeGreaterThanOrEqual(4.5);
    // The shared Reel and Waveline bar: ink time labels on light lilac.
    const bar = ruleColour(".transport", "background");
    expect(ratio(token("ink"), bar)).toBeGreaterThanOrEqual(4.5);
    // Waveline's playing marker (plum) on the reading panel.
    expect(ratio(token("plum"), token("cream"))).toBeGreaterThanOrEqual(4.5);
  });

  test("long file names are clamped with an ellipsis, not cut off", () => {
    const at = css.indexOf(".file-icon span {");
    const block = css.slice(at, css.indexOf("}", at));
    expect(block).toContain("-webkit-line-clamp: 2");
    expect(block).not.toContain("max-height");
  });

  test("the folder tree uses real buttons, not unfocusable tree items", () => {
    const files = readFileSync("src/apps/MyFiles/MyFiles.tsx", "utf8");
    expect(files).not.toContain('role="treeitem"');
    expect(files).toContain("aria-expanded={kids.length ? isOpen : undefined}");
    expect(files).toContain('aria-current={f.path === here ? "location" : undefined}');
  });
});
