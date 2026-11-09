import { TOKENS as token, type Sprite } from "./core";

/** The same timeline input as the existing procedural wallpaper. */
export type BeachPhase = { day: number; tide: number };
export type BeachTimeOfDay = "dawn" | "day" | "dusk" | "night";
export type BeachLayerName = "sky" | "sea" | "sand" | "foreground";
export type BeachLayers = Record<BeachLayerName, Sprite>;
export const BEACH_SIZE = { width: 320, height: 180 } as const;
export const BEACH_LAYER_ORDER: BeachLayerName[] = ["sky", "sea", "sand", "foreground"];
/** Pixel offsets at full parallax; scale these as a group, never fractionally. */
export const BEACH_PARALLAX = { sky: 0, sea: 1, sand: 2, foreground: 4 } as const;
export const BEACH_TIMES: BeachTimeOfDay[] = ["dawn", "day", "dusk", "night"];

/** Exact endpoint behaviour is retained for callers of the original module. */
export function mixColor(a: string, b: string, k: number): string {
  const blend = Math.max(0, Math.min(1, k));
  if (blend === 0) return a;
  if (blend === 1) return b;
  return "#" + [1, 3, 5].map((i) => {
    const x = parseInt(a.slice(i, i + 2), 16);
    const y = parseInt(b.slice(i, i + 2), 16);
    return Math.round(x + (y - x) * blend).toString(16).padStart(2, "0");
  }).join("");
}

/** Integer-only painter. Colour keys are assigned once when a palette is made. */
class Layer {
  private pixels = Array.from({ length: 180 }, () => Array<string>(320).fill("."));
  constructor(private palette: Record<string, string | null>) {}
  rect(x: number, y: number, w: number, h: number, c: string) {
    const left = Math.max(0, Math.round(x)), top = Math.max(0, Math.round(y));
    const right = Math.min(320, Math.round(x + w)), bottom = Math.min(180, Math.round(y + h));
    for (let yy = top; yy < bottom; yy++) this.pixels[yy].fill(c, left, right);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = -ry; y <= ry; y++) {
      const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      this.rect(cx - half, cy + y, half * 2 + 1, 1, c);
    }
  }
  sprite(): Sprite { return { palette: this.palette, rows: this.pixels.map((r) => r.join("")) }; }
}

function makePalette(day: number, level: number, time?: BeachTimeOfDay) {
  const dusk = time === "dusk" ? 0.7 : time === "dawn" ? 0.45 : 0;
  const cool = level >= 2 ? 0.06 : 0;
  const light = (night: string, daylight: string) => {
    let c = mixColor(night, daylight, day);
    if (dusk) c = mixColor(c, token.blush, dusk * 0.28);
    if (cool) c = mixColor(c, token.lilac, cool);
    return c;
  };
  return {
    ".": null,
    a: light(mixColor(token.bruise, token.lilac, 0.13), token.sky),
    b: light(mixColor(token.bruise, token.lilac, 0.22), mixColor(token.sky, token.lilac, 0.16)),
    c: light(mixColor(token.plum, token.lilac, 0.24), mixColor(token.sky, token.cream, 0.22)),
    d: light(mixColor(token.plum, token.blush, 0.25), mixColor(token.blush, token.cream, 0.4)),
    e: light(mixColor(token.plum, token.peach, 0.31), mixColor(token.peach, token.cream, 0.48)),
    f: light(mixColor(token.plum, token.butter, 0.4), mixColor(token.butter, token.cream, 0.62)),
    g: light(mixColor(token.plum, token.lilac, 0.45), mixColor(token.cream, token.sky, 0.14)),
    h: light(mixColor(token.plum, token.lilac, 0.3), mixColor(token.cream, token.blush, 0.35)),
    i: light(mixColor(token.bruise, token.sky, 0.28), mixColor(token.lilac, token.sky, 0.55)),
    j: light(mixColor(token.bruise, token.sky, 0.2), mixColor(token.sky, token.mint, 0.45)),
    k: light(mixColor(token.bruise, token.sky, 0.3), mixColor(token.sky, token.mint, 0.66)),
    l: light(mixColor(token.plum, token.sky, 0.32), mixColor(token.mint, token.cream, 0.1)),
    m: light(mixColor(token.plum, token.sky, 0.46), mixColor(token.mint, token.cream, 0.48)),
    n: light(mixColor(token.plum, token.lilac, 0.23), mixColor(token.peach, token.lilac, 0.3)),
    o: light(mixColor(token.plum, token.blush, 0.27), mixColor(token.peach, token.cream, 0.14)),
    p: light(mixColor(token.plum, token.lilac, 0.36), mixColor(token.butter, token.cream, 0.34)),
    q: light(mixColor(token.plum, token.lilac, 0.48), mixColor(token.cream, token.butter, 0.1)),
    r: light(token.bruise, mixColor(token.plum, token.sky, 0.2)),
    s: light(mixColor(token.bruise, token.lilac, 0.22), mixColor(token.plum, token.lilac, 0.4)),
    u: light(mixColor(token.bruise, token.sky, 0.31), mixColor(token.lilac, token.sky, 0.4)),
    v: light(mixColor(token.bruise, token.mint, 0.21), mixColor(token.mint, token.plum, 0.35)),
    w: light(mixColor(token.bruise, token.mint, 0.34), mixColor(token.mint, token.cream, 0.3)),
    x: light(mixColor(token.plum, token.cream, 0.55), token.cream),
    y: level >= 5 ? token.blood : light(mixColor(token.blood, token.butter, 0.4), token.butter),
    z: light(mixColor(token.plum, token.lilac, 0.16), mixColor(token.plum, token.lilac, 0.36)),
    B: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "04",
    C: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "08",
    D: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "0c",
    E: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "12",
    F: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "18",
    G: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "20",
    H: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "28",
    I: (level >= 5 ? mixColor(token.blood, token.peach, 0.45) : token.butter) + "30",
    R: light(mixColor(token.bruise, token.sky, 0.19), mixColor(token.sky, token.lilac, 0.24)),
  } satisfies Record<string, string | null>;
}

