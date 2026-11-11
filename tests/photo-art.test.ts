import { describe, expect, test } from "vitest";
import { photoTreatment } from "../src/content/media";
import { photos } from "../src/content/photos";
import { paintPhoto } from "../src/engine/procedural/photoPainter";
import { paintScene } from "../src/engine/procedural/Scene";
import {
  paintLantern,
  paintNotebook,
} from "../src/engine/procedural/notebookPainter";
import { content } from "../src/content";
import { photoArt } from "../src/content/media";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById } from "../src/content";
import Snapshots from "../src/apps/Snapshots/Snapshots";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { portraitSpec } from "../src/content/portraits";
import { SCAR_COLOR } from "../src/art-next/portraits";

function draw(scene: string, seed: string, variant: string) {
  const calls: (string | number)[][] = [];
  const ctx = {
    fillStyle: "",
    font: "",
    imageSmoothingEnabled: false,
    fillRect(...rect: number[]) {
      calls.push([this.fillStyle, ...rect]);
    },
    fillText() {},
    save() {},
    restore() {},
    scale() {},
    translate() {},
  };
  expect(
    paintPhoto(
      ctx as unknown as CanvasRenderingContext2D,
      scene,
      seed,
      variant,
    ),
  ).toBe(true);
  return calls;
}

describe("camera roll art direction", () => {
  test("every listed photograph paints without the legacy lock-shaped overlay", () => {
    const listed = content.filter((item) => item.app === "Snapshots");
    expect(listed.length).toBeGreaterThan(0);
    for (const item of listed) {
      const strokes: number[][] = [];
      const ctx = new Proxy(
        {},
        {
          get: (_, key) =>
            key === "strokeRect"
              ? (...args: number[]) => strokes.push(args)
              : () => {},
          set: () => true,
        },
      ) as CanvasRenderingContext2D;
      const art = photoArt(item);
      paintScene(ctx, art.scene, art.seed, art.variant);
      expect(strokes).not.toContainEqual([72, 54, 17, 23]);
    }
  });
  test("paper variants retain the same complete pen drawing on an integer grid", () => {
    function record(paint: (ctx: CanvasRenderingContext2D) => void) {
      const calls: number[][] = [];
      paint({
        fillRect: (...args: number[]) => calls.push(args),
      } as unknown as CanvasRenderingContext2D);
      return calls;
    }
    const shape = record((ctx) => paintLantern(ctx, 0, 0));
    for (const margin of [false, true]) {
      const page = record((ctx) => paintNotebook(ctx, margin));
      for (const [x, y, w, h] of shape)
        expect(page).toContainEqual([x + (margin ? 103 : 48), y + 43, w, h]);
      expect(page.flat().every(Number.isInteger)).toBe(true);
    }
  });
  test("camera times reach the painter without changing source metadata", () => {
    for (const photo of photos.filter(
      (p) => /^photo_\d+$/.test(p.id) && p.scene !== "screenshot",
    )) {
      const before = JSON.stringify(photo);
      const treatment = photoTreatment(photo);
      expect(Number(treatment?.split(":")[1])).toBe(
        Number(photo.meta?.Time?.split(":")[0]),
      );
      expect(JSON.stringify(photo)).toBe(before);
    }
  });
  test("the recurring room keeps its window, sofa and table across seeds and subjects", () => {
    for (const scene of ["apartment", "cat"])
      for (const seed of ["camera-a", "camera-b"]) {
        const calls = draw(scene, seed, "photo:14:quiet");
        expect(calls).toContainEqual(["#a8c6ce", 16, 12, 36, 45]);
        expect(calls).toContainEqual(["#7c8c88", 65, 56, 72, 35]);
        expect(calls).toContainEqual(["#aa7f67", 49, 92, 36, 6]);
      }
  });
  test("caption details and night light change the image while retaining scene geometry", () => {
    expect(draw("apartment", "camera", "photo:9:laundry")).not.toEqual(
      draw("apartment", "camera", "photo:9:quiet"),
    );
    expect(draw("mic", "camera", "photo:14:check")).not.toEqual(
      draw("mic", "camera", "photo:14:lights"),
    );
    const night = draw("apartment", "camera", "photo:22:quiet");
    expect(night).toContainEqual(["#5c3f6b", 16, 12, 36, 45]);
    expect(night).toContainEqual(["#2a1b3340", 0, 0, 160, 120]);
  });
  test("coastal photographs share the tower, with dusk lanterns in the archive treatment", () => {
    for (const scene of ["beach", "jetty", "sunset"]) {
      expect(draw(scene, "coast", "photo:14:quiet")).toContainEqual([
        "#5c3f6b",
        21,
        27,
        5,
        17,
      ]);
    }
    expect(draw("jetty", "coast", "photo:20:lantern")).not.toEqual(
      draw("jetty", "coast", "photo:14:quiet"),
    );
  });

  test("an album photo is only its picture and caption, with nothing laid over it", () => {
    useGame.setState({
      ...chapterStartState(4, initialData()),
      started: true,
    });
    Object.assign(useGame.getInitialState(), useGame.getState());
    const html = renderToStaticMarkup(createElement(Snapshots));
    const tiles = [
      ...html.matchAll(/<button class="photo-open"[^>]*>(.*?)<\/button>/g),
    ];
    expect(tiles.length).toBeGreaterThan(0);
    for (const [, inner] of tiles)
      expect(inner).toMatch(
        /^<canvas class="scene"[^>]*><\/canvas><span>[^<]*<\/span>$/,
      );
    // The notebook scan is one of them, painted as the notebook drawing.
    expect(photoArt(contentById.E_DOODLE_2009).scene).toBe("doodle");
  });
  test("printed and filed pictures are shown at an integer scale", () => {
    const router = readFileSync("src/apps/AppRouter.tsx", "utf8");
    const at = router.indexOf('className="reader-illustration"');
    const width = Number(/width=\{(\d+)\}/.exec(router.slice(at))![1]);
    expect(width % 160).toBe(0);
    expect(width).toBeGreaterThanOrEqual(320);
  });
  test("the brow scar reads against the shared face's skin", () => {
    const skin = portraitSpec("Tess").skin!;
    expect(portraitSpec("CallieAged").skin).toBe(skin);
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      const c = (v: number) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return (
        0.2126 * c(n >> 16) + 0.7152 * c((n >> 8) & 255) + 0.0722 * c(n & 255)
      );
    };
    const [a, b] = [lum(SCAR_COLOR), lum(skin)].sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(2);
  });
  test("the doorbell visitor wears the handover watch on a visible wrist", () => {
    const hearth = readFileSync("src/apps/HearthHome/HearthHome.tsx", "utf8");
    expect(hearth).toMatch(
      /className="hooded-arm">\s*<span className="watch-dial" \/>/,
    );
    const css = readFileSync("src/styles/global.css", "utf8");
    const rule = (sel: string) =>
      new RegExp(`${sel.replace(".", "\\.")} \\{([^}]*)\\}`).exec(css)![1];
    // The dial is large enough to show its hand, and its band is steel.
    expect(
      Number(/width: (\d+)px/.exec(rule(".watch-dial"))![1]),
    ).toBeGreaterThanOrEqual(12);
    expect(rule(".hooded-arm:before")).toMatch(/#c8ccd1/);
    expect(rule(".watch-dial:after")).toMatch(/border-left/);
  });
});
