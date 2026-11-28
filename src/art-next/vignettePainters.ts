/**
 * Code-drawn pixel vignettes for the episode playback panel in Waveline
 * (docs/ART_STYLE.md). Same rules as the ending cutscenes: a 160 x 90
 * logical canvas, integer rectangles only, token colours, light from the
 * top left, and pure painters (the same scene and time always draw the same
 * pixels). Motion is small: a pixel of bob or drift on a slow clock.
 *
 * These are generic places and objects only. No people, no faces, no text
 * and no marks that could stand for anything: a vignette never shows more
 * than the recording says aloud. Which picture goes with which part of a
 * recording is content (src/content/episodeVignettes.ts).
 */
import { mix, TOKENS as C } from "./core";
import type { Pen, SceneFrame } from "./cutscenePainters";

const W = 160,
  H = 90;
const INK = C.ink;
const shadeOf = (c: string) => mix(c, C.plum, 0.3);
const lightOf = (c: string) => mix(c, C.cream, 0.45);

/** A slow one-pixel bob: -1, 0 or 1, on a period of `ms`. */
const bob = (t: number, ms: number, phase = 0) =>
  Math.round(Math.sin(((t + phase) / ms) * Math.PI * 2));

function bands(p: Pen, y0: number, y1: number, colors: string[]) {
  const h = (y1 - y0) / colors.length;
  colors.forEach((c, i) =>
    p.rect(c, 0, Math.round(y0 + i * h), W, Math.ceil(h) + 1),
  );
}

/** The small distant tower on the left headland (the recurring coast). */
function headland(p: Pen, y: number) {
  p.rect(C.plum, 0, y - 4, 34, 4);
  p.rect(C.plum, 0, y - 7, 18, 3);
  p.rect(INK, 9, y - 15, 4, 8);
  p.rect(C.cream, 9, y - 14, 1, 6);
  p.rect(C.butter, 10, y - 17, 2, 2);
}

function gull(p: Pen, x: number, y: number) {
  p.rect(INK, x, y, 2, 1);
  p.rect(INK, x + 2, y + 1, 1, 1);
  p.rect(INK, x + 3, y, 2, 1);
}

/** One floating lantern: dark frame, shaded housing, small warm core. */
function floatLantern(p: Pen, x: number, y: number, water: string) {
  p.rect(INK, x, y, 5, 6);
  p.rect(mix(C.butter, C.plum, 0.25), x + 1, y + 1, 3, 4);
  p.rect(C.butter, x + 2, y + 2, 1, 2);
  p.rect(INK, x - 1, y + 6, 7, 1);
  // A short reflection, broken by the water.
  p.rect(mix(C.butter, water, 0.55), x + 1, y + 8, 3, 1);
  p.rect(mix(C.butter, water, 0.75), x + 2, y + 10, 2, 1);
}

function deskTop(p: Pen, y: number, top: string) {
  p.rect(INK, 0, y, W, 1);
  p.rect(lightOf(top), 0, y + 1, W, 1);
  p.rect(top, 0, y + 2, W, H - y - 2);
  p.rect(shadeOf(top), 0, y + 6, W, H - y - 6);
}

/** A sheet of paper with ruled lines (no writing), a folded top-right corner. */
function sheet(p: Pen, x: number, y: number, w: number, h: number) {
  p.rect(INK, x - 1, y - 1, w + 2, h + 2);
  p.rect(C.cream, x, y, w, h);
  p.rect(shadeOf(C.cream), x + w - 1, y + 4, 1, h - 4);
  p.rect(shadeOf(C.cream), x, y + h - 1, w, 1);
  for (let ly = y + 6; ly < y + h - 3; ly += 4)
    p.rect(mix(C.cream, C.lilac, 0.55), x + 3, ly, w - 7, 1);
  // Folded corner.
  p.rect(C.bruise, x + w - 4, y, 4, 4);
  p.rect(INK, x + w - 4, y, 1, 4);
  p.rect(INK, x + w - 4, y + 3, 4, 1);
  p.rect(lightOf(C.lilac), x + w - 3, y, 2, 3);
}

type Painter = (p: Pen, f: SceneFrame) => void;

