// Browser-only audit helpers. Imported by the verification script's local Vite
// server; this module is not an application entry or a player-facing screen.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { photos } from "../src/content/photos";
import { calendar, sharedCalendar } from "../src/content/calendar";
import { health } from "../src/content/health";
import Scene, {
  paintScene,
  sceneCacheStats,
} from "../src/engine/procedural/Scene";
import { photoArt } from "../src/content/media";
import { screenshotKinds } from "../src/content/photoCollection";

const ordinary = photos.filter(
  (p) =>
    /^photo_\d+$/.test(p.id) && !p.evidenceId && !p.event && p.chapter === 0,
);
const pairs = [
  ["apartment", "rain"],
  ["beach", "coffee"],
  ["karaoke", "mic"],
  ["food", "cat"],
  ["group", "night"],
  ["sunset", "screenshot"],
];
function canvas(w = 160, h = 120) {
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  return out;
}
export function contactSheet(index: number) {
  const pair = pairs[index];
  if (!pair) throw new Error("Unknown sheet");
  // Each scene's kept photographs first, then painter samples, so every
  // procedural scene is still audited after the content cut.
  const selected = pair.flatMap((scene) => {
    const pool = ordinary.filter((p) => p.scene === scene);
    const count =
      scene === "screenshot" ? 9 : scene === "sunset" && index === 5 ? 7 : 8;
    return Array.from({ length: count }, (_, i) =>
      i < pool.length
        ? {
            art: photoArt(pool[i]),
            caption: pool[i].body,
            label: `${pool[i].title} / ${scene} / ${pool[i].meta?.Time?.slice(0, 5)}`,
          }
        : {
            art: {
              scene,
              seed: `${scene}-sample-${i}`,
              variant:
                scene === "screenshot"
                  ? screenshotKinds[i % screenshotKinds.length]
                  : "photo",
            },
            caption: "painter sample",
            label: `sample ${i + 1} / ${scene}`,
          },
    );
  });
  const out = canvas(1280, 1240),
    ctx = out.getContext("2d")!;
  ctx.fillStyle = "#f5f0e7";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.fillStyle = "#40384e";
  ctx.font = "22px monospace";
  ctx.fillText(`AFTERWORD / ordinary photos / ${pair.join(" + ")}`, 20, 32);
  ctx.imageSmoothingEnabled = false;
  selected.forEach(({ art, caption, label }, i) => {
    const x = 20 + (i % 4) * 315,
      y = 52 + Math.floor(i / 4) * 295;
    const image = canvas();
    paintScene(image.getContext("2d")!, art.scene, art.seed, art.variant);
    ctx.fillStyle = "#fffdfa";
    ctx.fillRect(x, y, 302, 282);
    ctx.drawImage(image, x + 10, y + 8, 280, 210);
    ctx.fillStyle = "#40384e";
    ctx.font = "14px monospace";
    const words = caption.split(" ");
    let line = "",
      row = 0;
    for (const word of words) {
      if (ctx.measureText(line + word).width > 280) {
        ctx.fillText(line.trim(), x + 10, y + 239 + row++ * 16);
        line = "";
      }
      line += word + " ";
    }
    ctx.fillText(line.trim(), x + 10, y + 239 + row * 16);
    ctx.font = "10px monospace";
    ctx.fillStyle = "#766a7b";
    ctx.fillText(label, x + 10, y + 274);
  });
  return {
    image: out.toDataURL("image/png"),
    count: selected.length,
    scenes: pair,
  };
}

export function inspectArtwork() {
  const out = canvas(),
    ctx = out.getContext("2d")!;
  const hashes = ordinary.map((photo) => {
    const art = photoArt(photo);
    paintScene(ctx, art.scene, art.seed, art.variant);
    const pixels = ctx.getImageData(0, 0, 160, 120).data;
    let hash = 2166136261;
    for (const byte of pixels) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
    return { id: photo.id, scene: photo.scene, hash };
  });
  return {
    photographs: photos.length,
    uniqueCaptions: new Set(photos.map((p) => p.body)).size,
    calendarEvents: calendar.length,
    sharedCalendarEvents: sharedCalendar.length,
    uniqueCalendarTitles: new Set(calendar.map((e) => e.title)).size,
    totalUniqueCalendarTitles: new Set(
      [...calendar, ...sharedCalendar].map((e) => e.title),
    ).size,
    variedHealthDays: health.filter((d) => d.activity).length,
    pixelHashes: hashes,
    uniqueImages: new Set(hashes.map((p) => p.hash)).size,
  };
}

// Hidden Electron windows do not composite animation frames. Timers allow React
// effects to settle here; real frame timing is measured in the visible game.
const frames = async (n: number) => {
  for (let i = 0; i < n; i++)
    await new Promise((resolve) => setTimeout(resolve, 16));
};
export async function benchmarkGallery() {
  const host = document.createElement("div");
  host.style.cssText = "height:650px;overflow:auto;width:1000px";
  document.body.appendChild(host);
  const grid = () =>
    createElement(
      "div",
      {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(4, 240px)",
          gap: 10,
        },
      },
      ordinary.map((p) =>
        createElement(Scene, { key: p.id, ...photoArt(p), width: 240 }),
      ),
    );
  let root = createRoot(host);
  const initial = sceneCacheStats(),
    started = performance.now();
  root.render(grid());
  await frames(3);
  const coldMs = performance.now() - started,
    cold = sceneCacheStats();
  root.unmount();
  root = createRoot(host);
  const reopened = performance.now();
  root.render(grid());
  await frames(3);
  const warmMs = performance.now() - reopened,
    warm = sceneCacheStats();
  root.render(grid());
  await frames(3);
  const rerender = sceneCacheStats();
  const scrolling = performance.now();
  for (let i = 0; i < 90; i++) {
    host.scrollTop = i * 37;
  }
  const result = {
    coldMs,
    warmMs,
    coldPaints: cold.renders - initial.renders,
    warmPaints: warm.renders - cold.renders,
    updatePaints: rerender.renders - warm.renders,
    cachedCanvases: warm.entries,
    cacheLimit: warm.limit,
    cachedPixelBytes: warm.entries * 160 * 120 * 4,
    scrollCpuMs: performance.now() - scrolling,
  };
  root.unmount();
  host.remove();
  return result;
}
