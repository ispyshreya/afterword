import { Rect, STAGE_H, TASKBAR_H } from "./windowGeometry";

/**
 * Desktop icon grid allocator. Icons fill a fixed grid on the left,
 * top-to-bottom then left-to-right (spec: 12 rows). Every icon gets its own
 * cell, so icons that appear late in the game never land on another one, and
 * icons that vanish leave their neighbours where they were.
 */
export const ICON_ROWS = 12;
export const ICON_CELL = { w: 84, h: 54 };
export const ICON_ORIGIN = { x: 12, y: 10 };

export function iconCell(index: number): Rect {
  const col = Math.floor(index / ICON_ROWS),
    row = index % ICON_ROWS;
  return {
    x: ICON_ORIGIN.x + col * ICON_CELL.w,
    y: ICON_ORIGIN.y + row * ICON_CELL.h,
    w: ICON_CELL.w,
    h: ICON_CELL.h,
  };
}

/** One cell per name, in order. Names keep their cell however many are shown. */
export function allocateIcons(names: readonly string[]): Record<string, Rect> {
  const out: Record<string, Rect> = {};
  names.forEach((name, i) => {
    out[name] = iconCell(i);
  });
  return out;
}

/** Right edge of the occupied icon columns (windows open to the right of it). */
export function iconColumnsRight(count: number) {
  const cols = Math.max(1, Math.ceil(count / ICON_ROWS));
  return ICON_ORIGIN.x + cols * ICON_CELL.w;
}

/** The grid always fits above the taskbar. */
export const ICON_GRID_BOTTOM = ICON_ORIGIN.y + ICON_ROWS * ICON_CELL.h;
if (ICON_GRID_BOTTOM > STAGE_H - TASKBAR_H)
  throw new Error("Desktop icon grid does not fit above the taskbar");