export const vignettePainters: Record<string, Painter> = {
  /** A microphone on a desk with a steady on-air lamp and a level meter. */
  vStudio(p, { t }) {
    const wall = mix(C.plum, C.bruise, 0.45);
    p.rect(wall, 0, 0, W, H);
    p.rect(mix(wall, C.lilac, 0.12), 0, 0, W, 4);
    // Acoustic panels.
    for (let x = 8; x < W; x += 36) {
      p.rect(INK, x, 10, 26, 34);
      p.rect(mix(C.plum, C.lilac, 0.25), x + 1, 11, 24, 32);
      for (let y = 14; y < 42; y += 6)
        p.rect(shadeOf(mix(C.plum, C.lilac, 0.25)), x + 2, y, 22, 2);
    }
    // On-air lamp: steady, never blinking.
    p.rect(INK, 126, 4, 22, 8);
    p.rect(mix(C.hotpink, C.plum, 0.25), 127, 5, 20, 6);
    p.rect(mix(C.hotpink, C.cream, 0.3), 128, 6, 8, 1);
    deskTop(p, 66, "#6b5a50");
    // Microphone on a short stand.
    const y = 26 + bob(t, 4800);
    p.rect(INK, 74, y, 12, 22);
    p.rect("#8a8094", 75, y + 1, 10, 20);
    p.rect(lightOf("#8a8094"), 76, y + 2, 3, 17);
    for (let gy = y + 4; gy < y + 19; gy += 3)
      p.rect(shadeOf("#8a8094"), 79, gy, 5, 1);
    p.rect(INK, 72, y + 22, 16, 2);
    p.rect(INK, 79, y + 24, 2, 66 - y - 24);
    p.rect(INK, 70, 64, 20, 3);
    p.rect("#b9b3bf", 71, 64, 18, 1);
    // Level meter on the recorder: bars rise and fall on a slow step.
    p.rect(INK, 104, 70, 40, 14);
    p.rect("#3b3346", 105, 71, 38, 12);
    const step = Math.floor(t / 250);
    for (let i = 0; i < 8; i++) {
      const lvl = 2 + ((i * 7 + step * 3 + ((i * step) % 5)) % 8);
      p.rect(i < 6 ? C.mint : C.butter, 107 + i * 4, 81 - lvl, 3, lvl);
    }
    p.rect(INK, 16, 72, 40, 10);
    p.rect("#4a4558", 17, 73, 38, 8);
    p.rect(lightOf("#4a4558"), 17, 73, 38, 1);
    p.rect(C.mint, 21, 76, 4, 2);
  },

  /** A harbor in the morning: calm water, pilings, gulls drifting. */
  vHarbor(p, { t }) {
    bands(p, 0, 46, [
      mix(C.sky, C.cream, 0.35),
      C.sky,
      mix(C.sky, C.blush, 0.4),
      mix(C.peach, C.butter, 0.4),
    ]);
    headland(p, 46);
    bands(p, 46, H, [
      mix(C.sky, C.plum, 0.15),
      mix(C.sky, C.plum, 0.3),
      mix(C.sky, C.plum, 0.45),
    ]);
    // Foam lines drift one pixel at a time.
    const drift = Math.floor(t / 600) % 12;
    for (let y = 52; y < H; y += 9)
      for (let x = (y * 7 + drift) % 24; x < W; x += 24)
        p.rect(lightOf(C.sky), x, y, 6, 1);
    // Pier on the right.
    p.rect(INK, 104, 40, W - 104, 4);
    p.rect("#a07c5c", 104, 41, W - 104, 2);
    p.rect(lightOf("#a07c5c"), 104, 41, W - 104, 1);
    for (let x = 108; x < W; x += 12) {
      p.rect(INK, x, 44, 4, 30);
      p.rect("#7a5c44", x + 1, 44, 2, 29);
      p.rect(mix("#7a5c44", C.sky, 0.5), x + 1, 75, 2, 6);
    }
    // A small moored boat bobbing.
    const by = 58 + bob(t, 3600);
    p.rect(INK, 44, by, 30, 7);
    p.rect(C.cream, 45, by + 1, 28, 3);
    p.rect(C.blush, 45, by + 4, 28, 2);
    p.rect(INK, 58, by - 12, 1, 12);
    p.rect(C.cream, 59, by - 11, 8, 9);
    p.rect(shadeOf(C.cream), 59, by - 4, 8, 2);
    // Two gulls crossing slowly.
    const gx = Math.floor(t / 400) % (W + 40);
    gull(p, 30 + gx * 0.5 - 20, 14 + bob(t, 2600));
    gull(p, 46 + gx * 0.5 - 20, 20 + bob(t, 2600, 900));
  },

  /** Small lanterns floating on calm evening water. */
  vLanterns(p, { t }) {
    bands(p, 0, 40, [
      mix(C.bruise, C.plum, 0.4),
      mix(C.plum, C.lilac, 0.25),
      mix(C.lilac, C.blush, 0.4),
    ]);
    headland(p, 40);
    const water = mix(C.plum, C.bruise, 0.5);
    bands(p, 40, H, [mix(C.plum, C.bruise, 0.3), water, C.bruise]);
    for (let y = 46; y < H; y += 7)
      for (let x = (y * 11) % 30; x < W; x += 30)
        p.rect(mix(water, C.lilac, 0.35), x, y, 8, 1);
    const spots: [number, number][] = [
      [26, 54],
      [52, 66],
      [78, 50],
      [100, 70],
      [126, 58],
      [146, 46],
    ];
    spots.forEach(([x, y], i) => {
      const dx = Math.floor(t / 1500 + i) % 2;
      floatLantern(p, x + dx, y + bob(t, 3000, i * 700), water);
    });
  },

  /** A stack of papers on a desk under a small lamp. */
  vPapers(p, { t }) {
    p.rect(mix(C.plum, C.bruise, 0.35), 0, 0, W, H);
    p.rect(mix(C.plum, C.bruise, 0.2), 0, 0, W, 20);
    deskTop(p, 28, "#8a6a4a");
    sheet(p, 30, 36, 46, 44);
    sheet(p, 38, 33, 46, 44);
    // The top sheet slides a pixel now and then, as if just set down.
    const nudge = Math.floor(t / 2200) % 2;
    sheet(p, 50 + nudge, 30, 48, 46);
    // A folder at the side.
    p.rect(INK, 108, 44, 40, 32);
    p.rect(C.butter, 109, 45, 38, 30);
    p.rect(lightOf(C.butter), 109, 45, 38, 2);
    p.rect(shadeOf(C.butter), 109, 70, 38, 5);
    p.rect(INK, 112, 41, 14, 4);
    p.rect(C.butter, 113, 42, 12, 3);
    // Lamp foot and pool of light.
    p.rect(mix("#8a6a4a", C.butter, 0.25), 120, 32, 30, 4);
    p.rect(INK, 130, 6, 2, 26);
    p.rect(INK, 122, 2, 18, 6);
    p.rect(C.mint, 123, 3, 16, 4);
    p.rect(lightOf(C.mint), 123, 3, 6, 1);
    p.rect(C.butter, 128, 8, 6, 1);
  },

  /** Low tide under a pier: wet sand, pools, stones, water easing in and out. */
  vTide(p, { t }) {
    bands(p, 0, 34, [
      mix(C.lilac, C.sky, 0.5),
      mix(C.sky, C.cream, 0.3),
      mix(C.blush, C.peach, 0.5),
    ]);
    headland(p, 34);
    const sea = mix(C.sky, C.plum, 0.35);
    p.rect(sea, 0, 34, W, 14);
    p.rect(lightOf(sea), 0, 35, W, 1);
    // Wet diagonal shoreline; the waterline eases two pixels in and out.
    const ease = bob(t, 6000) + 1;
    const sand = C.peach,
      wet = mix(C.peach, C.plum, 0.25);
    for (let y = 48; y < H; y++) {
      const edge = Math.round((y - 48) * 2.2) + ease;
      p.rect(sea, 0, y, Math.max(0, 40 - edge), 1);
      p.rect(wet, Math.max(0, 40 - edge), y, 18, 1);
      p.rect(sand, Math.max(0, 58 - edge), y, W, 1);
    }
    p.rect(lightOf(sea), 0, 48, 40 + ease, 1);
    // Reflective pools and rounded stones.
    p.rect(mix(C.sky, C.peach, 0.3), 86, 72, 14, 3);
    p.rect(lightOf(C.sky), 88, 72, 4, 1);
    p.rect(mix(C.sky, C.peach, 0.3), 120, 80, 18, 3);
    for (const [x, y] of [
      [74, 64],
      [108, 76],
      [140, 66],
    ] as const) {
      p.rect(INK, x, y, 7, 5);
      p.rect("#8a8094", x + 1, y + 1, 5, 3);
      p.rect(lightOf("#8a8094"), x + 1, y + 1, 2, 1);
    }
    // The pier deck crossing above, its pilings standing on the sand.
    p.rect(INK, 60, 18, W - 60, 5);
    p.rect("#a07c5c", 60, 19, W - 60, 3);
    p.rect(lightOf("#a07c5c"), 60, 19, W - 60, 1);
    for (let x = 66; x < W; x += 22) {
      const foot = 52 + Math.round((x - 66) * 0.3);
      p.rect(INK, x, 23, 5, foot - 23);
      p.rect("#7a5c44", x + 1, 23, 3, foot - 24);
      p.rect(shadeOf(sand), x - 1, foot, 7, 2);
    }
    // Sparse foreground grass.
    for (const x of [6, 10, 150, 154])
      p.rect(mix(C.mint, C.plum, 0.3), x, 84, 1, 6);
  },

  /** An open notebook with blank ruled pages and a pencil. */
  vNotebook(p, { t }) {
    p.rect(mix(C.plum, C.bruise, 0.3), 0, 0, W, H);
    deskTop(p, 10, "#6b5a50");
    // Cover and two pages.
    p.rect(INK, 18, 14, 124, 70);
    p.rect(C.plum, 19, 15, 122, 68);
    for (const x of [22, 81]) {
      p.rect(C.cream, x, 17, 57, 64);
      for (let y = 25; y < 79; y += 6)
        p.rect(mix(C.cream, C.sky, 0.5), x + 2, y, 53, 1);
      p.rect(mix(C.cream, C.blush, 0.6), x + 8, 17, 1, 64);
    }
    p.rect(shadeOf(C.cream), 78, 17, 3, 64);
    // Three ruled columns on the right page, left blank.
    p.rect(mix(C.cream, C.lilac, 0.5), 100, 21, 1, 58);
    p.rect(mix(C.cream, C.lilac, 0.5), 118, 21, 1, 58);
    // A pencil resting across the page, rolling a pixel.
    const roll = Math.floor(t / 1800) % 2;
    const px = 92 + roll,
      py = 62;
    p.rect(INK, px, py, 44, 5);
    p.rect(C.butter, px + 1, py + 1, 34, 3);
    p.rect(lightOf(C.butter), px + 1, py + 1, 34, 1);
    p.rect(C.blush, px + 35, py + 1, 5, 3);
    p.rect("#b9b3bf", px + 33, py + 1, 2, 3);
    p.rect(C.peach, px - 4, py + 1, 4, 3);
    p.rect(INK, px - 6, py + 2, 2, 1);
  },

  /** Rain on a window at night, a small lamp on the sill. */
  vNight(p, { t }) {
    p.rect(C.bruise, 0, 0, W, H);
    p.rect(mix(C.bruise, C.plum, 0.25), 0, 0, W, 70);
    // The window.
    const sky = [
      C.bruise,
      mix(C.bruise, C.plum, 0.35),
      mix(C.bruise, C.plum, 0.6),
    ];
    p.rect(INK, 33, 7, 94, 58);
    sky.forEach((c, i) => p.rect(c, 34, 8 + i * 19, 92, 19));
    // Rain falls on the frame clock, sparse and stationary in pattern.
    for (let i = 0; i < 22; i++) {
      const x = 35 + ((i * 37 + 5) % 90);
      const y = 8 + ((i * 53 + Math.floor(t * 0.03)) % 54);
      p.rect(mix(C.sky, C.bruise, 0.45), x, y, 1, 3);
    }
    p.rect(INK, 79, 8, 2, 56);
    p.rect(INK, 34, 35, 92, 2);
    // Sill and lamp.
    p.rect(INK, 28, 64, 104, 4);
    p.rect(mix("#6b5a50", C.butter, 0.2), 29, 65, 102, 2);
    p.rect(mix(C.bruise, C.plum, 0.15), 0, 70, W, H - 70);
    p.rect(INK, 112, 50, 12, 14);
    p.rect(mix(C.butter, C.plum, 0.25), 113, 51, 10, 12);
    p.rect(C.butter, 116, 54, 4, 6);
    p.rect(C.cream, 116, 54, 1, 2);
    p.rect(mix(C.butter, C.bruise, 0.6), 108, 68, 20, 2);
  },
};
