/**
 * Code-drawn pixel art for the ending cutscenes (docs/ART_STYLE.md): a
 * 160 x 90 logical canvas, integer fillRect only, light from the top left,
 * ink outlines, token colours and the authored portrait models. Painters are
 * pure: the same (scene, frame) always draws the same pixels, so a test can
 * render any frame into a grid and the player can redraw at its own pace.
 *
 * Who appears is content (src/content/cutscenes.ts); this file only draws.
 */
import { drawPortrait } from "./portraits";
import type { PixelTarget, PortraitSpec } from "./portraits";
import { mix, TOKENS as C } from "./core";
import { cast, closeUps, type FigureLook } from "../content/cutscenes";
import type { Mouth } from "../engine/vfx/cutscene";
import { vignettePainters } from "./vignettePainters";

export const W = 160,
  H = 90;

export type SceneFrame = {
  /** Ms into the shot (already snapped to the frame clock, or held). */
  t: number;
  /** Reduce Flashing: lights hold one colour. */
  steadyLights: boolean;
  /** A close-up speaker's mouth frame. */
  mouth: Mouth;
  /** A close-up face's blink frame. */
  eyesClosed: boolean;
};

/** Integer-snapped rectangles on any fillRect surface. */
export class Pen {
  constructor(
    readonly target: PixelTarget,
    readonly ox = 0,
    readonly oy = 0,
  ) {}
  rect(c: string, x: number, y: number, w = 1, h = 1) {
    if (w <= 0 || h <= 0) return;
    this.target.fillStyle = c;
    this.target.fillRect(
      Math.round(x) + this.ox,
      Math.round(y) + this.oy,
      Math.round(w),
      Math.round(h),
    );
  }
  /** A pen whose origin is moved by (x, y). */
  at(x: number, y: number) {
    return new Pen(
      this.target,
      this.ox + Math.round(x),
      this.oy + Math.round(y),
    );
  }
  /** A PixelTarget for painters that draw in their own coordinates. */
  surface(): PixelTarget {
    const pen = this;
    return {
      fillStyle: "#000000",
      fillRect(x, y, w, h) {
        pen.rect(String(this.fillStyle), x, y, w, h);
      },
    };
  }
}

const INK = C.ink;
const shadeOf = (c: string) => mix(c, C.plum, 0.3);
const lightOf = (c: string) => mix(c, C.cream, 0.45);
const inkShade = (c: string) => mix(c, INK, 0.35);

// ------------------------------------------------------------- shared parts

/** Horizontal colour bands from y0 to y1 (sky gradients without blur). */
function bands(p: Pen, y0: number, y1: number, colors: string[]) {
  const h = (y1 - y0) / colors.length;
  colors.forEach((c, i) =>
    p.rect(c, 0, Math.round(y0 + i * h), W, Math.ceil(h) + 1),
  );
}

/** Sparse stationary-pattern rain that falls on the frame clock. */
function rain(
  p: Pen,
  t: number,
  color: string,
  count = 26,
  top = 0,
  bottom = H,
) {
  const span = bottom - top;
  for (let i = 0; i < count; i++) {
    const x = (i * 37 + 11) % W;
    const y = top + ((i * 53 + Math.floor(t * 0.09)) % span);
    p.rect(color, x, y, 1, 3);
  }
}

/** Two alternating lights (or both steady, half lit, under Reduce Flashing). */
function lightBar(p: Pen, x: number, y: number, t: number, steady: boolean) {
  const red = C.blood,
    blue = "#4f6fc4";
  const phase = Math.floor(t / 600) % 2 === 0;
  const left = steady
    ? mix(red, C.cream, 0.15)
    : phase
      ? mix(red, C.cream, 0.3)
      : shadeOf(red);
  const right = steady
    ? mix(blue, C.cream, 0.15)
    : phase
      ? shadeOf(blue)
      : mix(blue, C.cream, 0.3);
  p.rect(INK, x - 1, y - 1, 10, 4);
  p.rect(left, x, y, 4, 2);
  p.rect(right, x + 4, y, 4, 2);
  // A soft one-pixel spill on the roof, never a flash across the frame.
  if (!steady)
    p.rect(
      phase ? mix(red, C.bruise, 0.6) : mix(blue, C.bruise, 0.6),
      phase ? x - 3 : x + 9,
      y,
      2,
      2,
    );
}

function policeCar(
  p: Pen,
  x: number,
  y: number,
  t: number,
  steady: boolean,
  facing = 1,
) {
  const body = "#e9e4ee",
    door = "#3e4f7a";
  p.rect(INK, x, y + 4, 34, 9);
  p.rect(INK, x + 7, y, 19, 6);
  p.rect(mix(C.sky, C.bruise, 0.4), x + 9, y + 1, 7, 4);
  p.rect(mix(C.sky, C.bruise, 0.4), x + 17, y + 1, 7, 4);
  p.rect(body, x + 1, y + 5, 32, 6);
  p.rect(lightOf(body), x + 1, y + 5, 32, 1);
  p.rect(door, x + 11, y + 7, 12, 3);
  p.rect(C.cream, facing > 0 ? x + 32 : x + 1, y + 6, 1, 2);
  for (const wx of [x + 4, x + 24]) {
    p.rect(INK, wx, y + 10, 7, 5);
    p.rect("#6c6474", wx + 2, y + 11, 3, 3);
  }
  lightBar(p, x + 13, y - 2, t, steady);
}

function van(p: Pen, x: number, y: number) {
  p.rect(INK, x, y, 40, 20);
  p.rect("#d8d3dc", x + 1, y + 1, 38, 15);
  p.rect(lightOf("#d8d3dc"), x + 1, y + 1, 38, 1);
  p.rect(mix(C.sky, C.bruise, 0.4), x + 30, y + 3, 8, 6);
  p.rect("#3e4f7a", x + 1, y + 10, 38, 2);
  p.rect(INK, x + 14, y + 2, 1, 13);
  for (const wx of [x + 4, x + 28]) {
    p.rect(INK, wx, y + 16, 7, 5);
    p.rect("#6c6474", wx + 2, y + 17, 3, 3);
  }
}

