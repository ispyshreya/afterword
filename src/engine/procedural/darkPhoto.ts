import { ADVANCE, GLYPH_H, textCells } from "./pixelFont";

/**
 * A page photographed with the lamp off (Snapshots). The picture is drawn
 * into real pixels: a desk, a ruled page, a pencil and lines of capitals in
 * pencil. Everything sits a few levels above black, and the writing is only
 * a few levels darker than the paper, so as shot it reads as a dark square.
 * Snapshots' Adjust (brightness and contrast, applied to these same pixels)
 * pulls the page and then the writing apart.
 */
export const PHOTO_W = 160;
export const PHOTO_H = 120;

/** What each pixel of the picture is, for the readability check. */
export const enum Surface {
  Desk = 0,
  Paper = 1,
  Ink = 2,
  Other = 3,
}

/** Settings of Snapshots' Adjust panel. Zero is the photo as taken. */
export type Adjust = { brightness: number; contrast: number };
export const NO_ADJUST: Adjust = { brightness: 0, contrast: 0 };
/** Slider range and keyboard step for both controls. */
export const ADJUST_MIN = -100;
export const ADJUST_MAX = 100;
export const ADJUST_STEP = 5;
export const isAdjusted = (a: Adjust) => a.brightness !== 0 || a.contrast !== 0;

/** Brightness is exposure: every +16 doubles the light, -16 halves it. */
export const gainOf = (brightness: number) => 2 ** (brightness / 16);
/** Contrast spreads values around mid-grey: +50 doubles the spread. */
export const spreadOf = (contrast: number) => 2 ** (contrast / 50);

/** One channel value after adjustment. */
export function adjustValue(v: number, a: Adjust) {
  const out = (v * gainOf(a.brightness) - 128) * spreadOf(a.contrast) + 128;
  return Math.max(0, Math.min(255, Math.round(out)));
}

/** Adjust RGBA pixels (alpha untouched) into a new array. */
export function adjustPixels(data: Uint8ClampedArray, a: Adjust) {
  const out = new Uint8ClampedArray(data.length);
  const table = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) table[v] = adjustValue(v, a);
  for (let i = 0; i < data.length; i += 4) {
    out[i] = table[data[i]];
    out[i + 1] = table[data[i + 1]];
    out[i + 2] = table[data[i + 2]];
    out[i + 3] = data[i + 3];
  }
  return out;
}

/** The handwriting on the page, line by line, with its indent in cells. */
export const PAGE_LINES: readonly (readonly [indent: number, text: string])[] =
  [
    [0, "KEEP OFF THE SCREEN"],
    [0, "AGE PROGRESSION:"],
    [2, "HIDDEN IN .CACHE\\TP"],
    [0, "SCHOOL NOTEBOOK SCAN:"],
    [2, "LANTERNS, EVERY PAGE"],
    [0, "COMPARE. DON'T ASK"],
    [0, "YET."],
  ];

const PAGE = { x: 8, y: 6, w: 140, h: 108 };
const TEXT_X = PAGE.x + 9;
const TEXT_Y = PAGE.y + 8;
const LINE_PITCH = 14;

/** Darkness levels of the scene as shot (before the bruise tint). */
const LEVEL = {
  desk: 1,
  deskGrain: 2,
  paper: 5,
  paperShade: 4,
  fold: 6,
  rule: 4,
  ink: 3,
  hole: 0,
  pencil: 2,
  pencilLight: 4,
  lead: 1,
};
/** Night tint: a little plum in the shadows (ART_STYLE bruise). */
const tint = (v: number): [number, number, number] => [
  Math.round(v * 0.96),
  Math.round(v * 0.82),
  Math.round(v * 1.12),
];

/** Stable two-by-two grain so the desk never looks like static. */
function grain(x: number, y: number) {
  const cx = x >> 1,
    cy = y >> 1;
  let h = Math.imul(cx * 374761393 + cy * 668265263, 1274126177) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return h % 7 === 0;
}

let painted: { data: Uint8ClampedArray; surface: Uint8Array } | null = null;

