import { memo, useEffect, useRef } from "react";
import { paintPhoto } from "./photoPainter";
import { paintBeach } from "../../art-next/beach";
import { drawPortrait } from "../../art-next/portraits";
import { portraitSpec } from "../../content/portraits";
import { paintNotebook } from "./notebookPainter";
import {
  Adjust,
  adjustPixels,
  isAdjusted,
  paintDarkPhoto,
} from "./darkPhoto";
/** Draws the portrait for a seed name at (x, y). */
export function portrait(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  scale = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawPortrait(ctx, portraitSpec(name));
  ctx.restore();
}
function hash(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function Portrait({ name, size = 48 }: { name: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 48, 48);
    portrait(ctx, name, 4, 0);
  }, [name]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ width: size, height: size, imageRendering: "pixelated" }}
      aria-label={name}
    />
  );
}
export function paintScene(
  ctx: CanvasRenderingContext2D,
  scene: string,
  seed: string,
  variant = "",
) {
  if (scene === "doodle") {
    paintNotebook(ctx, variant === "margin");
    return;
  }
  if (scene === "darkpage") {
    paintDarkPhoto(ctx);
    return;
  }
  // Shared app illustrations retain the original painter. Camera-roll artwork
  // opts in through content/media, so matching scene names cannot alter them.
  if (variant && paintPhoto(ctx, scene, seed, variant)) return;
  const n = hash(seed);
  ctx.fillStyle = ["#e4c9d6", "#c5d7d3", "#d6cbe7", "#e7d5bd"][n % 4];
  ctx.fillRect(0, 0, 160, 120);
  ctx.fillStyle = "#faf0d6";
  ctx.fillRect(14, 10, 43, 49);
  ctx.fillStyle = "#abbeca";
  ctx.fillRect(17, 13, 37, 42);
  ctx.fillStyle = "#e8d6b8";
  ctx.fillRect(0, 88, 160, 32);
  ctx.fillStyle = "#bfa0a0";
  ctx.fillRect(0, 86, 160, 3);
  if (["beach", "jetty", "sunset"].includes(scene)) {
    ctx.save();
    ctx.scale(0.5, 0.667);
    paintBeach(ctx, scene === "jetty" ? 4 : 0, n % 50);
    ctx.restore();
    if (scene === "jetty") {
      ctx.fillStyle = "#433849";
      ctx.fillRect(60, 77, 85, 4);
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(65 + i * 14, 80, 3, 28);
        ctx.fillStyle = "#ffe7a3";
        ctx.fillRect(70 + i * 13, 60 + (i % 2) * 3, 3, 5);
        ctx.fillStyle = "#433849";
      }
    }
  } else if (scene === "cat") {
    ctx.fillStyle = "#9d92a1";
    ctx.fillRect(60, 65, 40, 21);
    ctx.fillRect(53, 45, 31, 27);
    ctx.beginPath();
    ctx.moveTo(53, 48);
    ctx.lineTo(56, 33);
    ctx.lineTo(65, 46);
    ctx.moveTo(73, 45);
    ctx.lineTo(82, 34);
    ctx.lineTo(84, 51);
    ctx.fill();
    ctx.fillRect(96, 57, 7, 25);
    ctx.fillRect(100, 55, 13, 6);
    ctx.fillStyle = "#fff6ec";
    ctx.fillRect(64, 65, 10, 16);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(58, 55, 3, 3);
    ctx.fillRect(74, 55, 3, 3);
    ctx.fillStyle = "#ecb1be";
    ctx.fillRect(66, 61, 3, 2);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#787281";
      ctx.fillRect(58 + i * 9, 48, 3, 5);
    }
  } else if (scene === "mic") {
    ctx.fillStyle = "#4d425d";
    ctx.fillRect(40, 100, 80, 4);
    ctx.fillRect(78, 64, 3, 36);
    ctx.fillStyle = "#716376";
    ctx.fillRect(68, 31, 23, 39);
    ctx.fillStyle = "#3b2e4a";
    for (let y = 35; y < 64; y += 4) ctx.fillRect(71, y, 17, 1);
    ctx.fillStyle = "#a1bfae";
    ctx.fillRect(111, 61, 30, 23);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(114, 64, 24, 16);
    ctx.fillStyle = "#e8c1b5";
    ctx.fillRect(23, 74, 21, 17);
  } else if (scene === "chip") {
    ctx.fillStyle = "#3b2e4a";
    ctx.beginPath();
    ctx.arc(80, 72, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dbbc77";
    ctx.beginPath();
    ctx.arc(80, 72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f9e6a4";
    ctx.beginPath();
    ctx.arc(80, 72, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8d6951";
    ctx.font = "8px monospace";
    ctx.fillText("2 YEARS", 64, 74);
    ctx.fillRect(70, 61, 20, 1);
    ctx.fillRect(70, 80, 20, 1);
  } else if (scene === "portrait" || scene === "group") {
    portrait(ctx, seed, 60, 35, 1.5);
    if (scene === "group") {
      portrait(ctx, "Wren", 16, 45, 1.2);
      portrait(ctx, "Tess", 112, 45, 1.2);
    }
  } else if (scene === "rain") {
    ctx.fillStyle = "#8b819a";
    ctx.fillRect(0, 65, 160, 55);
    ctx.fillStyle = "#3d3954";
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(i * 36, 20 + (i % 2) * 9, 30, 70);
      ctx.fillStyle = "#efceaa";
      for (let j = 0; j < 3; j++) ctx.fillRect(i * 36 + 6, 30 + j * 14, 5, 7);
      ctx.fillStyle = "#3d3954";
    }
    ctx.fillStyle = "#b9ddf5";
    for (let i = 0; i < 35; i++)
      ctx.fillRect((i * 17) % 160, (i * 23) % 120, 1, 5);
  } else if (scene === "scan") {
    // A scanned printed page on the scanner glass: header, columns, a picture.
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(0, 0, 160, 120);
    const tilt = (n % 5) - 2;
    ctx.fillStyle = "#f4ead6";
    ctx.fillRect(28 + tilt, 5, 104, 112);
    ctx.fillStyle = "#e6d8bd";
    ctx.fillRect(28 + tilt, 113, 104, 4);
    ctx.fillStyle = "#6b4e7a";
    ctx.fillRect(36 + tilt, 12, 88, 8);
    ctx.fillStyle = "#f4ead6";
    for (let i = 0; i < 6; i++) ctx.fillRect(40 + tilt + i * 14, 15, 9, 2);
    const cols = 1 + (n % 2);
    const picRow = (n >>> 3) % 3;
    for (let row = 0; row < 3; row++) {
      const y = 28 + row * 28;
      if (row === picRow) {
        ctx.fillStyle = ["#abbeca", "#c5d7d3", "#e4c9d6"][n % 3];
        ctx.fillRect(36 + tilt, y, 88, 22);
        ctx.fillStyle = "#8b819a";
        ctx.fillRect(36 + tilt, y + 15, 88, 7);
        ctx.fillStyle = "#ffe7a3";
        ctx.fillRect(100 + tilt - (n % 30), y + 4, 6, 6);
        continue;
      }
      for (let c = 0; c < cols; c++) {
        const w = cols === 1 ? 88 : 41,
          x = 36 + tilt + c * 47;
        ctx.fillStyle = "#8d8296";
        for (let l = 0; l < 5; l++)
          ctx.fillRect(x, y + l * 5, w - ((n >>> (l + c)) % 4) * 6, 2);
      }
    }
    ctx.fillStyle = "#bfa0a033";
    ctx.beginPath();
    ctx.arc(116 + tilt, 100, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (scene === "cover") {
    // Square podcast cover art: dusk sky, water, one warm light, wordmark.
    const v = n % 5;
    ctx.fillStyle = "#2a1b33";
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = ["#6b4e7a", "#3b2e4a", "#4a3a5e", "#5c4a70", "#6b4e7a"][v];
    ctx.fillRect(20, 0, 120, 120);
    ctx.fillStyle = ["#c58c9b", "#847693", "#b9ddf5", "#cdb8f0", "#f7c6d0"][v];
    ctx.fillRect(20, 40, 120, 26);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(20, 66, 120, 54);
    ctx.fillStyle = "#cdb8f055";
    for (let i = 0; i < 12; i++)
      ctx.fillRect(
        24 + ((i * 37 + n) % 108),
        70 + ((i * 13) % 40),
        8 + (i % 4) * 4,
        1,
      );
    ctx.fillStyle = "#fff6ec";
    ctx.beginPath();
    ctx.arc(108 - v * 6, 24, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe7a3";
    ctx.fillRect(70, 74, 4, 4);
    ctx.fillStyle = "#ffe7a344";
    ctx.fillRect(68, 79, 8, 12);
    ctx.fillStyle = "#fff6ec";
    ctx.font = `${v >= 2 ? 11 : 8}px monospace`;
    ctx.fillText("LOW TIDE", 32, 106);
    ctx.fillRect(32, 110, 20 + v * 4, 2);
  } else if (scene === "streetmap") {
    // A folded paper street map: harbor on the left, a grid of streets uphill.
    ctx.fillStyle = "#efe4cc";
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = "#b9ddf5";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(46, 0);
    ctx.lineTo(38, 40);
    ctx.lineTo(52, 72);
    ctx.lineTo(40, 120);
    ctx.lineTo(0, 120);
    ctx.fill();
    ctx.fillStyle = "#fff6ec";
    for (let i = 0; i < 6; i++) ctx.fillRect(58 + i * 17, 6, 3, 108);
    for (let i = 0; i < 5; i++) ctx.fillRect(48, 14 + i * 22, 108, 3);
    ctx.fillStyle = "#c8a46e";
    ctx.fillRect(52, 50, 104, 4);
    ctx.fillStyle = "#bde8d4";
    ctx.fillRect(110, 18, 26, 16);
    ctx.fillStyle = "#cdb8f0";
    ctx.fillRect(64, 82, 10, 10);
    ctx.fillRect(98, 60, 8, 8);
    ctx.fillStyle = "#6b4e7a";
    ctx.fillRect(18, 90, 14, 3);
    ctx.fillRect(24, 84, 3, 9);
    ctx.fillStyle = "#d9c9a8";
    ctx.fillRect(79, 0, 1, 120);
    ctx.fillRect(0, 59, 160, 1);
    ctx.fillStyle = "#3b2e4a";
    ctx.font = "6px monospace";
    ctx.fillText("PORT ELLERY", 92, 112);
  } else if (scene === "stage") {
    // A small stage seen from the back of the room: banner, spotlight, two
    // people at the front, a row of heads in the dark.
    ctx.fillStyle = "#2a1b33";
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(0, 8, 160, 80);
    ctx.fillStyle = ["#bde8d4", "#cdb8f0", "#f7c6d0"][n % 3];
    ctx.fillRect(30, 14, 100, 14);
    ctx.fillStyle = "#3b2e4a";
    for (let i = 0; i < 5; i++) ctx.fillRect(40 + i * 17, 19, 11, 3);
    ctx.fillStyle = "#fff6ec22";
    ctx.beginPath();
    ctx.moveTo(70, 8);
    ctx.lineTo(90, 8);
    ctx.lineTo(118, 88);
    ctx.lineTo(42, 88);
    ctx.fill();
    ctx.fillStyle = "#6b4e7a";
    ctx.fillRect(0, 84, 160, 10);
    ctx.fillStyle = "#8d6951";
    ctx.fillRect(0, 84, 160, 2);
    for (const [x, tone] of [
      [64, "#4d425d"],
      [90, "#262332"],
    ] as const) {
      ctx.fillStyle = tone;
      ctx.fillRect(x, 58, 12, 26);
      ctx.fillStyle = "#e8c1b5";
      ctx.fillRect(x + 2, 48, 8, 9);
    }
    ctx.fillStyle = "#1b1925";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(9 + i * 18, 112 + (i % 2) * 3, 8, Math.PI, 0);
      ctx.fill();
    }
  } else if (scene === "handover") {
    // Close on two hands over a small gift: a steel watch, mint dial.
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = "#4d425d";
    ctx.fillRect(0, 52, 52, 26);
    ctx.fillStyle = "#262332";
    ctx.fillRect(108, 56, 52, 26);
    ctx.fillStyle = "#e8c1b5";
    ctx.fillRect(50, 54, 26, 20);
    ctx.fillStyle = "#d9a98f";
    ctx.fillRect(86, 58, 24, 20);
    ctx.fillStyle = "#c8ccd1";
    ctx.fillRect(62, 64, 36, 6);
    ctx.fillStyle = "#c8ccd1";
    ctx.fillRect(72, 56, 16, 16);
    ctx.fillStyle = "#bde8d4";
    ctx.fillRect(74, 58, 12, 12);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(79, 60, 1, 5);
    ctx.fillRect(80, 64, 4, 1);
    ctx.fillStyle = "#fff6ec";
    ctx.fillRect(75, 59, 2, 2);
    ctx.fillStyle = "#bde8d433";
    ctx.beginPath();
    ctx.arc(80, 64, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#fdf1e8";
    ctx.beginPath();
    ctx.ellipse(82, 88, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (scene === "food") {
      ctx.fillStyle = "#b58b55";
      for (let i = 0; i < 18; i++)
        ctx.fillRect(61 + ((i * 17) % 40), 77 + ((i * 7) % 14), 5, 4);
      ctx.fillStyle = "#7b9b73";
      ctx.fillRect(66, 84, 12, 3);
    } else {
      ctx.fillStyle = "#eee7ef";
      ctx.fillRect(66, 60, 28, 27);
      ctx.fillRect(94, 65, 10, 15);
      ctx.fillStyle = "#715656";
      ctx.fillRect(69, 58, 22, 5);
      ctx.fillStyle = "#fff6ec";
      ctx.fillRect(98, 69, 4, 7);
      ctx.fillStyle = "#fff6ec88";
      ctx.fillRect(76, 42, 2, 9);
      ctx.fillRect(85, 37, 2, 12);
    }
  }
}
const sceneCache = new Map<string, HTMLCanvasElement>();
const CACHE_LIMIT = 192;
let renderCount = 0;
export const sceneCacheStats = () => ({
  entries: sceneCache.size,
  renders: renderCount,
  limit: CACHE_LIMIT,
});
/** Small fixed-resolution canvases, bounded to about 15 MB of pixel storage. */
function cachedScene(scene: string, seed: string, variant: string) {
  const key = JSON.stringify([scene, seed, variant]);
  let canvas = sceneCache.get(key);
  if (canvas) sceneCache.delete(key);
  else {
    canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 120;
    paintScene(canvas.getContext("2d")!, scene, seed, variant);
    renderCount++;
  }
  sceneCache.set(key, canvas);
  if (sceneCache.size > CACHE_LIMIT)
    sceneCache.delete(sceneCache.keys().next().value!);
  return canvas;
}
export default memo(function Scene({
  scene = "coffee",
  seed = "Wren",
  width = 320,
  variant = "",
  adjust,
  label,
}: {
  scene?: string;
  seed?: string;
  width?: number;
  variant?: string;
  /** Brightness and contrast applied to the picture's pixels (Snapshots). */
  adjust?: Adjust;
  /** What the picture shows, for screen readers. */
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const brightness = adjust?.brightness ?? 0,
    contrast = adjust?.contrast ?? 0;
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const source = cachedScene(scene, seed, variant);
    const settings = { brightness, contrast };
    if (!isAdjusted(settings)) {
      ctx.drawImage(source, 0, 0);
      return;
    }
    const pixels = source.getContext("2d")!.getImageData(0, 0, 160, 120);
    ctx.putImageData(
      new ImageData(adjustPixels(pixels.data, settings), 160, 120),
      0,
      0,
    );
  }, [scene, seed, variant, brightness, contrast]);
  return (
    <canvas
      className="scene"
      ref={ref}
      width={160}
      height={120}
      {...(label ? { role: "img", "aria-label": label } : {})}
      style={{ width, maxWidth: "100%", imageRendering: "pixelated" }}
    />
  );
});
