// Quick launch check of the built app: renderer loads and preload answers.
// The capture goes to the scratch folder by default (see capture-dirs.ts).
import { _electron as electron } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { captureDir } from "./capture-dirs";

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const out = captureDir("build");
  await mkdir(out, { recursive: true });
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env } as Record<string, string>,
  });
  const page = await app.firstWindow();
  await page.waitForSelector("main");
  console.log("Electron renderer loaded:", await page.title());
  console.log(
    "Preload:",
    await page.evaluate(async () => await window.afterword!.getVersion()),
  );
  await page.screenshot({ path: join(out, "smoke.png") });
  await app.evaluate(({ app }) => app.exit());
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
