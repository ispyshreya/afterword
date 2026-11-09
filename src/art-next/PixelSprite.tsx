import { useMemo } from 'react';
import { spriteSvg, type Sprite } from './core';
import { AFTIE, AFTIE_64, AFTIE_FRAMES_24, AFTIE_FRAMES_64, AFTIE_HOLLOW_24, AFTIE_HOLLOW_64, AFTIE_CORRUPTED_24, AFTIE_CORRUPTED_64, AFTIE_POSES } from './aftie';
import { ICONS_16 } from './icons';
export * from './aftie';
export { Icon, fileIconName, appNames } from './Icon';
/** Drop-in renderer; the exported frames also fit the existing sprite prop. */
export function PixelSprite({ sprite, size = 48, corrupt = false }: { sprite?: Sprite; size?: number; corrupt?: boolean }) {
  let chosen = sprite ?? (size < 24 ? ICONS_16.Aftie : size >= 64 ? AFTIE_64 : AFTIE);
  if (corrupt) for (const pose of AFTIE_POSES) {
    if (chosen === AFTIE_FRAMES_24[pose] || chosen === AFTIE_HOLLOW_24[pose]) chosen = AFTIE_CORRUPTED_24[pose];
    if (chosen === AFTIE_FRAMES_64[pose] || chosen === AFTIE_HOLLOW_64[pose]) chosen = AFTIE_CORRUPTED_64[pose];
  }
  const src = useMemo(() => `data:image/svg+xml,${encodeURIComponent(spriteSvg(chosen))}`, [chosen]);
  const native = chosen.rows.length, box = Math.max(native, Math.round(size)), display = native * Math.max(1,Math.floor(box/native));
  const inset = Math.floor((box-display)/2);
  return <span style={{ display:'inline-block',width:box,height:box,position:'relative',verticalAlign:'middle' }}><img className="pixel" alt="Aftie, the Afterword ghost" src={src} width={display} height={display} style={{ imageRendering: 'pixelated',position:'absolute',left:inset,top:inset }} /></span>;
}