const stateCache = new Map<string, BeachLayers>();
/**
 * Four transparent 320x180 layers. Native density never changes between layers.
 * Use timeOfDay for a still art variant; omitted, the original level schedule applies.
 * Time is seconds. Motion is deliberately six frames per second, not smooth subpixels.
 */
export function createBeachLayers(
  level = 0,
  t = 0,
  phase?: BeachPhase,
  timeOfDay?: BeachTimeOfDay,
): BeachLayers {
  level = Math.max(0, Math.min(5, Math.round(level)));
  const day = phase ? Math.max(0, Math.min(1, phase.day)) : timeOfDay
    ? ({ dawn: 0.6, day: 1, dusk: 0.3, night: 0 }[timeOfDay])
    : [1, 1, 0.94, 0.82, 0.3, 0][level];
  const tide = Math.round(phase ? phase.tide : level * 2);
  const frame = ((Math.floor(Math.max(0, t) * 6) % 48) + 48) % 48;
  const daylight = Math.round(day * 24) / 24;
  const cloudShift = Math.floor(Math.max(0, t) / 2) % 370;
  const key = [level, frame, daylight, tide, cloudShift, timeOfDay ?? "auto"].join(":");
  const cached = stateCache.get(key);
  if (cached) return cached;
  const palette = makePalette(daylight, level, timeOfDay);
  const sky = new Layer(palette), sea = new Layer(palette);
  const sand = new Layer(palette), foreground = new Layer(palette);

  // Broad quiet bands keep desktop captions legible; dithering only bridges edges.
  const skyBands = [[0, 23, "a"], [23, 17, "b"], [40, 14, "c"], [54, 12, "d"], [66, 14, "e"], [80, 8, "f"]] as const;
  for (const [y, h, c] of skyBands) sky.rect(0, y, 320, h, c);
  for (const [y, , c] of skyBands.slice(1))
    for (let x = 1; x < 320; x += 4) sky.rect(x, y - 1, 1, 1, c);
  // A stepped disc, not an antialiased circle. No blinking light or flash.
  sky.ellipse(247, daylight < 0.15 ? 27 : 39, 9, 9, "h");
  sky.ellipse(245, daylight < 0.15 ? 25 : 37, 7, 7, "x");
  if (daylight < 0.15) sky.ellipse(249, 23, 7, 7, "a");
  for (const [x, y, w] of [[28, 22, 36], [124, 15, 31], [193, 51, 39], [277, 20, 23]]) {
    const xx = ((x + cloudShift + 30) % 370) - 30;
    sky.rect(xx, y + 3, w, 3, "h");
    sky.rect(xx + 6, y, w - 16, 3, "g");
    sky.rect(xx - 3, y + 6, w + 8, 2, "h");
    sky.rect(xx + 5, y + 7, w - 4, 1, "c");
  }
  if (daylight < 0.4) {
    for (const [x, y] of [[18, 12], [83, 19], [111, 8], [171, 25], [216, 12], [285, 40], [304, 11]]) {
      sky.rect(x, y, 1, 1, "g");
      if (x === 171) { sky.rect(x - 1, y, 3, 1, "h"); sky.rect(x, y - 1, 1, 3, "h"); }
    }
  }
  // Distant headlands. The wide, shallow step pattern is softer than jagged noise.
  for (let x = 0; x < 320; x++) {
    const ridge = 76 + Math.round(Math.sin(x * 0.043) * 2 + Math.sin(x * 0.012 + 1) * 3);
    sky.rect(x, ridge, 1, 88 - ridge, "i");
  }
  sea.rect(0, 85, 320, 95, "j");
  sea.rect(0, 89, 320, 15, "k");
  sea.rect(0, 104, 320, 76, "l");
  sea.rect(0, 85, 320, 1, "m");
  // A soft eight-second sweep stays within the scenery, never strobes.
  if (daylight < 0.4) {
    const reach = Math.round(Math.sin(frame * Math.PI / 24) * 115);
    const length = Math.max(1, Math.abs(reach));
    for (let i = 0; i < length; i++) {
      const x = 57 + Math.sign(reach) * i;
      const centre = 52 + Math.round(i * 0.045);
      const width = 1 + Math.floor(i / 10);
      for (let dy = -width; dy <= width; dy++) {
        // Soft radial and distance falloff, with sparse pixels at the fringe.
        // The transparent foreground carries the light over the intact sky.
        const radial = 1 - Math.abs(dy) / (width + 1);
        const intensity = Math.floor(Math.sqrt(1 - i / length) * radial * radial * 7);
        if (intensity < 1 || (intensity < 3 && (x + centre + dy) % 2)) continue;
        foreground.rect(x, centre + dy, 1, 1, "BCDEFGHI"[intensity]);
      }
    }
  }
  // Sparse reflection in a tapered column beneath the disc.
  for (let y = 89; y < 138; y += 4) {
    const width = 5 + Math.floor((y - 89) / 3);
    const offset = Math.round(Math.sin(y * 0.2 + frame * Math.PI / 24) * 3);
    sea.rect(246 - width / 2 + offset, y, width, 1, level >= 5 ? "y" : "m");
  }
  for (let row = 0; row < 8; row++) {
    const y = 91 + row * 8;
    const shift = Math.round(Math.sin(frame * Math.PI / 24 + row) * 2);
    for (let i = 0; i < 7; i++) {
      const x = ((i * 47 + row * 29) % 337) - 12 + shift;
      sea.rect(x, y + (i % 3), 8 + ((i * 5 + row) % 14), 1, row % 2 ? "k" : "m");
    }
  }
  // Curved coastline: wet margin, foam, then a clean warm sand ramp.
  const shore = (x: number) => 110 + Math.round(x * 0.16 + Math.sin(x * 0.022) * 4) - tide;
  const wave = Math.sin(frame * Math.PI / 24) * 2;
  for (let x = 0; x < 320; x++) {
    const y = shore(x);
    sand.rect(x, y, 1, 180 - y, "n");
    sand.rect(x, y + 6, 1, 180 - y - 6, "o");
    sand.rect(x, y + 14, 1, 180 - y - 14, "p");
    sand.rect(x, y + 24, 1, 180 - y - 24, "q");
    const foam = y - 2 + Math.round(wave + Math.sin(x * 0.08) * 1.4);
    if ((x + frame) % 31 < 24) sea.rect(x, foam, 1, 1, "x");
    if (x % 13 < 8) sand.rect(x, y + 3, 1, 1, "m");
  }
  // Broad reflected sky on wet sand. Crosshatch remains very sparse.
  for (let i = 0; i < 60; i++) {
    const x = (i * 71 + 13) % 320, y = shore(x) + 8 + (i * 17) % 28;
    sand.rect(x, y, 1 + (i % 3), 1, i % 4 ? "p" : "n");
  }

  // Left promontory and distant lighthouse: dark base, cream body, lit top-left.
  sky.rect(17, 82, 80, 4, "s"); sky.rect(25, 80, 62, 3, "s");
  sky.rect(38, 78, 35, 3, "u"); sky.rect(51, 58, 11, 22, "r");
  sky.rect(52, 58, 9, 21, "x"); sky.rect(58, 59, 3, 20, "u");
  sky.rect(54, 68, 2, 4, "s"); sky.rect(55, 76, 3, 4, "r");
  sky.rect(49, 55, 15, 3, "r"); sky.rect(51, 49, 11, 6, "s");
  sky.rect(53, 50, 7, 4, "y"); sky.rect(53, 50, 3, 1, "x");
  sky.rect(48, 47, 17, 2, "r"); sky.rect(51, 45, 11, 2, "s");
  sky.rect(54, 43, 5, 2, "u");

  // Tide pools and selected stones, each with a top-left highlight and a right shadow.
  const stone = (cx: number, cy: number, rx: number, ry: number) => {
    foreground.ellipse(cx + 1, cy + 2, rx + 2, ry, "n");
    foreground.ellipse(cx, cy, rx, ry, "r");
    foreground.ellipse(cx - 1, cy - 1, Math.max(1, rx - 2), Math.max(1, ry - 1), "s");
    foreground.rect(cx - rx + 2, cy - ry + 1, Math.max(1, rx - 2), 1, "u");
  };
  foreground.ellipse(124, 163, 22, 6, "n");
  foreground.ellipse(123, 162, 21, 5, "s");
  foreground.ellipse(121, 161, 18, 3, "v");
  foreground.rect(109, 160, 16, 1, "w");
  foreground.rect(128, 162, 9, 1, "k");
  if ((frame >= 8 && frame <= 10) || (frame >= 31 && frame <= 33)) {
    const sx = frame < 20 ? 116 : 130;
    foreground.rect(sx, 160, 1, 3, "x");
    foreground.rect(sx - 1, 161, 3, 1, "x");
  }
  stone(99, 161, 6, 3); stone(145, 165, 5, 2);
  stone(23, 153, 12, 6); stone(42, 157, 8, 4); stone(6, 159, 8, 4);
  stone(196, 167, 7, 3); stone(282, 175, 9, 3);
  if (level >= 2) { stone(68, 136 - tide, 5, 2); stone(77, 142 - tide, 3, 2); }
  // Foreground grasses frame the scene while leaving the icon field quiet.
  for (let i = 0; i < 15; i++) {
    const x = 3 + i * 3, height = 3 + (i * 7) % 10;
    foreground.rect(x, 180 - height, 1, height, i % 3 ? "v" : "s");
    if (i % 2) foreground.rect(x - 1, 177 - height, 1, 4, "w");
  }
  // Rain is isolated to the foreground, so it can be held or omitted by an adapter.
  if (level >= 3) {
    for (let i = 0; i < 120; i++) {
      const x = (i * 79 + Math.floor(frame / 3)) % 320;
      const y = (i * 47 + frame * 4) % 180;
      foreground.rect(x, y, 1, 2, "R");
      foreground.rect(x - 1, y + 2, 1, 1, "R");
      if (i % 15 === 0 && y > shore(x)) foreground.rect(x - 2, y + 3, 3, 1, "p");
    }
  }
  const result = { sky: sky.sprite(), sea: sea.sprite(), sand: sand.sprite(), foreground: foreground.sprite() };
  if (stateCache.size >= 32) stateCache.delete(stateCache.keys().next().value!);
  stateCache.set(key, result);
  return result;
}

