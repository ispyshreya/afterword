import { PixelGrid, TOKENS as C, ramp, spriteSvg, type Sprite } from './core';
export type CursorAsset = { sprite: Sprite; hotspot: readonly [number,number]; fallback: string; frameMs?: number };
function arrow(frame = -1): Sprite {
  const p = new PixelGrid(32,32), [shade,base,light] = ramp(C.cream);
  p.polygon([[4,3],[4,26],[10,21],[15,30],[20,27],[15,19],[26,19]],C.plum);
  p.polygon([[3,2],[3,25],[9,20],[14,29],[19,26],[14,18],[25,18]],C.ink);
  p.polygon([[4,5],[4,22],[9,18],[15,27],[17,26],[12,17],[22,17]],base);
  p.line(4,6,4,20,light).line(15,25,16,25,shade).line(13,18,17,26,shade);
  p.polygon([[5,6],[5,12],[10,11]],C.hotpink);
  if (frame >= 0) {
    p.pixel(3,25,C.blood);
    if (frame < 3) p.pixel(3,26+frame*2,C.blood);
  }
  return p.sprite();
}
function hand(closed = false): Sprite {
  const p = new PixelGrid(32,32), [shade,base,light] = ramp(C.cream);
  const outline: [number,number][] = closed
    ? [[8,15],[8,12],[11,11],[12,9],[15,9],[16,8],[19,8],[20,9],[23,9],[24,12],[26,13],[26,22],[23,28],[12,28],[8,22]]
    : [[12,17],[12,5],[13,3],[15,3],[17,5],[17,12],[19,11],[21,12],[23,12],[24,15],[26,16],[26,22],[23,28],[12,28],[9,23],[6,19],[6,16],[8,15],[10,16]];
  p.polygon(outline,C.ink);
  if (closed) {
    p.polygon([[9,15],[9,13],[12,12],[13,10],[15,10],[16,9],[18,9],[20,10],[22,10],[23,13],[25,14],[25,21],[22,27],[13,27],[10,22]],base);
    p.line(12,13,12,17,C.plum).line(16,11,16,16,C.plum).line(20,11,20,16,C.plum);
  } else {
    p.polygon([[13,18],[13,5],[14,4],[15,5],[16,6],[16,15],[18,13],[20,13],[21,14],[23,14],[23,17],[25,18],[25,22],[22,27],[13,27],[10,22],[7,18],[7,17],[8,16],[10,18]],base);
    p.line(17,15,17,19,C.plum).line(21,15,21,19,C.plum).line(14,6,14,13,light);
  }
  p.rect(13,25,9,2,shade).line(10,20,13,23,light).rect(16,23,4,1,C.blush);
  return p.sprite();
}
function beam(): Sprite {
  const p = new PixelGrid(32,32);
  p.rect(9,3,10,3,C.ink).rect(12,5,4,22,C.ink).rect(9,26,10,3,C.ink);
  p.line(10,4,17,4,C.cream).line(14,5,14,26,C.cream).line(10,27,17,27,C.cream);
  p.rect(13,14,2,3,C.hotpink);
  return p.sprite();
}
function shell(frame: number): Sprite {
  const p = new PixelGrid(32,32), [shade,base,light] = ramp(C.peach);
  p.polygon([[15,5],[11,5],[7,8],[5,13],[6,18],[12,24],[13,27],[19,27],[20,24],[26,18],[27,13],[25,8],[21,5],[17,6]],C.ink);
  p.polygon([[15,7],[11,7],[8,9],[7,13],[8,17],[14,23],[14,25],[18,25],[18,23],[24,17],[25,13],[23,9],[20,7],[17,8]],base);
  p.line(10,9,14,22,shade).line(16,8,16,23,shade).line(22,10,18,22,shade);
  p.line(9,9,11,9,light).line(8,11,8,14,light).line(13,7,14,7,light).line(20,9,23,12,light);
  p.rect(14,24,5,2,C.blush).pixel(15,24,C.cream);
  const q = new PixelGrid(32,32);
  p.pixels.forEach((row,y) => row.forEach((c,x) => {
    if (!c) return;
    if (frame === 0) q.pixel(x,y,c);
    if (frame === 1) q.pixel(31-y,x,c);
    if (frame === 2) q.pixel(31-x,31-y,c);
    if (frame === 3) q.pixel(y,31-x,c);
  }));
  return q.sprite();
}
const entry = (sprite: Sprite, hotspot: readonly [number,number], fallback: string, frameMs?: number): CursorAsset => ({ sprite, hotspot, fallback, ...(frameMs ? {frameMs} : {}) });
export const CURSORS = {
  arrow: entry(arrow(),[3,2],'auto'),
  hand: entry(hand(),[14,3],'pointer'),
  'i-beam': entry(beam(),[14,16],'text'),
  busy: entry(shell(0),[16,16],'progress',110),
  drag: entry(hand(true),[16,16],'grabbing'),
  drip: entry(arrow(0),[3,2],'auto',260),
};
export const BUSY_FRAMES = [0,1,2,3].map(n => entry(shell(n),[16,16],'progress',110));
export const DRIP_FRAMES = [0,1,2,3].map(n => entry(arrow(n),[3,2],'auto',260));
export function cursorValue(asset: CursorAsset): string {
  return `url("data:image/svg+xml,${encodeURIComponent(spriteSvg(asset.sprite))}") ${asset.hotspot[0]} ${asset.hotspot[1]}, ${asset.fallback}`;
}
/** Explicit opt-in stylesheet text; importing this module never touches the DOM. */
export function cursorCss(): string {
  return [
    `.stage{cursor:${cursorValue(CURSORS.arrow)}}`,
    `.stage :is(button,a,select,[role="button"],[role="tab"],[role="menuitem"],input[type="checkbox"],input[type="radio"],input[type="range"],input[type="button"],input[type="submit"]){cursor:${cursorValue(CURSORS.hand)}}`,
    `.stage :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable="true"]){cursor:${cursorValue(CURSORS['i-beam'])}}`,
    ...DRIP_FRAMES.map((f,i) => `.stage:is([data-corruption="4"],[data-corruption="5"]) [data-drip="${i}"]{cursor:${cursorValue(f)}}`),
    ...BUSY_FRAMES.map((f,i) => `.stage[data-busy="${i}"]{cursor:${cursorValue(f)}!important}`),
    `.stage[data-dragging="true"],.stage[data-dragging="true"] .drag-shield{cursor:${cursorValue(CURSORS.drag)}!important}`,
    `.stage[data-reduce-motion="true"][data-busy]{cursor:${cursorValue(BUSY_FRAMES[0])}!important}`,
    `.stage[data-reduce-motion="true"] [data-drip]{cursor:${cursorValue(CURSORS.arrow)}!important}`,
  ].join('\n');
}