export type Pose =
  | "stand"
  | "walk0"
  | "walk1"
  | "walk2"
  | "walk3"
  | "cuffed"
  | "carry"
  | "raise"
  | "back";

/**
 * A full-length figure, 9 x 22 pixels, feet at y + 21. Facing right unless
 * `facing` is -1 (the figure is mirrored about its own centre).
 */
export function figure(
  p: Pen,
  x: number,
  y: number,
  look: FigureLook,
  pose: Pose = "stand",
  facing = 1,
) {
  const r = (c: string, dx: number, dy: number, w = 1, h = 1) =>
    p.rect(c, facing > 0 ? x + dx : x + 9 - dx - w, y + dy, w, h);
  const skinShade = mix(look.skin, "#754958", 0.3),
    top = look.top,
    topShade = inkShade(top),
    topLight = lightOf(top),
    legShade = inkShade(look.legs);
  // Ground shadow.
  r(mix(INK, C.bruise, 0.5), 1, 21, 8, 1);
  // Legs: the near leg in the base colour, the far one in shadow.
  const stride = pose.startsWith("walk") ? Number(pose.slice(4)) : -1;
  const [far, near] =
    stride === 0
      ? [2, 6]
      : stride === 2
        ? [6, 2]
        : stride === 1 || stride === 3
          ? [3, 5]
          : [3, 5];
  for (const [lx, c] of [
    [far, legShade],
    [near, look.legs],
  ] as const) {
    r(INK, lx - 1, 14, 3, 7);
    r(c, lx, 14, 1, 6);
    r(INK, lx - 1, 20, 4, 1);
  }
  // Body.
  r(INK, 1, 7, 7, 8);
  r(top, 2, 7, 5, 7);
  r(topLight, 2, 8, 1, 5);
  r(topShade, 6, 8, 1, 6);
  // Arms and hands by pose.
  if (pose === "cuffed" || pose === "back") {
    r(topShade, 2, 9, 1, 4);
    if (pose === "cuffed") r(C.sky, 1, 12, 1, 1);
  } else if (pose === "carry") {
    r(INK, 5, 8, 5, 5);
    r("#c9a477", 6, 9, 3, 3);
    r(lightOf("#c9a477"), 6, 9, 3, 1);
  } else if (pose === "raise") {
    r(INK, 7, 1, 2, 7);
    r(topShade, 7, 3, 1, 5);
    r(look.skin, 7, 1, 1, 2);
  } else {
    const swing = stride === 0 ? 6 : stride === 2 ? 3 : 5;
    r(topShade, swing, 9, 1, 4);
    r(look.skin, swing, 13, 1, 1);
  }
  // Head.
  r(INK, 2, 0, 5, 7);
  r(INK, 1, 1, 7, 5);
  r(look.skin, 2, 1, 5, 5);
  r(skinShade, 6, 2, 1, 4);
  if (pose !== "back") r(INK, 5, 3, 1, 1);
  if (look.mustache && pose !== "back") r(look.mustache, 5, 5, 2, 1);
  // Hair silhouettes read without colour.
  const hair = look.hair,
    hairLight = lightOf(hair);
  if (look.hairStyle === "bob" || look.hairStyle === "long") {
    r(hair, 1, 0, 7, 2);
    r(hairLight, 2, 0, 3, 1);
    r(hair, 1, 2, 2, look.hairStyle === "long" ? 8 : 4);
    r(hair, 6, 2, 1, 1);
    if (pose === "back") r(hair, 1, 1, 7, 5);
  } else if (look.hairStyle === "short") {
    r(hair, 2, 0, 5, 2);
    r(hair, 1, 1, 2, 2);
    r(hairLight, 3, 0, 2, 1);
    if (pose === "back") r(hair, 1, 1, 7, 4);
  } else if (look.hairStyle === "curly") {
    r(hair, 1, 0, 7, 2);
    r(hair, 1, 2, 2, 2);
    r(hairLight, 2, 0, 1, 1);
    r(hairLight, 5, 0, 1, 1);
    if (pose === "back") r(hair, 1, 1, 7, 4);
  } else if (look.hairStyle === "receding") {
    r(hair, 1, 2, 2, 3);
    r(hairLight, 2, 2, 1, 1);
  } else {
    // Uniform cap with a brim and a butter badge pixel.
    r(hair, 1, 0, 7, 2);
    r(hair, facing > 0 ? 6 : 6, 2, 3, 1);
    r(C.butter, 4, 0, 1, 1);
  }
}

/** Walking from `from` to `to` between two times; then standing. */
function walk(t: number, from: number, to: number, start: number, end: number) {
  const k = Math.max(0, Math.min(1, (t - start) / (end - start)));
  const moving = k > 0 && k < 1;
  const pose: Pose = moving
    ? (`walk${Math.floor(t / 130) % 4}` as Pose)
    : "stand";
  return { x: Math.round(from + (to - from) * k), pose, moving };
}

/** A portrait with expression frames: blink and three mouth shapes. */
export function face(
  p: Pen,
  spec: PortraitSpec,
  x: number,
  y: number,
  mouth: Mouth,
  eyesClosed: boolean,
) {
  const at = p.at(x, y);
  drawPortrait(at.surface(), spec);
  const skin = spec.skin,
    skinDeep = mix(skin, INK, 0.35),
    lip = mix(skin, "#703c53", 0.6),
    inside = mix(lip, INK, 0.55);
  if (eyesClosed) {
    const eyeH = spec.eyes === "round" ? 3 : 2;
    at.rect(skin, 14, 20, 3, eyeH);
    at.rect(skin, 23, 20, 3, eyeH);
    at.rect(skinDeep, 14, 20 + eyeH - 1, 3, 1);
    at.rect(skinDeep, 23, 20 + eyeH - 1, 3, 1);
  }
  if (mouth === "open") {
    at.rect(skin, 16, 28, 8, 3);
    at.rect(lip, 18, 28, 4, 1);
    at.rect(inside, 17, 29, 6, 2);
    at.rect(lip, 18, 31, 4, 1);
  } else if (mouth === "mid") {
    at.rect(skin, 16, 28, 8, 3);
    at.rect(lip, 17, 29, 6, 1);
    at.rect(inside, 18, 30, 4, 1);
  }
}

