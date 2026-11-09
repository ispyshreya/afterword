import { PixelGrid, TOKENS as C, ramp } from './core';
/** Artwork only: no toast layout, text, unread state or animation behavior. */
function avatarFrame() {
  const p = new PixelGrid(40,40), [shade,base,light] = ramp(C.mint);
  p.rect(5,1,30,38,C.ink).rect(1,5,38,30,C.ink).rect(3,3,34,34,C.ink);
  p.rect(5,2,30,36,base).rect(2,5,36,30,base).rect(4,4,32,32,base);
  p.line(6,3,33,3,light).line(3,6,3,32,light).line(6,36,33,36,shade).line(36,6,36,33,shade);
  // Transparent 30x30 aperture, with a crisp inset shadow on its lower edge.
  p.rect(5,5,30,30,C.ink).rect(6,6,28,28,null);
  p.pixel(4,4,C.cream).pixel(35,35,shade);
  return p.sprite();
}
function dot(size: 8 | 16) {
  const p = new PixelGrid(size,size), c = (size-1)/2, r = c-.5, [shade,base,light] = ramp(C.blood);
  p.ellipse(c,c,r,r,C.cream).ellipse(c,c,r-1,r-1,C.ink).ellipse(c,c,r-2,r-2,base);
  if (size === 8) { p.pixel(3,2,light).pixel(4,5,shade); }
  else { p.ellipse(7,7,4,4,base).line(5,4,8,4,light).line(10,8,10,10,shade).line(7,11,9,11,shade); }
  return p.sprite();
}
export const TOAST_AVATAR_FRAME = avatarFrame();
export const NEW_ITEM_DOT_8 = dot(8);
export const NEW_ITEM_DOT_16 = dot(16);
export const NEW_ITEM_DOT = NEW_ITEM_DOT_8;
