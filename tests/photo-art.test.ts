import { describe, expect, test } from "vitest";
import { photoTreatment } from "../src/content/media";
import { photos } from "../src/content/photos";
import { paintPhoto } from "../src/engine/procedural/photoPainter";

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
});
