import { Rect } from "../os/windowGeometry";
import { ICON_CELL, ICON_ORIGIN, ICON_ROWS } from "../os/iconGrid";

/**
 * When and how the horror effects happen (BUILD_SPEC section 5, "Horror
 * VFX"). Pure functions of a random source so they can be tested.
 */
type Rand = () => number;
const between = (rand: Rand, lo: number, hi: number) => lo + rand() * (hi - lo);

/** Milliseconds until the next random glitch burst, or null for none. */
export function nextGlitchDelay(
  level: number,
  wiping: boolean,
  rand: Rand = Math.random,
): number | null {
  // During the wipe countdown: every 20–30 s. At level 5: every 60–120 s.
  if (wiping) return between(rand, 20000, 30000);
  if (level >= 5) return between(rand, 60000, 120000);
  return null;
}

/** Milliseconds until the next wallpaper flicker (level 1+, rare). */
export function nextFlickerDelay(level: number, rand: Rand = Math.random) {
  return level >= 1 ? between(rand, 90000, 180000) : null;
}

export type GlitchStrip = { y: number; h: number; dx: number };
export type GlitchShape = { strips: GlitchStrip[]; ms: number; split: number };

/**
 * One burst: the 720 px stage cut into 6–10 horizontal strips, each offset
 * by ±8–30 px, lasting 120–300 ms, with an RGB split.
 */
export function glitchShape(rand: Rand = Math.random, height = 720): GlitchShape {
  const count = 6 + Math.floor(rand() * 5);
  // Uneven strip heights that still cover the whole stage.
  const weights = Array.from({ length: count }, () => 0.4 + rand());
  const total = weights.reduce((a, b) => a + b, 0);
  let y = 0;
  const strips = weights.map((w, i) => {
    const h =
      i === count - 1 ? height - y : Math.max(8, Math.round((w / total) * height));
    const strip = {
      y,
      h,
      dx: Math.round(between(rand, 8, 30)) * (rand() < 0.5 ? -1 : 1),
    };
    y += h;
    return strip;
  });
  return {
    strips,
    ms: Math.round(between(rand, 120, 300)),
    split: 2 + Math.round(rand() * 2),
  };
}

/** At most one icon drift every ten minutes. */
export const ICON_DRIFT_COOLDOWN_MS = 10 * 60 * 1000;
/** How far from the pointer an icon must be to drift unseen. */
export const DRIFT_UNSEEN_PX = 260;

/**
 * Pick an icon to drift one grid cell, away from where the player is
 * looking (the pointer), into an empty neighbouring cell. Null when none fits.
 */
export function pickDrift(
  icons: { name: string; cell: Rect }[],
  pointer: { x: number; y: number } | null,
  rand: Rand = Math.random,
  columns = 2,
): { name: string; to: Rect } | null {
  const key = (r: Rect) => `${r.x},${r.y}`;
  const taken = new Set(icons.map((i) => key(i.cell)));
  const unseen = icons.filter((i) => {
    if (!pointer) return true;
    const cx = i.cell.x + i.cell.w / 2,
      cy = i.cell.y + i.cell.h / 2;
    return Math.hypot(cx - pointer.x, cy - pointer.y) > DRIFT_UNSEEN_PX;
  });
  const maxX = ICON_ORIGIN.x + (columns - 1) * ICON_CELL.w,
    maxY = ICON_ORIGIN.y + (ICON_ROWS - 1) * ICON_CELL.h;
  const options = unseen.flatMap((i) =>
    [
      [ICON_CELL.w, 0],
      [-ICON_CELL.w, 0],
      [0, ICON_CELL.h],
      [0, -ICON_CELL.h],
    ]
      .map(([dx, dy]) => ({ ...i.cell, x: i.cell.x + dx, y: i.cell.y + dy }))
      .filter(
        (to) =>
          to.x >= ICON_ORIGIN.x &&
          to.x <= maxX &&
          to.y >= ICON_ORIGIN.y &&
          to.y <= maxY &&
          !taken.has(key(to)),
      )
      .map((to) => ({ name: i.name, to })),
  );
  if (!options.length) return null;
  return options[Math.floor(rand() * options.length)];
}
