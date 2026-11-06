import { test, expect } from "vitest";
import {
  generateOutro,
  stft,
  isLit,
} from "../src/engine/procedural/spectrogram";
test("real STFT resolves the seven high frequency rows of REYES above background", () => {
  const samples = generateOutro();
  expect(samples.length).toBe(48000 * 40);
  const frames = stft(samples, 20, 27.25);
  let lit = 0,
    dark = 0,
    nlit = 0,
    ndark = 0;
  frames.forEach((frame, i) => {
    const col = Math.floor(((i * 512) / 48000 + 0.02133) / 0.25);
    for (let row = 0; row < 7; row++) {
      const bin = Math.round(((17000 - row * 500) * 2048) / 48000);
      const power = frame[bin] ** 2;
      if (isLit(col, row)) {
        lit += power;
        nlit++;
      } else {
        dark += power;
        ndark++;
      }
    }
  });
  expect(lit / nlit).toBeGreaterThan((10 * dark) / ndark);
});
