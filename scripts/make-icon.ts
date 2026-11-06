import { PNG } from "pngjs";
import pngToIco from "png-to-ico";
import { mkdir, writeFile } from "node:fs/promises";
async function main() {
  await mkdir("build", { recursive: true });
  const buffers = [16, 32, 48, 256].map((size) => {
    const png = new PNG({ width: size, height: size });
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const X = (x / size) * 24,
          Y = (y / size) * 24;
        const ghost =
          (X - 10) ** 2 + (Y - 10) ** 2 < 55 ||
          (X > 3 && X < 17 && Y > 9 && Y < 19);
        let c = ghost ? [255, 250, 243, 255] : [0, 0, 0, 0];
        if (
          ghost &&
          ((X > 6 && X < 8) || (X > 12 && X < 14)) &&
          Y > 8 &&
          Y < 11
        )
          c = [59, 46, 74, 255];
        if (X > 16 && X < 22 && Y > 12 && Y < 20) c = [255, 216, 112, 255];
        if (
          ghost &&
          Y > 12 &&
          Y < 14 &&
          ((X > 4 && X < 7) || (X > 13 && X < 16))
        )
          c = [247, 198, 208, 255];
        png.data.set(c, (y * size + x) * 4);
      }
    return PNG.sync.write(png);
  });
  await writeFile("build/icon.png", buffers[3]);
  await writeFile("build/icon.ico", await pngToIco(buffers));
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