/** The mascot's lantern shape: crooked handle, shaded housing, small bright core. */
function lantern(p: Pen, x: number, y: number, core: string) {
  p.rect(INK, x + 3, y, 5, 1);
  p.rect(INK, x + 2, y + 1, 1, 2);
  p.rect(INK, x + 8, y + 1, 1, 3);
  p.rect(INK, x + 1, y + 3, 9, 2);
  p.rect("#8a6a4a", x + 2, y + 3, 7, 1);
  p.rect(INK, x, y + 5, 11, 10);
  p.rect(mix(core, C.plum, 0.25), x + 1, y + 6, 9, 8);
  p.rect(mix(core, C.cream, 0.35), x + 2, y + 6, 6, 7);
  p.rect(core, x + 4, y + 8, 3, 4);
  p.rect(C.cream, x + 4, y + 8, 1, 2);
  p.rect(INK, x + 5, y + 6, 1, 8);
  p.rect(INK, x + 1, y + 15, 9, 1);
  p.rect("#8a6a4a", x + 2, y + 14, 7, 1);
}

function desk(p: Pen, y: number, top: string) {
  p.rect(INK, 0, y, W, 1);
  p.rect(lightOf(top), 0, y + 1, W, 1);
  p.rect(top, 0, y + 2, W, H - y - 2);
  p.rect(shadeOf(top), 0, y + 5, W, H - y - 5);
}

function laptop(p: Pen, x: number, y: number, screen: string) {
  p.rect(INK, x, y, 30, 20);
  p.rect(screen, x + 2, y + 2, 26, 15);
  p.rect(INK, x - 3, y + 20, 36, 3);
  p.rect("#b9b3bf", x - 2, y + 20, 34, 1);
}

function windowFrame(
  p: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  sky: string[],
) {
  p.rect(INK, x - 1, y - 1, w + 2, h + 2);
  const band = h / sky.length;
  sky.forEach((c, i) =>
    p.rect(c, x, y + Math.round(i * band), w, Math.ceil(band)),
  );
  p.rect(INK, x + Math.floor(w / 2), y, 1, h);
  p.rect(INK, x, y + Math.floor(h / 2), w, 1);
}

// ------------------------------------------------------------- the scenes

type Painter = (p: Pen, f: SceneFrame) => void;

const NIGHT = [
  C.bruise,
  mix(C.bruise, C.plum, 0.35),
  mix(C.bruise, C.plum, 0.7),
];
const DAWN = [mix(C.lilac, C.sky, 0.5), C.blush, C.peach, C.butter];

