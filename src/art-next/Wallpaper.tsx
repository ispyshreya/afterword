import { useEffect, useRef } from "react";
import { paintBeach } from "./beach";
export { paintBeach, mixColor, createBeachLayers, paintBeachLayer } from "./beach";
export type { BeachPhase, BeachLayers, BeachTimeOfDay } from "./beach";

/** Same props as the existing wallpaper; artwork remains inactive until imported. */
export default function Wallpaper({ level = 0, paused = false, motion = true }: {
  level?: number; paused?: boolean; motion?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let request = 0, last = -Infinity;
    const draw = (now: number) => {
      if (now - last >= 166 || now === 0) {
        paintBeach(ctx, level, motion ? now / 1000 : 0);
        last = now;
      }
      if (!paused && motion) request = requestAnimationFrame(draw);
    };
    draw(0);
    return () => cancelAnimationFrame(request);
  }, [level, paused, motion]);
  return <canvas ref={ref} width={320} height={180} className="wallpaper" />;
}

/** Matching API for the existing gradual light/tide transition. */
export function DawnWallpaper({ ms }: { ms: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let request = 0, last = -Infinity;
    const start = performance.now();
    const draw = (now: number) => {
      const k = ms <= 0 ? 1 : Math.max(0, Math.min(1, (now - start) / ms));
      if (now - last >= 166 || k >= 1) {
        const eased = k * k * (3 - 2 * k);
        paintBeach(ctx, 0, now / 1000, { day: eased, tide: 10 * (1 - eased) });
        last = now;
      }
      if (k < 1) request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [ms]);
  return <canvas ref={ref} width={320} height={180} className="wallpaper" data-dawn-ms={ms} />;
}