/** The photo's pixels (RGBA) and what each pixel is. Painted once. */
export function darkPhoto() {
  if (painted) return painted;
  const level = new Uint8Array(PHOTO_W * PHOTO_H).fill(LEVEL.desk);
  const surface = new Uint8Array(PHOTO_W * PHOTO_H).fill(Surface.Desk);
  const put = (x: number, y: number, v: number, s: Surface) => {
    if (x < 0 || y < 0 || x >= PHOTO_W || y >= PHOTO_H) return;
    level[y * PHOTO_W + x] = v;
    surface[y * PHOTO_W + x] = s;
  };
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    v: number,
    s: Surface,
  ) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) put(i, j, v, s);
  };
  // Desk with a quiet clustered grain.
  for (let y = 0; y < PHOTO_H; y++)
    for (let x = 0; x < PHOTO_W; x++)
      if (grain(x, y)) put(x, y, LEVEL.deskGrain, Surface.Other);
  // The page: a broad face, a shaded right and bottom edge, a folded corner.
  const { x: px, y: py, w: pw, h: ph } = PAGE;
  rect(px, py, pw, ph, LEVEL.paper, Surface.Paper);
  rect(px + pw - 2, py + 2, 2, ph - 2, LEVEL.paperShade, Surface.Other);
  rect(px + 2, py + ph - 2, pw - 2, 2, LEVEL.paperShade, Surface.Other);
  for (let i = 0; i < 10; i++) {
    // Folded top-right corner: the flap, and desk showing behind it.
    for (let j = 0; j < 10 - i; j++)
      put(px + pw - 1 - j, py + i, LEVEL.desk, Surface.Other);
    for (let j = 0; j < i; j++)
      put(px + pw - 10 + j, py + i, LEVEL.fold, Surface.Other);
  }
  // Binding holes down the left edge.
  for (let y = py + 6; y < py + ph - 4; y += 12)
    rect(px + 2, y, 2, 2, LEVEL.hole, Surface.Other);
  // Ruled lines under each line of writing.
  PAGE_LINES.forEach((_, n) => {
    const y = TEXT_Y + n * LINE_PITCH + GLYPH_H + 2;
    rect(px + 7, y, pw - 14, 1, LEVEL.rule, Surface.Other);
  });
  // The writing, in pencil.
  PAGE_LINES.forEach(([indent, text], n) => {
    for (const [x, y] of textCells(
      text,
      TEXT_X + indent * ADVANCE,
      TEXT_Y + n * LINE_PITCH,
    ))
      put(x, y, LEVEL.ink, Surface.Ink);
  });
  // A pencil lying across the bottom-right corner of the page.
  for (let i = 0; i < 46; i++) {
    const x = 104 + i,
      y = 116 - (i >> 2);
    put(x, y, i < 4 ? LEVEL.lead : LEVEL.pencil, Surface.Other);
    put(x, y - 1, i < 4 ? LEVEL.lead : LEVEL.pencilLight, Surface.Other);
  }
  const data = new Uint8ClampedArray(PHOTO_W * PHOTO_H * 4);
  for (let i = 0; i < level.length; i++) {
    const [r, g, b] = tint(level[i]);
    data.set([r, g, b, 255], i * 4);
  }
  painted = { data, surface };
  return painted;
}

/** Paint the photo as taken, in runs of equal pixels along each row. */
export function paintDarkPhoto(ctx: CanvasRenderingContext2D) {
  const { data } = darkPhoto();
  const key = (i: number) => (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  for (let y = 0; y < PHOTO_H; y++) {
    let x = 0;
    while (x < PHOTO_W) {
      const at = (y * PHOTO_W + x) * 4,
        colour = key(at);
      let end = x + 1;
      while (end < PHOTO_W && key((y * PHOTO_W + end) * 4) === colour) end++;
      ctx.fillStyle = `rgb(${data[at]},${data[at + 1]},${data[at + 2]})`;
      ctx.fillRect(x, y, end - x, 1);
      x = end;
    }
  }
}

/** WCAG relative luminance of one RGB colour. */
export function luminance(r: number, g: number, b: number) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
const ratio = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Average luminance of every pixel of one surface. */
function surfaceLuminance(
  data: Uint8ClampedArray,
  surface: Uint8Array,
  which: Surface,
) {
  let sum = 0,
    n = 0;
  for (let i = 0; i < surface.length; i++)
    if (surface[i] === which) {
      sum += luminance(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      n++;
    }
  return n ? sum / n : 0;
}

/**
 * Contrast between the writing and the page it is on, measured on the
 * adjusted pixels themselves.
 */
export function writingContrast(a: Adjust) {
  const { data, surface } = darkPhoto();
  const pixels = adjustPixels(data, a);
  return ratio(
    surfaceLuminance(pixels, surface, Surface.Ink),
    surfaceLuminance(pixels, surface, Surface.Paper),
  );
}

/** Contrast at which the writing reads (WCAG large-text level). */
export const READABLE_CONTRAST = 3;
export const writingReadable = (a: Adjust) =>
  writingContrast(a) >= READABLE_CONTRAST;

/** Settings a player who has read it before opens the photo with. */
export const READ_SETTINGS: Adjust = { brightness: 80, contrast: 50 };