type Span = { x: number; y: number; width: number; color: string };
const spans = new WeakMap<Sprite, Span[]>();
/** A fillRect-only target also works in the Node contact-sheet renderer. */
export type BeachTarget = { fillStyle: string | CanvasGradient | CanvasPattern; fillRect(x: number, y: number, w: number, h: number): void };
export function paintBeachLayer(ctx: BeachTarget, sprite: Sprite, offsetX = 0, offsetY = 0) {
  let runs = spans.get(sprite);
  if (!runs) {
    runs = [];
    sprite.rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const start = x, key = row[x], color = sprite.palette[key];
        while (x < row.length && row[x] === key) x++;
        if (color) runs!.push({ x: start, y, width: x - start, color });
      }
    });
    spans.set(sprite, runs);
  }
  const dx = Math.round(offsetX), dy = Math.round(offsetY);
  for (const run of runs) {
    ctx.fillStyle = run.color;
    ctx.fillRect(run.x + dx, run.y + dy, run.width, 1);
  }
}

/** Drop-in replacement for the existing paintBeach; no DOM is required. */
export function paintBeach(ctx: BeachTarget, level: number, t: number, phase?: BeachPhase) {
  const layers = createBeachLayers(level, t, phase);
  for (const name of BEACH_LAYER_ORDER) paintBeachLayer(ctx, layers[name]);
}
