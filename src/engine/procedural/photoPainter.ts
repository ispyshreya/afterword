import { drawPortrait } from "../../art-next/portraits";
import { portraitSpec } from "../../content/portraits";
import { seededRandom } from "./random";
export { seededRandom as photoRandom } from "./random";

/** Actual composed scenes, not alternate names for the same room. */
export const PHOTO_SCENES = [
  "jetty",
  "apartment",
  "rain",
  "beach",
  "coffee",
  "karaoke",
  "mic",
  "food",
  "cat",
  "group",
  "night",
  "sunset",
  "screenshot",
] as const;

export function paintPhoto(
  ctx: CanvasRenderingContext2D,
  scene: string,
  seed: string,
  variant = "",
): boolean {
  if (!(PHOTO_SCENES as readonly string[]).includes(scene)) return false;
  const random = seededRandom(seed),
    pick = (n: number) => Math.floor(random() * n);
  const recurringRoom = scene === "apartment" || scene === "cat";
  const layout = recurringRoom ? 0 : pick(3),
    offset = recurringRoom ? 4 : pick(12),
    warm = recurringRoom || pick(2) === 0;
  const [, time, detail = "quiet"] = variant.split(":");
  const hour = Number(
    time ?? (scene === "night" ? 22 : scene === "sunset" ? 20 : 14),
  );
  const evening = hour >= 18 || hour < 6;
  const ink = "#40384e",
    cream = "#fff2da",
    mint = "#99b6a4";
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const oval = (color: string, x: number, y: number, w: number, h: number) => {
    // Horizontal pixel runs keep curves crisp at thumbnail scale.
    for (let j = 0; j < h; j++) {
      const half =
        (Math.sqrt(Math.max(0, 1 - ((j + 0.5 - h / 2) / (h / 2)) ** 2)) * w) /
        2;
      r(color, x + w / 2 - half, y + j, half * 2, 1);
    }
  };
  const text = (s: string, x: number, y: number, color = ink, size = 6) => {
    ctx.fillStyle = color;
    ctx.font = `${size}px monospace`;
    ctx.fillText(s, x, y);
  };
  const plant = (x: number, y: number) => {
    r("#a67567", x - 5, y, 12, 12);
    r("#cea38d", x - 7, y - 2, 16, 3);
    r("#5f8168", x, y - 25, 2, 25);
    for (let i = 0; i < 4; i++) {
      r("#7e9b72", x - 7 - pick(5), y - 22 + i * 5, 10, 3);
      r("#678d78", x + 1, y - 25 + i * 6, 7 + pick(5), 3);
    }
  };
  const window = (x: number, y: number, w: number, h: number) => {
    r("#e9d7bb", x - 3, y - 3, w + 6, h + 7);
    r(evening ? "#5c3f6b" : "#a8c6ce", x, y, w, h);
    r(evening ? "#3b2e4a" : "#dce0d2", x, y, w, h / 3);
    r(evening ? "#2a1b33" : "#829d9d", x, y + h - 10, w, 10);
    r(cream, x + w / 2, y, 2, h);
    r(cream, x, y + h / 2, w, 2);
    r("#b39189", x - 7, y - 5, 4, h + 12);
    r("#b39189", x + w + 4, y - 5, 4, h + 12);
  };
  const mug = (x: number, y: number, color = cream) => {
    r(color, x, y, 14, 14);
    r(color, x + 14, y + 3, 5, 8);
    r("#b99b86", x + 15, y + 5, 2, 4);
    oval("#8a6352", x + 1, y - 2, 12, 4);
    r("#e8dfce", x + 3, y - 12, 1, 6);
    r("#e8dfce", x + 8, y - 16, 1, 8);
  };
  const person = (name: string, x: number, y: number, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawPortrait(ctx, portraitSpec(name));
    ctx.restore();
  };
  const coast = (dusk: boolean) => {
    const horizon = 46;
    r(dusk ? "#847693" : "#b0cbd1", 0, 0, 160, horizon);
    r(dusk ? "#c58c9b" : "#d6ded2", 0, horizon - 17, 160, 17);
    r(dusk ? "#edb9a3" : "#e8e6cf", 0, horizon - 6, 160, 6);
    oval(dusk ? "#ffe2ac" : "#f5efcf", 98 - offset * 3, horizon - 22, 14, 14);
    r(dusk ? "#777e98" : "#739fa7", 0, horizon, 160, 120 - horizon);
    for (let i = 0; i < 17; i++) {
      const x = pick(160),
        y = horizon + pick(44);
      r(dusk ? "#b4a3b0" : "#b3d1cb", x, y, 4 + pick(22), 1);
    }
    for (let y = 83; y < 120; y++)
      r(
        y < 88 ? "#e9e5d2" : "#cabb9d",
        0,
        y,
        Math.min(160, (y - 76) * 5 + layout * 9),
        1,
      );
    for (let i = 0; i < 6; i++)
      oval("#938d88", 6 + pick(100), 99 + pick(18), 3 + pick(4), 2);
    // The same headland and tower appear in every coast photograph.
    r(dusk ? "#5c3f6b" : "#9ca9bc", 0, horizon - 3, 39, 4);
    r("#5c3f6b", 21, horizon - 19, 5, 17);
    r("#cdb8f0", 22, horizon - 18, 2, 16);
    r("#5c3f6b", 19, horizon - 22, 9, 4);
    r(dusk ? "#ffe7a3" : "#fff6ec", 22, horizon - 21, 3, 2);
    for (let y = horizon + 5; y < 88; y += 5) {
      const span = 2 + Math.floor((y - horizon) / 5);
      r(dusk ? "#edb9a3" : "#d6ded2", 104 - span, y, span * 2, 1);
    }
    for (let i = 0; i < 3; i++) {
      const x = 12 + i * 29,
        y = 101 + i * 5;
      oval("#938d88", x, y, 16, 5);
      oval("#b9ddf5", x + 2, y + 1, 11, 2);
      r(cream, x + 3, y, 5, 1);
    }
    for (let i = 0; i < 8; i++) {
      const x = 5 + i * 3;
      r(i % 2 ? "#99b6a4" : "#678d78", x, 113 - (i % 3) * 2, 1, 7);
    }
    r("#f1ede0", 33, 77, 5, 2);
    r("#f1ede0", 35, 75, 2, 4);
    r("#596872", 14, 23, 4, 1);
    r("#596872", 19, 23, 4, 1);
    r("#596872", 18, 24, 2, 1);
  };

  const apartment = () => {
    r("#d9c8bd", 0, 0, 160, 82);
    r("#cdb8b0", 0, 68, 160, 14);
    r("#fff2da", 0, 80, 160, 2);
    r("#a38a78", 0, 82, 160, 38);
    for (let y = 90; y < 120; y += 12) {
      r("#897465", 0, y, 160, 1);
      for (let x = (y % 24) * 3; x < 160; x += 46)
        r("#897465", x, y - 11, 1, 11);
    }
    window(16, 12, 36, 45);
    oval("#897465", 32, 94, 109, 21);
    oval("#d5b6b1", 31, 91, 105, 21);
    oval("#b39189", 63, 86, 76, 10);
    r("#7c8c88", 65, 56, 72, 35);
    r("#a4b2a4", 70, 52, 62, 23);
    r("#bde8d4", 71, 52, 59, 2);
    r("#677f79", 62, 64, 9, 29);
    r("#677f79", 131, 64, 9, 29);
    r("#677f79", 74, 78, 53, 2);
    r("#dfb1b5", 78, 55, 17, 17);
    r("#f7c6d0", 79, 55, 14, 2);
    r("#d7bd8c", 108, 59, 17, 13);
    r(ink, 36, 45, 2, 36);
    r("#f0dcba", 24, 31, 26, 15);
    r("#f8eacc", 28, 26, 18, 5);
    r("#aa7f67", 49, 92, 36, 6);
    r("#e0bea0", 49, 92, 36, 1);
    r("#aa7f67", 54, 98, 3, 16);
    r("#aa7f67", 78, 98, 3, 16);
    r("#6e7f98", 56, 87, 20, 4);
    r("#fff2da", 57, 87, 17, 1);
    r("#c7a28b", 58, 83, 18, 4);
    plant(143, 83);
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  r(cream, 0, 0, 160, 120);
  switch (scene) {
    case "apartment": {
      apartment();
      if (detail === "laundry") {
        oval("#897465", 6, 107, 33, 7);
        r("#b39189", 8, 90, 28, 20);
        r("#fff2da", 6, 88, 32, 3);
        for (let x = 11; x < 35; x += 5) r("#d7bd8c", x, 94, 2, 13);
        r("#cdb8f0", 12, 82, 17, 7);
        r("#bde8d4", 20, 78, 13, 10);
        r("#fff6ec", 13, 82, 11, 2);
      }
      break;
    }
    case "coffee": {
      if (layout === 2) {
        ctx.translate(-35, -24);
        ctx.scale(1.4, 1.4);
      }
      r(warm ? "#d8c5ac" : "#b9c7c5", 0, 0, 160, 120);
      window(12 + offset, 8, 40 + layout * 3, 54);
      r("#765d53", 92, 10, 47, 42);
      text("COFFEE", 99, 21, cream);
      for (let i = 0; i < 4; i++) r("#c2ad90", 99, 27 + i * 5, 28 - i * 3, 1);
      r("#866d5b", 0, 76, 160, 44);
      for (let y = 80; y < 120; y += 13) r("#9d8068", 0, y, 160, 1);
      const cupX = layout === 1 ? 104 : 45 + offset;
      oval("#5e4d49", cupX - 13, 91, 52, 12);
      oval(cream, cupX - 11, 88, 48, 12);
      mug(cupX, 78 + (offset % 4), layout === 0 ? mint : cream);
      const pastryX = layout === 1 ? 47 : 119;
      oval("#f1e2cb", pastryX - 18, 87, 40, 15);
      oval("#b7834f", pastryX - 9, 86, 24, 10);
      for (let i = 0; i < 4; i++) r("#e2b46f", pastryX - 5 + i * 5, 87, 2, 6);
      r("#ece2d1", 15, 98, 13, 19);
      for (let i = 0; i < 4; i++) r("#ae9d8d", 18, 101 + i * 3, 7, 1);
      plant(145, 76);
      break;
    }
    case "rain": {
      r("#929dad", 0, 0, 160, 120);
      for (let i = 0; i < 5; i++) {
        const x = i * 36 - offset,
          top = 10 + pick(15);
        r(i % 2 ? "#697484" : "#6b657a", x, top, 33, 73);
        for (let j = 0; j < 3; j++)
          r("#c8c7b1", x + 7, top + 10 + j * 15, 6, 8);
        r("#414858", x + 4, 61, 24, 23);
        r(i % 2 ? "#b58a88" : "#96aaa1", x, 60, 33, 5);
      }
      r("#555e71", 0, 84, 160, 36);
      r("#8995a6", 0, 86, 160, 4);
      for (let i = 0; i < 14; i++)
        r("#aab3b8", pick(160), 91 + pick(28), 7 + pick(18), 1);
      const ux = 47 + layout * 27;
      r(ink, ux + 9, 76, 5, 27);
      r(ink, ux + 6, 100, 3, 12);
      r(ink, ux + 14, 100, 3, 12);
      oval("#c38e9b", ux - 6, 63, 36, 14);
      r("#dcb0b7", ux - 2, 64, 28, 3);
      r(ink, 137, 39, 2, 47);
      r("#cbd7cc", 132, 38, 13, 19);
      text("BUS", 133, 48, ink, 5);
      for (let i = 0; i < 36; i++)
        r("#bdd2dc", pick(160), pick(115), 1, 4 + pick(4));
      break;
    }
    case "night": {
      r("#27283e", 0, 0, 160, 120);
      oval("#e2d9c1", 124, 10, 9, 9);
      for (let i = 0; i < 7; i++) {
        const x = i * 25 - offset,
          top = 24 + pick(30);
        r(i % 2 ? "#34364c" : "#454055", x, top, 23, 70);
        for (let y = top + 7; y < 87; y += 11)
          for (let j = 0; j < 2; j++)
            r(pick(3) ? "#d0ad82" : "#55516b", x + 4 + j * 10, y, 4, 5);
      }
      r("#292e42", 0, 94, 160, 26);
      r("#737582", 0, 93, 160, 2);
      for (let i = 0; i < 10; i++)
        r(
          i % 2 ? "#7b6e7e" : "#b1957e",
          pick(160),
          98 + pick(18),
          4 + pick(12),
          1,
        );
      if (detail === "stop") {
        r("#3b2e4a", 79, 61, 65, 3);
        r("#b9ddf5", 81, 64, 2, 30);
        r("#b9ddf5", 140, 64, 2, 30);
        r("#454055", 85, 65, 52, 25);
        r("#737582", 89, 85, 42, 3);
        r("#737582", 93, 88, 2, 7);
        r("#737582", 125, 88, 2, 7);
        r("#fff6ec", 126, 68, 8, 12);
        for (let y = 71; y < 78; y += 3) r("#5c3f6b", 128, y, 4, 1);
      }
      const lamp = 26 + layout * 42;
      r("#bab0a3", lamp, 34, 2, 63);
      r("#e6c894", lamp - 9, 33, 19, 3);
      r("#69656d", lamp - 2, 37, 6, 2);
      r("#e6c894", lamp - 7, 97, 16, 1);
      if (layout === 2) {
        r("#5f7c81", 102, 81, 37, 14);
        r("#e3d6b9", 105, 83, 6, 5);
        r("#e3d6b9", 114, 83, 6, 5);
        r(ink, 108, 94, 5, 4);
        r(ink, 129, 94, 5, 4);
      }
      break;
    }
    case "jetty": {
      coast(evening);
      for (let x = 45; x < 160; x += 9) {
        r("#5c3f6b", x, 74, 8, 7);
        r("#b39189", x, 74, 8, 2);
        r("#3b2e4a", x + 2, 79, 3, 29);
        r("#938d88", x + 2, 83, 1, 21);
      }
      if (detail === "lantern")
        for (let x = 52; x < 154; x += 25) {
          r(ink, x, 61, 1, 14);
          r("#5c3f6b", x - 3, 60, 7, 8);
          r("#ffe7a3", x - 2, 61, 5, 5);
          r("#fff6ec", x - 1, 61, 2, 3);
          r("#c58c9b", x - 2, 88, 5, 1);
        }
      break;
    }
    case "beach":
      coast(evening);
      if (detail === "cold") {
        r("#5c3f6b", 118, 104, 23, 9);
        r("#cdb8f0", 119, 104, 20, 6);
        r("#fff6ec", 121, 105, 6, 1);
        r("#bde8d4", 130, 102, 10, 4);
      }
      break;
    case "sunset":
      coast(true);
      break;
    case "karaoke": {
      if (layout === 2) {
        ctx.translate(-24, -24);
        ctx.scale(1.2, 1.2);
      }
      r("#40354f", 0, 0, 160, 120);
      r("#6e4568", 9, 8, 142, 67);
      for (let x = 12; x < 150; x += 8) r("#553a5d", x, 8, 3, 66);
      r("#282e47", 45 + layout * 9, 20, 56, 33);
      r("#8b82ad", 49 + layout * 9, 24, 48, 24);
      text("SING ALONG", 52 + layout * 9, 36, cream);
      r("#d3b9cf", 54 + layout * 9, 41, 32, 2);
      r("#eee0e3", 54 + layout * 9, 46, 5 + pick(28), 1);
      for (let i = 0; i < 6; i++)
        r("#b3ced0", 51 + layout * 9 + i * 7, 29 - pick(3), 2, 2 + pick(3));
      r("#a26f86", 0, 77, 160, 4);
      r("#3c3545", 0, 81, 160, 39);
      if (layout === 1) {
        r("#33334b", 9, 13, 24, 55);
        oval("#24283e", 13, 19, 16, 16);
        oval("#24283e", 12, 41, 18, 18);
        r("#c595b5", 125, 20, 18, 3);
        r("#c595b5", 132, 13, 3, 19);
      }
      for (let i = 0; i < 5; i++) {
        r(
          ["#c595b5", "#91b4c2", "#a8bd98"][pick(3)],
          10 + i * 31,
          8 + pick(8),
          3,
          3,
        );
        r("#e3bc8f", 22 + i * 29, 14, 2, 2);
      }
      r("#b9a8bc", 111, 48, 2, 34);
      oval("#d8ced4", 107, 40, 10, 14);
      r(ink, 100, 81, 25, 3);
      oval("#282a40", 10, 62, 16, 18);
      r("#282a40", 6, 78, 26, 24);
      oval("#292b40", 133, 67, 15, 17);
      r("#292b40", 128, 83, 28, 20);
      r("#835968", 42, 102, 77, 18);
      r("#b17a88", 40, 100, 81, 5);
      oval(cream, 68, 103, 25, 7);
      for (let i = 0; i < 6; i++)
        r("#d9b977", 70 + i * 3, 100 - (i % 2) * 3, 2, 7);
      r("#b1c7cf", 51, 90, 9, 13);
      r("#d5e2df", 52, 91, 7, 3);
      break;
    }
    case "mic": {
      if (layout === 2) {
        ctx.translate(-29, -12);
        ctx.scale(1.3, 1.3);
      }
      r("#aab2b6", 0, 0, 160, 120);
      for (let i = 0; i < 6; i++) {
        r("#656375", i * 28, 8, 22, 49);
        for (let j = 0; j < 5; j++) r("#515266", i * 28 + 3, 12 + j * 8, 16, 2);
      }
      r("#b3957d", 0, 79, 160, 41);
      r("#e0bea0", 0, 78, 160, 4);
      const mx = 35 + layout * 25;
      r(ink, mx, 45, 3, 51);
      oval(ink, mx - 13, 96, 29, 5);
      r("#aaa5aa", mx - 8, 26, 19, 32);
      for (let i = 0; i < 7; i++) r("#6b6578", mx - 6, 29 + i * 4, 15, 1);
      r("#cdbbc5", mx - 12, 56, 4, 7);
      r("#cdbbc5", mx + 11, 48, 4, 14);
      r("#cdbbc5", mx - 9, 62, 21, 3);
      if (layout === 1) {
        oval(ink, mx - 22, 35, 21, 28);
        oval("#6b6578", mx - 19, 38, 15, 22);
        r(ink, mx - 12, 62, 2, 22);
      }
      r(ink, 101, 51, 44, 32);
      r("#91adab", 105, 55, 36, 23);
      r("#4f727d", 108, 61, 30, 2);
      for (let i = 0; i < 12; i++)
        r("#d0ded0", 108 + i * 2, 66 - pick(4), 1, 3 + pick(8));
      r("#7e7a8b", 97, 83, 52, 5);
      oval(ink, 12, 76, 23, 18);
      oval("#b3957d", 16, 79, 15, 14);
      r("#b3957d", 14, 88, 20, 6);
      r(ink, 12, 84, 4, 13);
      r(ink, 30, 84, 4, 13);
      for (let x = 40; x < 98; x++)
        r(ink, x, 106 + Math.round(Math.sin(x / 8) * 3), 1, 1);
      // Rack LEDs and meter are ordinary equipment detail, never clue markers.
      r(ink, 12, 20, 24, 24);
      for (let i = 0; i < 3; i++) {
        r("#aab2b6", 14, 23 + i * 6, 20, 1);
        r(detail === "lights" ? "#bde8d4" : "#677f79", 29, 25 + i * 6, 2, 2);
      }
      if (detail === "check") {
        r(cream, 51, 90, 29, 11);
        for (let i = 0; i < 3; i++) r("#b79487", 54, 93 + i * 2, 18 - i * 3, 1);
      }
      r("#fff6ec", mx - 7, 27, 2, 22);
      r("#e7dfcb", 121, 96, 23, 17);
      r("#b79487", 125, 100, 16, 1);
      break;
    }
    case "food": {
      r(warm ? "#c9b89c" : "#98aaa3", 0, 0, 160, 120);
      for (let y = 0; y < 120; y += 9) r("#e3d5bc", 0, y, 160, 1);
      r("#dfc6b0", 26, 13, 105, 97);
      oval("#ae9f91", 34, 26, 91, 71);
      oval(cream, 33, 23, 91, 71);
      oval("#c1ad8b", 43, 33, 71, 51);
      if (layout === 0) {
        oval("#bd905f", 47, 36, 63, 44);
        for (let i = 0; i < 14; i++) {
          const x = 56 + pick(40),
            y = 45 + pick(23);
          r(i % 3 ? "#72915e" : "#e6b678", x, y, 4, 3);
        }
      } else if (layout === 1) {
        oval("#d2b27b", 47, 36, 63, 44);
        for (let i = 0; i < 12; i++) {
          const y = 43 + i * 2;
          r("#e8cb8e", 52 + pick(8), y, 38 + pick(9), 1);
        }
        for (let i = 0; i < 8; i++)
          r("#9f6852", 53 + pick(45), 45 + pick(22), 6, 4);
      } else {
        oval("#9da574", 47, 36, 63, 44);
        for (let i = 0; i < 20; i++) {
          const x = 51 + pick(48),
            y = 43 + pick(28);
          oval(i % 3 ? "#758b61" : "#c9876e", x, y, 7, 5);
        }
      }
      // Glazed plate rim, cutlery glints and clustered herbs describe materials.
      r("#fff6ec", 54, 29, 33, 1);
      r("#e8dfce", 100, 75, 8, 2);
      for (let i = 0; i < 5; i++) {
        r("#99b6a4", 61 + i * 7, 48 + (i % 3) * 8, 3, 1);
        r("#ffe7a3", 60 + i * 7, 46 + (i % 3) * 8, 2, 1);
      }
      r("#7d716a", 15, 29, 3, 62);
      r("#fff6ec", 15, 42, 1, 35);
      for (let i = 0; i < 3; i++) r("#7d716a", 12 + i * 3, 24, 1, 15);
      r("#7d716a", 139, 34, 3, 59);
      oval("#8e837c", 134, 22, 13, 21);
      oval("#b18558", 108, 88, 26, 17);
      oval("#e5c99b", 111, 90, 20, 12);
      r("#f2ead7", 15, 96, 19, 17);
      break;
    }
    case "cat": {
      apartment();
      const x = detail === "plans" ? 53 : 89,
        y = detail === "plans" ? 66 : 50;
      oval("#677f79", x + 3, y + 23, 48, 7);
      oval("#8d8992", x + 7, y + 5, 38, 23);
      r("#716f7c", x + 39, y - 3, 5, 24);
      r("#716f7c", x + 42, y - 7, 9, 5);
      r("#9c98a0", x, y - 12, 26, 24);
      r("#9c98a0", x, y - 19, 7, 11);
      r("#9c98a0", x + 19, y - 19, 7, 11);
      r("#d1acaf", x + 2, y - 16, 3, 5);
      r("#d1acaf", x + 21, y - 16, 3, 5);
      r("#ece6dd", x + 10, y + 8, 13, 16);
      r("#c9c3c1", x + 3, y + 24, 12, 3);
      r(ink, x + 5, y - 5, 3, 2);
      r(ink, x + 19, y - 5, 3, 2);
      r("#d6a7ae", x + 12, y + 1, 3, 2);
      for (let i = 0; i < 3; i++) r("#6e6d78", x + 8 + i * 6, y - 12, 2, 4);
      if (layout === 1) {
        r("#9c98a0", x + 4, y - 5, 4, 3);
        r("#9c98a0", x + 18, y - 5, 4, 3);
        r(ink, x + 5, y - 4, 3, 1);
        r(ink, x + 19, y - 4, 3, 1);
      }
      r("#bde8d4", x + 5, y - 5, 2, 1);
      r("#bde8d4", x + 19, y - 5, 2, 1);
      for (let i = 0; i < 2; i++) {
        r(cream, x - 5, y + 1 + i * 3, 8, 1);
        r(cream, x + 25, y + 1 + i * 3, 8, 1);
      }
      for (let i = 0; i < 3; i++) r("#716f7c", x + 29 + i * 5, y + 8, 2, 10);
      if (detail === "fed") {
        oval("#897465", 16, 109, 24, 5);
        oval("#bde8d4", 16, 105, 24, 6);
        oval("#677f79", 19, 105, 18, 3);
      }
      if (detail === "plans") {
        r(cream, 42, 87, 38, 5);
        r("#cdb8f0", 46, 88, 29, 1);
      }
      break;
    }
    case "group": {
      r("#bdcfca", 0, 0, 160, 120);
      r("#90a495", 0, 58, 160, 62);
      if (layout === 1) {
        r("#a6b5b0", 0, 23, 160, 44);
        r("#c9d1bd", 0, 52, 160, 12);
        for (let x = 7; x < 160; x += 33) {
          r("#777f82", x, 28, 23, 18);
          r("#d6d6bc", x + 2, 30, 18, 13);
        }
      } else
        for (let i = 0; i < 4; i++) {
          r("#7b7968", 9 + i * 47, 10, 4, 60);
          oval("#7e9c82", -8 + i * 47, -4, 41, 48);
        }
      r("#d3c3a4", 0, 95, 160, 25);
      r("#8d7f73", 0, 88, 160, 4);
      person(seed + " guest-left", 6 + layout * 3, 46, 1.12);
      person("Wren", 56, 39 + layout, 1.35);
      person(seed + " guest-right", 111 - layout * 3, 48, 1.1);
      r("#d5d1bb", 0, 115, 160, 5);
      break;
    }
    case "screenshot": {
      r("#f3eee7", 0, 0, 160, 120);
      r("#5e647d", 0, 0, 160, 10);
      text("bramble  /  saved screen", 5, 7, cream, 5);
      r("#dfd8e3", 0, 10, 160, 15);
      r("#faf7f1", 7, 14, 145, 7);
      text("local / " + variant, 12, 20, ink, 5);
      const heading: Record<string, string> = {
        recipe: "PANTRY BREAD",
        bus: "NEXT DEPARTURES",
        weather: "PORTLAND WEATHER",
        timer: "KITCHEN TIMER",
        library: "YOUR LIBRARY",
        shopping: "GROCERIES",
        map: "WALKING ROUTE",
        music: "AFTERNOON PLAYLIST",
        layout: "UNTITLED LAYOUT",
      };
      text(heading[variant] || "SAVED PAGE", 10, 38, ink, 7);
      if (variant === "weather") {
        oval("#b1bdcb", 19, 49, 48, 23);
        r("#b1bdcb", 12, 62, 61, 10);
        for (let i = 0; i < 5; i++) r("#7494b0", 19 + i * 11, 77, 2, 8);
        text("52 F", 91, 66, ink, 13);
        text("RAIN", 95, 80);
        for (let i = 0; i < 5; i++) r("#c4d0d5", 12 + i * 29, 100, 23, 9);
      } else if (variant === "map") {
        r("#d5dccd", 8, 44, 144, 68);
        r("#b0cad1", 103, 44, 18, 68);
        for (let x = 15; x < 152; x += 23) r(cream, x, 44, 3, 68);
        for (let y = 50; y < 112; y += 17) r(cream, 8, y, 144, 3);
        r("#af7896", 39, 61, 48, 3);
        r("#af7896", 84, 61, 3, 35);
        oval(ink, 35, 58, 8, 8);
        oval(ink, 81, 93, 8, 8);
      } else if (variant === "timer") {
        oval("#d4c6da", 50, 44, 60, 60);
        oval("#f3eee7", 54, 48, 52, 52);
        text("24:00", 58, 80, ink, 13);
        text("PAUSED", 62, 94);
      } else if (variant === "layout") {
        r("#d7d4db", 9, 44, 27, 65);
        r("#b8cbd0", 43, 44, 108, 25);
        r("#d6c1c6", 43, 75, 50, 34);
        r("#b6c5ad", 99, 75, 52, 34);
        for (let i = 0; i < 5; i++) r("#898398", 13, 51 + i * 10, 18, 2);
      } else {
        const lines: Record<string, string[]> = {
          recipe: [
            "flour   500 g",
            "water   350 ml",
            "yeast     1 tsp",
            "salt      2 tsp",
            "rest, fold, bake",
          ],
          bus: [
            "14   in 6 min",
            "15   in 12 min",
            "NEXT STOP",
            "Hawthorne",
            "save for offline",
          ],
          library: [
            "2 books on loan",
            "Gardening basics",
            "Return by Friday",
            "1 hold ready",
            "RENEW LOAN",
          ],
          shopping: [
            "[ ] bread",
            "[ ] oat milk",
            "[x] lemons",
            "[ ] dish soap",
            "[ ] batteries",
          ],
          music: [
            "01  Window Seat",
            "02  Long Way Home",
            "03  Slow Morning",
            "04  Side Streets",
            "PLAY  /  42 MIN",
          ],
        };
        (lines[variant] || lines.shopping).forEach((line, i) => {
          r(i % 2 ? "#e6e2e6" : "#eae5db", 9, 45 + i * 13, 141, 11);
          text(line, 15, 53 + i * 13);
        });
      }
      r("#d1c8d5", 0, 115, 160, 5);
      break;
    }
  }
  ctx.restore();
  if (
    !["screenshot", "night", "sunset", "jetty", "beach", "karaoke"].includes(
      scene,
    )
  ) {
    ctx.save();
    if (evening) {
      ctx.fillStyle = "#2a1b3340";
      ctx.fillRect(0, 0, 160, 120);
    } else if (recurringRoom) {
      // Soft window light is time-dependent; outlines and cat markings stay intact.
      ctx.fillStyle = hour < 12 ? "#ffe7a31a" : "#fff6ec10";
      for (let y = 57; y < 120; y++) {
        const k = (y - 57) / 63;
        r(ctx.fillStyle, 16 + k * 27, y, 36 + k * (hour < 12 ? 48 : 15), 1);
      }
    }
    ctx.restore();
  }
  return true;
}
