// Renders every authored portrait to PNG for visual review. The faces are
// story material: scratch folder by default, the spoiler folder only on
// the tracked opt-in (see capture-dirs.ts).
import { PNG } from "pngjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { drawPortrait, PixelTarget } from "../src/engine/procedural/portrait";
import { portraitSeeds, portraitSpec } from "../src/content/portraits";
import { captureDir } from "./capture-dirs";

const W = 40,
  H = 48;
/** A 40x48 pixel grid that the generator draws into. */
export function renderGrid(seed: string, background = "#fff6ec") {
  const px: string[] = Array(W * H).fill(background);
  const target: PixelTarget & { fillStyle: string } = {
    fillStyle: "#000000",
    fillRect(x, y, w, h) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++)
          if (i >= 0 && i < W && j >= 0 && j < H)
            px[j * W + i] = this.fillStyle;
    },
  };
  drawPortrait(target, portraitSpec(seed));
  return px;
}

function writeSheet(file: string, seeds: string[], scale = 8, gap = 2) {
  const cols = seeds.length;
  const png = new PNG({ width: cols * (W + gap) * scale, height: H * scale });
  png.data.fill(255);
  seeds.forEach((seed, k) => {
    const grid = renderGrid(seed);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = parseInt(grid[y * W + x].slice(1), 16);
        for (let sy = 0; sy < scale; sy++)
          for (let sx = 0; sx < scale; sx++) {
            const X = (k * (W + gap) + x) * scale + sx,
              Y = y * scale + sy,
              i = (Y * png.width + X) * 4;
            png.data[i] = (c >> 16) & 255;
            png.data[i + 1] = (c >> 8) & 255;
            png.data[i + 2] = c & 255;
            png.data[i + 3] = 255;
          }
      }
  });
  writeFileSync(file, PNG.sync.write(png));
}

const out = captureDir("portraits") + "/";
mkdirSync(out, { recursive: true });
const unique = [
  ...new Map(
    portraitSeeds.map((s) => [JSON.stringify(portraitSpec(s)), s]),
  ).values(),
];
writeSheet(out + "all-portraits.png", unique, 6);
writeSheet(out + "reveal-producer.png", ["CallieAged", "Tess", "Callie"], 10);
writeSheet(
  out + "reveal-supervisor.png",
  ["Dunleavy", "Marcus", "MarcusAfter"],
  10,
);
for (const s of unique)
  writeSheet(out + s.replace(/[^A-Za-z]/g, "") + ".png", [s], 8, 0);
console.log("Wrote", unique.length, "portraits to", out);
