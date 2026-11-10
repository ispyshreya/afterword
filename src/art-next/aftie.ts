import { PixelGrid, TOKENS as C, mix, type Sprite } from './core';
export type AftiePose = 'idle0' | 'idle1' | 'blink' | 'wave0' | 'wave1' | 'wave2' | 'worried' | 'look';
export type AftieCorruption = 'clean' | 'hollow' | 'red';
/** Native 24 and64 masters: geometry is re-rasterized, never filtered/resized. */
function draw(size: 24 | 64, pose: AftiePose, corruption: AftieCorruption): Sprite {
  const p = new PixelGrid(size, size), s = size / 24;
  const rect = (x: number, y: number, w: number, h: number, c: string) => p.rect(Math.round(x*s), Math.round(y*s), Math.max(1,Math.round(w*s)), Math.max(1,Math.round(h*s)), c);
  const poly = (points: [number,number][], c: string) => p.polygon(points.map(([x,y]) => [Math.round(x*s),Math.round(y*s)] as const),c);
  const ink = C.ink, shade = mix(C.lilac,C.cream,.54), light = '#fffdf8';
  const body: [number,number][] = [[3,17],[3,9],[4,6],[6,3],[9,2],[12,2],[15,3],[17,6],[18,10],[18,20],[16,22],[14,20],[12,22],[10,20],[8,22],[6,20],[4,21],[3,19]];
  poly(body, ink);
  poly([[4,18],[4,9],[5,6],[7,4],[10,3],[12,3],[15,5],[16,7],[17,11],[17,19],[16,20],[14,18],[12,20],[10,18],[8,20],[6,18],[4,19]], C.cream);
  poly([[13,4],[15,6],[16,9],[16,17],[15,18],[14,17],[13,19],[12,18],[11,19],[10,18],[8,19],[7,18],[5,19],[5,17],[12,17],[14,15],[15,9]],shade);
  poly([[5,8],[6,6],[8,4],[11,4],[11,5],[8,5],[7,7],[6,11],[5,11]], light);
  if (size === 64) { rect(5,12,.45,3,light); rect(14.5,8,.5,5,mix(shade,C.lilac,.25)); }
  // A detached left hand reads clearly through all three wave poses.
  if (pose.startsWith('wave')) {
    const h = pose === 'wave1' ? 7 : pose === 'wave2' ? 9 : 11;
    poly([[3,14],[1,h+2],[0,h],[1,h-1],[3,h],[5,12]],ink);
    poly([[3,13],[2,h+1],[1,h],[2,h],[4,12]],light);
  } else { poly([[3,12],[1,14],[1,16],[3,17],[5,15]],ink); rect(2,14,2,2,C.cream); }
  // Lantern hand and handle stay anchored while the flame changes.
  rect(17,14,2,2,ink); rect(17,14,1,1,light);
  const flame = corruption === 'red' ? C.blood : C.butter;
  rect(20,13,2,1,ink); rect(19,14,1,2,ink); rect(22,14,1,2,ink);
  rect(19,16,4,1,ink); rect(19,17,1,4,ink); rect(22,17,1,4,ink); rect(19,21,4,1,ink);
  rect(20,17,2,4,mix(flame,C.peach,.25)); rect(20,17,1,2,mix(flame,light,.6));
  rect(pose === 'idle1' ? 21 : 20,18,1,2,flame); rect(20,20,2,1,mix(flame,C.plum,.3));
  // Eyes have a single small highlight until the hollow variants.
  const look = pose === 'look' ? -1 : 0;
  if (pose === 'blink') { rect(7+look,10,2,1,ink); rect(13+look,10,2,1,ink); }
  else if (corruption !== 'clean') {
    rect(6+look,8.5,3,4,ink); rect(12+look,8.5,3,4,ink);
    rect(7+look,10,1,1,light); rect(13+look,10,1,1,light);
  } else {
    rect(7+look,9,2,3,ink); rect(13+look,9,2,3,ink);
    if (size === 64) { rect(7+look,9,.6,.6,light); rect(13+look,9,.6,.6,light); }
  }
  rect(5,12,3,1,C.blush); rect(13,12,3,1,C.blush);
  if (corruption !== 'clean') { rect(8,14,7,1,ink); rect(8,13,1,1,ink); rect(14,13,1,1,ink); }
  else if (pose === 'worried') { rect(10,14,2,1,ink); rect(9,15,1,1,ink); rect(12,15,1,1,ink); rect(6,8,2,1,ink); rect(14,8,2,1,ink); }
  else { rect(10,14,2,1,ink); rect(9,13,1,1,ink); rect(12,13,1,1,ink); }
  return p.sprite();
}
export const AFTIE_POSES: AftiePose[] = ['idle0','idle1','blink','wave0','wave1','wave2','worried','look'];
export const AFTIE_FRAMES_24 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(24,pose,'clean')])) as Record<AftiePose,Sprite>;
export const AFTIE_FRAMES_64 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(64,pose,'clean')])) as Record<AftiePose,Sprite>;
export const AFTIE_HOLLOW_24 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(24,pose,'hollow')])) as Record<AftiePose,Sprite>;
export const AFTIE_HOLLOW_64 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(64,pose,'hollow')])) as Record<AftiePose,Sprite>;
export const AFTIE_CORRUPTED_24 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(24,pose,'red')])) as Record<AftiePose,Sprite>;
export const AFTIE_CORRUPTED_64 = Object.fromEntries(AFTIE_POSES.map(pose => [pose,draw(64,pose,'red')])) as Record<AftiePose,Sprite>;
export const AFTIE_24 = AFTIE_FRAMES_24.idle0;
export const AFTIE_64 = AFTIE_FRAMES_64.idle0;
export const AFTIE = AFTIE_24;
export const AFTIE_LOOK = AFTIE_FRAMES_24.look;
export const AFTIE_TIMING = {
  idle: { frames: ['idle0','idle1'], frameMs: 180, bobPeriodMs: 2400, bobPixels: 2 },
  blink: { frames: ['blink'], holdMs: 100, intervalMs: [3000,6000] },
  wave: { frames: ['wave0','wave1','wave2','wave1','wave0'], frameMs: 110 },
  reducedMotion: { frame: 'idle0', bobPixels: 0, transitionMs: 0 },
} as const;