export const painters: Record<string, Painter> = {
  e0Arrest(p, { t, steadyLights }) {
    bands(p, 0, 60, NIGHT);
    // Apartment block with a lit doorway.
    p.rect(INK, 6, 8, 60, 52);
    p.rect("#4a3a58", 7, 9, 58, 51);
    for (let wy = 14; wy < 46; wy += 11)
      for (let wx = 12; wx < 60; wx += 12)
        p.rect(wy === 25 && wx === 36 ? C.butter : "#2f2340", wx, wy, 6, 6);
    p.rect(C.butter, 30, 44, 10, 16);
    p.rect(mix(C.butter, C.cream, 0.4), 31, 45, 3, 14);
    bands(p, 60, H, ["#3c3046", "#332840"]);
    p.rect("#5a4b66", 0, 60, W, 1);
    policeCar(p, 112, 54, t, steadyLights, -1);
    const lead = walk(t, 34, 92, 400, 4200);
    figure(p, lead.x, 41, cast.producer, lead.moving ? lead.pose : "cuffed");
    const follow = walk(t, 22, 80, 400, 4200);
    figure(p, follow.x, 41, cast.officer, follow.pose);
  },

  e0Wiped(p, { t }) {
    p.rect(C.bruise, 0, 0, W, H);
    p.rect("#3a2a48", 0, 0, W, 58);
    desk(p, 58, "#5a4a52");
    const k = Math.min(1, t / 2400);
    const dark = t > 3000;
    // A close shot: the screen fills the middle of the frame.
    p.rect(INK, 40, 10, 80, 50);
    p.rect("#4a4558", 41, 11, 78, 48);
    p.rect(dark ? "#1a1222" : "#2f2340", 44, 14, 72, 42);
    p.rect(INK, 32, 58, 96, 6);
    p.rect("#b9b3bf", 33, 58, 94, 2);
    p.rect("#8a8094", 70, 61, 20, 1);
    if (!dark) {
      p.rect(INK, 53, 32, 54, 8);
      p.rect(C.cream, 54, 33, 52, 6);
      p.rect(C.mint, 54, 33, Math.round(52 * k), 6);
      p.rect(mix(C.cream, C.bruise, 0.5), 54, 44, 30, 2);
    } else {
      p.rect("#3b3346", 76, 31, 8, 8);
      p.rect("#2a2236", 78, 33, 4, 4);
    }
  },

  studioEmpty(p, { t }) {
    p.rect("#3a2f48", 0, 0, W, H);
    for (let x = 6; x < W; x += 14)
      for (let y = 6; y < 50; y += 14) {
        p.rect("#2f2640", x, y, 12, 12);
        p.rect("#433756", x, y, 12, 1);
      }
    // The ON AIR sign is dark.
    p.rect(INK, 110, 6, 30, 9);
    p.rect("#4a2a35", 111, 7, 28, 7);
    desk(p, 64, "#6b5a50");
    // Empty chair, mic under its cloth.
    p.rect(INK, 62, 30, 26, 24);
    p.rect("#4a3f58", 63, 31, 24, 22);
    p.rect("#56496a", 63, 31, 24, 2);
    p.rect(INK, 60, 52, 30, 5);
    p.rect("#56496a", 61, 53, 28, 3);
    p.rect(INK, 96, 44, 7, 20);
    p.rect("#8a8094", 97, 45, 5, 6);
    p.rect("#b9b3bf", 95, 42, 9, 6);
    p.rect(INK, 99, 2, 1, 40);
    // Dust drifting in the one lamp beam.
    for (let i = 0; i < 9; i++) {
      const x = 20 + ((i * 29 + Math.floor(t / 90)) % 40);
      const y = 10 + ((i * 17 + Math.floor(t / 140)) % 44);
      p.rect(mix(C.butter, "#3a2f48", 0.5), x, y, 1, 1);
    }
  },

  busDeparts(p, { t }) {
    bands(p, 0, 58, NIGHT);
    p.rect(C.butter, 20, 10, 2, 2);
    bands(p, 58, H, ["#3c3046", "#332840"]);
    // The bus, door open.
    p.rect(INK, 70, 26, 86, 36);
    p.rect("#a1bfae", 71, 27, 84, 28);
    p.rect(lightOf("#a1bfae"), 71, 27, 84, 1);
    for (let wx = 92; wx < 150; wx += 13)
      p.rect(mix(C.butter, C.bruise, 0.3), wx, 31, 10, 10);
    p.rect("#2f2340", 74, 31, 12, 24);
    p.rect(mix(C.butter, C.bruise, 0.2), 75, 32, 10, 22);
    p.rect("#332840", 71, 55, 84, 6);
    for (const wx of [90, 136]) {
      p.rect(INK, wx, 58, 10, 6);
      p.rect("#6c6474", wx + 3, 59, 4, 4);
    }
    // Bus stop pole.
    p.rect(INK, 30, 30, 2, 32);
    p.rect(C.sky, 27, 28, 8, 5);
    const w = walk(t, 22, 72, 300, 3600);
    figure(p, w.x, 40, cast.producer, w.moving ? w.pose : "back");
    // Duffel bag on the near hand.
    p.rect(INK, w.x + 6, 50, 5, 4);
    p.rect("#5c3f6b", w.x + 7, 51, 3, 2);
  },

  swornIn(p, { t }) {
    p.rect("#e8dcc8", 0, 0, W, H);
    p.rect("#d6c8b2", 0, 0, W, 6);
    // Flag on a pole.
    p.rect(INK, 120, 8, 1, 50);
    p.rect("#3e4f7a", 121, 9, 10, 7);
    for (let s = 0; s < 4; s++)
      p.rect(s % 2 ? C.cream : C.blood, 121, 16 + s * 2, 18, 2);
    p.rect(C.cream, 122, 10, 1, 1);
    p.rect(C.cream, 125, 12, 1, 1);
    p.rect("#b9a98f", 0, 62, W, H - 62);
    p.rect(INK, 0, 62, W, 1);
    // Podium, then the side table with the flowers and their card.
    figure(p, 75, 33, cast.brother, t > 1200 ? "raise" : "stand");
    p.rect(INK, 70, 46, 20, 17);
    p.rect("#8a6a4a", 71, 47, 18, 15);
    p.rect(lightOf("#8a6a4a"), 71, 47, 18, 1);
    p.rect(C.butter, 78, 51, 4, 4);
    p.rect(INK, 20, 50, 22, 13);
    p.rect("#8a6a4a", 21, 51, 20, 11);
    p.rect(INK, 27, 40, 8, 10);
    p.rect(C.sky, 28, 41, 6, 8);
    for (const [fx, fy, c] of [
      [26, 34, C.blush],
      [30, 32, C.butter],
      [34, 35, C.hotpink],
      [29, 37, C.peach],
    ] as const) {
      p.rect(INK, fx - 1, fy - 1, 5, 5);
      p.rect(c, fx, fy, 3, 3);
    }
    p.rect(INK, 36, 44, 6, 5);
    p.rect(C.cream, 37, 45, 4, 3);
    // Three rows of folding chairs, mostly empty.
    for (let cx = 6; cx < 160; cx += 18) {
      p.rect(INK, cx, 72, 10, 10);
      p.rect("#7a6f84", cx + 1, 73, 8, 3);
    }
  },

  devanStation(p, { t }) {
    p.rect("#3f3a4c", 0, 0, W, H);
    // Station front, awning, steps.
    p.rect(INK, 40, 10, 90, 52);
    p.rect("#6b6476", 41, 11, 88, 51);
    for (let wx = 48; wx < 126; wx += 18)
      p.rect(mix(C.sky, C.bruise, 0.5), wx, 16, 10, 12);
    p.rect(INK, 72, 34, 26, 28);
    p.rect("#2a2f45", 73, 35, 24, 27);
    p.rect(INK, 64, 30, 42, 4);
    p.rect("#3e4f7a", 65, 31, 40, 2);
    bands(p, 62, H, ["#4a4558", "#3a3548"]);
    figure(p, 100, 41, cast.ex, "stand", -1);
    rain(p, t, "#9bb4d8", 30);
  },

  newsstand(p, { t }) {
    bands(p, 0, 60, DAWN);
    p.rect("#c9b8a8", 0, 20, W, 40);
    for (let wx = 8; wx < W; wx += 22)
      p.rect(mix(C.sky, C.cream, 0.3), wx, 26, 14, 18);
    bands(p, 60, H, ["#b3a4a0", "#a3949a"]);
    p.rect(INK, 0, 60, W, 1);
    // A newspaper box, today's front page behind its window.
    p.rect(INK, 40, 36, 26, 30);
    p.rect("#3e4f7a", 41, 37, 24, 28);
    p.rect(INK, 44, 40, 18, 14);
    p.rect(C.cream, 45, 41, 16, 12);
    p.rect(INK, 46, 42, 14, 2);
    for (let ly = 46; ly < 52; ly += 2) p.rect("#8a8094", 46, ly, 14, 1);
    const w = walk(t, 150, 76, 0, 2400);
    figure(p, w.x, 39, cast.passer, w.pose, -1);
    if (!w.moving) {
      p.rect(INK, w.x + 1, 47, 3, 4);
      p.rect(C.sky, w.x + 2, 48, 1, 2);
    }
  },

  pressPodium(p, { t, steadyLights }) {
    p.rect("#d6cbe7", 0, 0, W, H);
    // A backdrop of small ghost logos.
    for (let y = 6; y < 60; y += 14)
      for (let x = 8 + ((y / 14) % 2) * 9; x < W; x += 18) {
        p.rect(mix(C.lilac, C.cream, 0.3), x, y, 6, 6);
        p.rect(mix(C.lilac, C.plum, 0.25), x + 1, y + 2, 1, 1);
        p.rect(mix(C.lilac, C.plum, 0.25), x + 4, y + 2, 1, 1);
      }
    figure(p, 75, 32, cast.spokesperson, "stand");
    p.rect(INK, 68, 44, 24, 24);
    p.rect("#5c3f6b", 69, 45, 22, 22);
    p.rect(C.cream, 77, 50, 6, 6);
    p.rect(INK, 79, 36, 1, 9);
    p.rect(INK, 78, 34, 3, 3);
    // The press row: dark heads and raised cameras.
    p.rect("#3a3046", 0, 70, W, H - 70);
    for (let x = 4; x < W; x += 16) {
      p.rect(INK, x, 64, 8, 8);
      p.rect("#4a3f58", x + 1, 65, 6, 6);
    }
    for (const [cx, at] of [
      [22, 300],
      [86, 1300],
      [134, 2500],
      [54, 3600],
    ] as const) {
      p.rect(INK, cx, 58, 7, 5);
      p.rect("#6c6474", cx + 1, 59, 5, 3);
      // A camera flash: a small, brief point; none with Reduce Flashing.
      if (!steadyLights && t >= at && t < at + 160) {
        p.rect(C.cream, cx + 2, 55, 3, 3);
        p.rect(mix(C.cream, C.lilac, 0.4), cx + 1, 56, 5, 1);
      }
    }
  },

  lawLetter(p, { t }) {
    p.rect("#6b4a3c", 0, 0, W, H);
    for (let y = 4; y < H; y += 9) p.rect("#5e4034", 0, y, W, 1);
    // The letter.
    p.rect(INK, 44, 8, 60, 76);
    p.rect("#f6efe2", 45, 9, 58, 74);
    p.rect(lightOf("#f6efe2"), 45, 9, 58, 2);
    p.rect(INK, 52, 15, 26, 2);
    for (let ly = 24; ly < 70; ly += 4)
      p.rect("#8a8094", 52, ly, ly % 8 ? 42 : 36, 1);
    // A pen, and the stamp coming down.
    p.rect(INK, 112, 50, 4, 30);
    p.rect("#3e4f7a", 113, 51, 2, 28);
    const down = t > 1500;
    const sy = down ? 58 : 40;
    p.rect(INK, 76, sy - 14, 8, 12);
    p.rect("#8a6a4a", 77, sy - 13, 6, 10);
    p.rect(INK, 72, sy - 2, 16, 4);
    if (down) {
      p.rect(C.blood, 70, 64, 20, 10);
      p.rect(mix(C.blood, "#f6efe2", 0.5), 72, 66, 16, 6);
    }
  },

  audioDisputed(p, { t }) {
    p.rect("#3a2f48", 0, 0, W, H);
    // Television on a low cabinet.
    p.rect(INK, 36, 10, 88, 56);
    p.rect("#1f2a3a", 39, 13, 82, 46);
    p.rect("#4a3f58", 40, 66, 80, 16);
    for (let i = 0; i < 26; i++) {
      const h =
        3 + ((i * 7 + Math.floor(t / 160) * (i % 3 === 0 ? 3 : 1)) % 14);
      p.rect(C.mint, 46 + i * 3, 36 - Math.floor(h / 2), 2, h);
    }
    // A big question mark tag over the audio.
    p.rect(INK, 104, 16, 13, 17);
    p.rect(C.butter, 105, 17, 11, 15);
    p.rect(INK, 108, 19, 5, 1);
    p.rect(INK, 112, 20, 1, 4);
    p.rect(INK, 110, 24, 2, 3);
    p.rect(INK, 110, 28, 2, 2);
    p.rect(C.cream, 44, 52, 40, 3);
  },

  officeSign(p, { t }) {
    p.rect(C.sky, 0, 0, W, 30);
    p.rect("#d8d3dc", 0, 14, W, 60);
    for (let wx = 6; wx < W; wx += 20)
      p.rect(mix(C.sky, C.plum, 0.25), wx, 20, 12, 14);
    // Door and its name plate.
    p.rect(INK, 64, 40, 30, 34);
    p.rect("#5c3f6b", 65, 41, 28, 33);
    const swapped = t > 3000;
    p.rect(INK, 62, 30, 34, 8);
    p.rect(swapped ? C.mint : C.lilac, 63, 31, 32, 6);
    p.rect(INK, 67, 33, swapped ? 20 : 24, 2);
    bands(p, 74, H, ["#b3a4a0", "#a3949a"]);
    // Ladder and the worker holding the old plate.
    p.rect(INK, 102, 30, 1, 44);
    p.rect(INK, 110, 30, 1, 44);
    for (let ry = 34; ry < 74; ry += 6) p.rect(INK, 102, ry, 9, 1);
    figure(p, 103, 26, cast.worker, swapped ? "carry" : "raise", -1);
  },

  emptyDesk(p) {
    p.rect("#d6cbe7", 0, 0, W, H);
    p.rect(mix(C.lilac, C.plum, 0.15), 0, 0, W, 8);
    desk(p, 58, "#b9a98f");
    // Monitor with a chat window and a grey status dot.
    p.rect(INK, 50, 18, 50, 34);
    p.rect(C.cream, 52, 20, 46, 28);
    p.rect(C.lilac, 52, 20, 46, 5);
    p.rect("#8a8094", 92, 21, 3, 3);
    for (let ly = 29; ly < 46; ly += 5) p.rect("#b9b3bf", 56, ly, 30, 2);
    p.rect(INK, 72, 52, 6, 6);
    // Empty chair pushed in; an empty box on the desk.
    p.rect(INK, 64, 62, 22, 20);
    p.rect("#4a3f58", 65, 63, 20, 18);
    p.rect(INK, 112, 42, 26, 17);
    p.rect("#c9a477", 113, 43, 24, 15);
    p.rect(lightOf("#c9a477"), 113, 43, 24, 2);
  },

  hiddenWindow(p, { t }) {
    p.rect("#3a2f48", 0, 0, W, H);
    windowFrame(p, 40, 10, 80, 50, NIGHT);
    rain(p, t, mix(C.sky, C.bruise, 0.3), 18, 10, 60);
    p.rect(INK, 40, 60, 80, 3);
    p.rect("#5a4a52", 41, 60, 78, 2);
    // A small lamp to the side.
    p.rect(INK, 132, 40, 12, 9);
    p.rect(C.butter, 133, 41, 10, 7);
    p.rect(INK, 137, 49, 2, 14);
    p.rect("#2a2236", 0, 70, W, H - 70);
    // Her back and shoulders at the sill, the bob hair against the glass.
    const hair = cast.producer.hair;
    p.rect(INK, 62, 66, 36, 24);
    p.rect(cast.producer.top, 63, 67, 34, 23);
    p.rect(inkShade(cast.producer.top), 89, 68, 7, 22);
    p.rect(lightOf(cast.producer.top), 64, 68, 3, 20);
    p.rect(INK, 69, 40, 22, 28);
    p.rect(INK, 67, 44, 26, 20);
    p.rect(hair, 70, 41, 20, 26);
    p.rect(hair, 68, 45, 24, 18);
    p.rect(lightOf(hair), 72, 43, 6, 2);
    p.rect(mix(hair, INK, 0.45), 86, 46, 4, 18);
  },

  owenEmail(p, { t, eyesClosed }) {
    p.rect("#2a2236", 0, 0, W, H);
    // A bulletin board behind him, in the laptop's cool light.
    p.rect(INK, 6, 6, 40, 30);
    p.rect("#6b5a50", 7, 7, 38, 28);
    for (const [nx, ny] of [
      [10, 10],
      [24, 12],
      [14, 22],
      [32, 20],
    ] as const)
      p.rect(C.cream, nx, ny, 8, 7);
    face(p, closeUps.brother, 44, 26, "rest", eyesClosed);
    desk(p, 72, "#5a4a52");
    laptop(p, 104, 50, "#dce8f4");
    // The screen: a sealed envelope, then the opened message and its player.
    if (t < 1500) {
      p.rect(INK, 112, 56, 14, 9);
      p.rect(C.cream, 113, 57, 12, 7);
      p.rect(C.hotpink, 118, 60, 2, 2);
    } else {
      p.rect(C.cream, 107, 53, 24, 13);
      p.rect("#8a8094", 109, 55, 14, 1);
      p.rect(C.plum, 109, 59, 4, 4);
      for (let i = 0; i < 6; i++) {
        const h = 1 + ((i * 3 + Math.floor((t - 1500) / 200)) % 4);
        p.rect(C.mint, 115 + i * 2, 61 - h, 1, h);
      }
    }
    // Cool screen light on his near shoulder.
    p.rect(mix("#b59c72", "#dce8f4", 0.35), 76, 66, 6, 6);
  },

  wharf(p, { t }) {
    bands(p, 0, 40, DAWN);
    // The headland tower on the left, as on the coast wallpaper.
    p.rect(C.plum, 0, 34, 30, 6);
    p.rect(INK, 10, 26, 3, 8);
    p.rect(C.butter, 10, 26, 3, 2);
    bands(p, 40, H, [
      mix(C.sky, C.plum, 0.2),
      mix(C.sky, C.plum, 0.35),
      mix(C.sky, C.plum, 0.5),
    ]);
    // The pier and its posts.
    p.rect(INK, 70, 36, 90, 5);
    p.rect("#8a6a4a", 70, 37, 90, 2);
    for (let x = 74; x < W; x += 14) {
      p.rect(INK, x, 41, 3, 30);
      p.rect(mix(INK, C.sky, 0.3), x, 72, 3, 6);
    }
    // Yellow tape along the rail.
    for (let x = 70; x < W; x += 6)
      p.rect(x % 12 ? C.butter : INK, x, 33, 6, 1);
    // A boat holding off the pier, bobbing a pixel; a diver's bubbles.
    const bob = Math.floor(t / 500) % 2;
    p.rect(INK, 28, 54 + bob, 30, 6);
    p.rect(C.cream, 29, 55 + bob, 28, 3);
    p.rect("#3e4f7a", 29, 58 + bob, 28, 1);
    p.rect(INK, 40, 48 + bob, 10, 6);
    p.rect(C.cream, 41, 49 + bob, 8, 4);
    for (let i = 0; i < 3; i++) {
      const y = 70 - ((Math.floor(t / 120) + i * 5) % 14);
      p.rect(C.cream, 98 + i * 2, y, 1, 1);
    }
  },

  records(p, { t }) {
    p.rect("#3a2f48", 0, 0, W, H);
    // Lamp pool on a table.
    desk(p, 40, "#7a6a5a");
    p.rect(mix("#7a6a5a", C.butter, 0.25), 30, 42, 100, 40);
    p.rect(INK, 120, 6, 2, 34);
    p.rect(INK, 112, 4, 18, 6);
    p.rect(C.butter, 114, 9, 14, 1);
    // An archive box, lid off.
    p.rect(INK, 14, 46, 36, 28);
    p.rect("#c9a477", 15, 47, 34, 26);
    p.rect(lightOf("#c9a477"), 15, 47, 34, 2);
    p.rect(INK, 26, 56, 12, 4);
    // The log page: its black bars lift away one by one.
    p.rect(INK, 62, 44, 50, 40);
    p.rect("#f6efe2", 63, 45, 48, 38);
    p.rect(INK, 66, 48, 20, 2);
    for (let i = 0; i < 6; i++) {
      const ly = 54 + i * 4;
      p.rect("#8a8094", 66, ly, 42, 1);
      const lifted = t > 900 + i * 400;
      if (!lifted) p.rect(INK, 74 + (i % 2) * 8, ly - 1, 22, 3);
    }
  },

  airport(p, { t }) {
    p.rect("#d8d3dc", 0, 0, W, H);
    windowFrame(p, 8, 6, 144, 36, [C.sky, mix(C.sky, C.cream, 0.4)]);
    // A plane at the gate.
    p.rect(C.cream, 30, 26, 70, 8);
    p.rect(INK, 30, 34, 70, 1);
    p.rect(C.cream, 92, 18, 6, 8);
    p.rect(C.mint, 40, 29, 50, 1);
    p.rect("#b3a4a0", 0, 62, W, H - 62);
    p.rect(INK, 0, 62, W, 1);
    // Gate sign.
    p.rect(INK, 12, 46, 18, 8);
    p.rect("#2f3b5c", 13, 47, 16, 6);
    p.rect(C.butter, 15, 49, 5, 2);
    // He stands with a carry-on; two officers come from the right.
    const done = t > 3200;
    figure(p, 56, 41, cast.supervisor, done ? "cuffed" : "stand");
    p.rect(INK, 48, 54, 6, 9);
    p.rect("#5c3f6b", 49, 55, 4, 7);
    const a = walk(t, 160, 70, 0, 3000);
    const b = walk(t, 176, 84, 0, 3200);
    figure(p, a.x, 41, cast.officer, a.pose, -1);
    figure(p, b.x, 41, cast.officer2, b.pose, -1);
  },

  afterwordRaid(p, { t, steadyLights }) {
    bands(p, 0, 62, [mix(C.sky, C.cream, 0.3), C.sky]);
    p.rect(INK, 20, 6, 120, 56);
    p.rect("#e2dcea", 21, 7, 118, 55);
    for (let wx = 26; wx < 136; wx += 16)
      p.rect(mix(C.sky, C.plum, 0.25), wx, 12, 10, 10);
    // The company sign: the little ghost and its bar.
    p.rect(INK, 58, 26, 44, 10);
    p.rect(C.cream, 59, 27, 42, 8);
    p.rect(C.lilac, 61, 28, 6, 6);
    p.rect(INK, 63, 30, 1, 1);
    p.rect(INK, 65, 30, 1, 1);
    p.rect(INK, 70, 30, 28, 2);
    p.rect(INK, 70, 40, 20, 22);
    p.rect("#3a2f48", 71, 41, 18, 21);
    bands(p, 62, H, ["#b3a4a0", "#a3949a"]);
    van(p, 112, 44);
    policeCar(p, 6, 52, t, steadyLights);
    const a = walk(t, 74, 106, 200, 3400);
    figure(p, a.x, 41, cast.officer, "carry");
    const b = walk(t, 62, 96, 800, 3900);
    figure(p, b.x, 43, cast.officer2, "carry");
  },

  devanKitchen(p, { t, eyesClosed }) {
    p.rect("#2f2a38", 0, 0, W, H);
    // Steel wall, hanging pans, one pendant lamp on.
    p.rect("#4a4558", 0, 0, W, 50);
    for (let x = 0; x < W; x += 20) p.rect("#423d50", x, 0, 1, 50);
    for (const px of [12, 26, 128, 142]) {
      p.rect(INK, px + 3, 4, 1, 8);
      p.rect(INK, px, 12, 8, 8);
      p.rect("#8a8094", px + 1, 13, 6, 6);
      p.rect(lightOf("#8a8094"), px + 1, 13, 2, 1);
    }
    p.rect(INK, 79, 0, 1, 8);
    p.rect(INK, 74, 8, 11, 4);
    p.rect(C.butter, 75, 12, 9, 1);
    p.rect(mix("#4a4558", C.butter, 0.1), 50, 13, 60, 37);
    p.rect(mix("#4a4558", C.butter, 0.18), 58, 13, 44, 37);
    face(p, closeUps.ex, 60, 22, "rest", eyesClosed);
    // The pass counter in front, a phone face down, a towel.
    p.rect(INK, 0, 68, W, 2);
    p.rect("#9a95a4", 0, 70, W, H - 70);
    p.rect(lightOf("#9a95a4"), 0, 70, W, 1);
    p.rect(INK, 104, 66, 10, 3);
    p.rect("#3e4f7a", 105, 67, 8, 1);
    p.rect(C.cream, 30, 66, 16, 4);
    p.rect(C.blush, 30, 68, 16, 1);
    // The stock pot left on low: a little steam, rising a pixel at a time.
    p.rect(INK, 126, 58, 18, 11);
    p.rect("#8a8094", 127, 59, 16, 9);
    p.rect(lightOf("#8a8094"), 127, 59, 16, 1);
    p.rect(INK, 124, 60, 2, 2);
    p.rect(INK, 144, 60, 2, 2);
    for (let i = 0; i < 4; i++) {
      const rise = (Math.floor(t / 160) + i * 5) % 18;
      p.rect(
        mix(C.cream, "#4a4558", 0.45 + rise / 40),
        130 + ((i * 3 + Math.floor(rise / 6)) % 10),
        56 - rise,
        1,
        2,
      );
    }
  },

  walkIn(p, { t }) {
    bands(p, 0, 40, DAWN);
    bands(p, 40, 64, [mix(C.mint, C.plum, 0.15), mix(C.mint, C.plum, 0.3)]);
    for (let x = 2; x < 50; x += 12) {
      p.rect(INK, x, 30, 10, 12);
      p.rect(mix(C.mint, C.plum, 0.35), x + 1, 31, 8, 10);
      p.rect(mix(C.mint, C.cream, 0.2), x + 2, 32, 3, 2);
      p.rect(INK, x + 4, 42, 2, 8);
    }
    for (let x = 0; x < 50; x += 4) p.rect(C.cream, x, 54, 1, 10);
    p.rect(C.cream, 0, 56, 50, 1);
    // The sheriff's office: a star over the door.
    p.rect(INK, 50, 8, 106, 56);
    p.rect("#e8dcc8", 51, 9, 104, 55);
    for (let wx = 56; wx < 150; wx += 22)
      if (wx < 90 || wx > 120) p.rect(mix(C.sky, C.cream, 0.3), wx, 16, 12, 12);
    p.rect(C.butter, 102, 12, 5, 5);
    p.rect(INK, 104, 11, 1, 1);
    p.rect(INK, 101, 14, 1, 1);
    p.rect(INK, 107, 14, 1, 1);
    const doorOpen = t > 3400;
    p.rect(INK, 94, 34, 22, 30);
    p.rect(doorOpen ? mix(C.butter, C.cream, 0.4) : "#8a6a4a", 95, 35, 20, 29);
    if (doorOpen) {
      p.rect(INK, 115, 35, 4, 29);
      p.rect("#8a6a4a", 115, 36, 3, 27);
    }
    bands(p, 64, H, ["#b3a4a0", "#a3949a"]);
    p.rect(INK, 0, 64, W, 1);
    // The two of them walk up together; he steps ahead to hold the door.
    const her = walk(t, 4, 92, 300, 6000);
    const him = walk(t, 18, 112, 300, 3400);
    figure(
      p,
      him.x,
      43,
      cast.brother,
      him.moving ? him.pose : "stand",
      him.moving ? 1 : -1,
    );
    figure(p, her.x, 43, cast.speaker, her.pose);
  },

  micRoom(p, { t, mouth, eyesClosed, steadyLights }) {
    // A dim booth: foam panels, the ON AIR sign lit and steady.
    p.rect("#30263e", 0, 0, W, H);
    for (let x = 4; x < W; x += 12)
      for (let y = 4; y < 60; y += 12) {
        p.rect("#3a2f4a", x, y, 10, 10);
        p.rect("#463a58", x, y, 10, 1);
        p.rect("#2a2136", x + 9, y + 1, 1, 9);
      }
    p.rect(INK, 8, 6, 30, 9);
    p.rect(C.blood, 9, 7, 28, 7);
    p.rect(mix(C.blood, C.cream, 0.6), 11, 9, 24, 3);
    // The chair back behind her shoulders.
    p.rect(INK, 50, 40, 60, 30);
    p.rect("#4a3f58", 51, 41, 58, 29);
    p.rect("#56496a", 51, 41, 58, 2);
    const at = { x: 60, y: 20 };
    face(p, closeUps.speaker, at.x, at.y, mouth, eyesClosed);
    // Headphones: a band over the crown and two cups over the ears.
    const hp = p.at(at.x, at.y);
    hp.rect(INK, 11, 3, 18, 2);
    hp.rect("#6c6474", 12, 3, 16, 1);
    hp.rect(INK, 8, 5, 3, 2);
    hp.rect(INK, 29, 5, 3, 2);
    hp.rect(INK, 7, 7, 2, 11);
    hp.rect(INK, 31, 7, 2, 11);
    for (const cx of [5, 30]) {
      hp.rect(INK, cx, 17, 5, 10);
      hp.rect(C.lilac, cx + 1, 18, 3, 8);
      hp.rect(lightOf(C.lilac), cx + 1, 18, 1, 3);
      hp.rect(shadeOf(C.lilac), cx + 3, 20, 1, 6);
    }
    // The boom arm and mic at her right, clear of her mouth.
    p.rect(INK, 140, 0, 2, 22);
    p.rect(INK, 106, 21, 36, 2);
    p.rect(INK, 105, 22, 2, 18);
    p.rect(INK, 100, 38, 9, 16);
    p.rect("#8a8094", 101, 39, 7, 14);
    for (let gy = 40; gy < 52; gy += 2) p.rect("#6c6474", 101, gy, 7, 1);
    p.rect(lightOf("#8a8094"), 101, 39, 2, 1);
    // The desk, her hands holding the script, the lantern.
    desk(p, 66, "#6b5a50");
    p.rect(INK, 70, 64, 24, 16);
    p.rect("#f6efe2", 71, 65, 22, 14);
    for (let ly = 68; ly < 78; ly += 2)
      p.rect("#8a8094", 73, ly, ly === 72 ? 12 : 18, 1);
    p.rect(INK, 66, 66, 6, 5);
    p.rect(closeUps.speaker.skin, 67, 67, 4, 3);
    p.rect(INK, 92, 66, 6, 5);
    p.rect(closeUps.speaker.skin, 93, 67, 4, 3);
    const glow =
      !steadyLights && Math.floor(t / 180) % 2
        ? mix(C.butter, C.peach, 0.3)
        : C.butter;
    p.rect(mix("#6b5a50", C.butter, 0.3), 116, 67, 28, 2);
    lantern(p, 124, 50, glow);
  },

  // The episode playback vignettes in Waveline share the same canvas.
  ...vignettePainters,
};

export const sceneIds = Object.keys(painters);

/**
 * Where each lit scene's alternating lights sit (x, y, w, h): the police
 * light bars and the press cameras' flash points. Nothing else is drawn
 * over them, so a test can hold them to Reduce Flashing exactly.
 */
export const LIGHT_SPOTS: Record<string, [number, number, number, number][]> = {
  e0Arrest: [[122, 51, 14, 4]],
  afterwordRaid: [[16, 49, 14, 4]],
  pressPodium: [22, 86, 134, 54].map((cx) => [cx + 1, 55, 5, 3]),
};

/** Draw one frame of a scene onto any fillRect surface. */
export function paintCutscene(
  target: PixelTarget,
  scene: string,
  frame: SceneFrame,
) {
  const paint = painters[scene];
  if (!paint) throw new Error(`No painter for scene ${scene}`);
  paint(new Pen(target), frame);
}
