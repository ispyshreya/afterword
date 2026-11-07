import { useEffect, useRef } from "react";
/** Hex colour `a` blended towards `b` by `k` (0..1). Exact at 0 and 1. */
export function mixColor(a: string, b: string, k: number) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const ch = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) =>
        Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * k)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

/**
 * A moment between levels, for the ending's dawn: `day` runs from 0 (night)
 * to 1 (morning) and `tide` is the sand line offset (smaller = tide in).
 */
export type BeachPhase = { day: number; tide: number };

export function paintBeach(
  ctx: CanvasRenderingContext2D,
  level: number,
  t: number,
  phase?: BeachPhase,
) {
  // `pick(nightColour, dayColour)`: one or the other at a level, blended in a phase.
  const day = phase ? phase.day : level >= 4 ? 0 : 1;
  const pick = (n: string, d: string) => mixColor(n, d, day);
  const tide = phase ? phase.tide : level * 2;
  ctx.fillStyle = pick("#3c345b", "#d8d0ee");
  ctx.fillRect(0, 0, 320, 180);
  const nightBands = ["#514061", "#6e536c", "#9b7383"],
    dayBands = ["#e5d7ec", "#f2dcdf", "#f7e4df"];
  nightBands.forEach((c, i) => {
    ctx.fillStyle = pick(c, dayBands[i]);
    ctx.fillRect(0, 22 + i * 12, 320, 20);
  });
  ctx.fillStyle = pick("#736380", "#fff0e0");
  ctx.fillRect(239, 22, 13, 13);
  ctx.fillStyle = pick("#a190ad", "#f6e9eb");
  for (let i = 0; i < 7; i++) {
    const x = ((i * 57 + t / 8) % 370) - 30;
    ctx.fillRect(x, 15 + (i % 3) * 8, 21 + (i % 2) * 9, 2);
  }
  ctx.fillStyle = pick("#514d72", "#b4bdd8");
  ctx.beginPath();
  ctx.moveTo(0, 68);
  for (let x = 0; x <= 320; x += 4)
    ctx.lineTo(x, 62 + Math.sin(x * 0.05) * 5 + Math.sin(x * 0.09) * 3);
  ctx.lineTo(320, 85);
  ctx.lineTo(0, 85);
  ctx.fill();
  ctx.fillStyle = pick("#494462", "#a1c9d1");
  ctx.fillRect(0, 76, 320, 104);
  ctx.fillStyle = pick("#686078", "#dfd0cb");
  ctx.beginPath();
  ctx.moveTo(0, 119);
  for (let x = 0; x <= 320; x += 4)
    ctx.lineTo(x, 117 + Math.sin(x * 0.012) * 25 + tide);
  ctx.lineTo(320, 180);
  ctx.lineTo(0, 180);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = pick("#938494", "#e3e3df");
    for (let x = 0; x < 320; x += 2) {
      const y =
        99 +
        i * 11 +
        Math.sin(x * 0.018 + t * 0.12 + i) * 4 +
        Math.sin(x * 0.04) * 3;
      ctx.fillRect(x, y, 2, 1);
    }
  }
  for (let i = 0; i < 20; i++) {
    const x = (i * 79) % 320,
      y = 140 + ((i * 13) % 37);
    ctx.fillStyle = pick("#4e4a65", "#b6b6c3");
    ctx.fillRect(x, y, 7 + (i % 7), 2);
    if (i % 3 === 0) {
      ctx.fillStyle = "#9eb9ca";
      ctx.fillRect(x + 1, y - 1, 5, 2);
    }
  }
  ctx.fillStyle = pick("#3d354d", "#9c94ae");
  ctx.fillRect(33, 69, 42, 4);
  ctx.fillRect(51, 49, 9, 23);
  ctx.fillStyle = "#f7e5d5";
  ctx.fillRect(52, 46, 7, 21);
  ctx.fillStyle = "#77718b";
  ctx.fillRect(51, 42, 9, 5);
  ctx.fillRect(50, 41, 11, 2);
  ctx.fillStyle = pick("#ff7991", "#ffe7a3");
  ctx.fillRect(53, 44, 5, 3);
  ctx.fillStyle = pick("#9c798f", "#fff5eb");
  for (let i = 0; i < 8; i++) {
    const x = (i * 41 + 17) % 320,
      y = 145 + (i % 3) * 10;
    if (Math.sin(t + i * 3) > 0.8) {
      ctx.fillRect(x, y, 1, 3);
      ctx.fillRect(x - 1, y + 1, 3, 1);
    }
  }
  if (level >= 3) {
    ctx.fillStyle = "#bab1d044";
    for (let i = 0; i < 85; i++) {
      ctx.fillRect((i * 67 + t * 15) % 320, (i * 43 + t * 32) % 180, 1, 3);
    }
  }
}
export default function Wallpaper({
  level = 0,
  paused = false,
  motion = true,
}: {
  level?: number;
  paused?: boolean;
  motion?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    let id = 0,
      last = 0;
    function draw(now: number) {
      if (now - last > 100 || now === 0) {
        paintBeach(ctx, level, motion ? now / 1000 : 0);
        last = now;
      }
      if (!paused && motion) id = requestAnimationFrame(draw);
    }
    draw(0);
    return () => cancelAnimationFrame(id);
  }, [level, paused, motion]);
  return <canvas ref={ref} width={320} height={180} className="wallpaper" />;
}

/**
 * Set piece 9: the night wallpaper turns to dawn and the tide comes back in
 * over `ms`, repainting ten times a second.
 */
export function DawnWallpaper({ ms }: { ms: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const start = performance.now();
    let id = 0,
      last = -1;
    const draw = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      if (now - last > 100 || k >= 1) {
        // Ease in and out, so the light arrives slowly and settles.
        const e = k * k * (3 - 2 * k);
        paintBeach(ctx, 0, now / 1000, { day: e, tide: 10 * (1 - e) });
        last = now;
      }
      if (k < 1) id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [ms]);
  return (
    <canvas
      ref={ref}
      width={320}
      height={180}
      className="wallpaper"
      data-dawn-ms={ms}
    />
  );
}
