import { _electron as electron } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { passBoot } from "./boot";
import { captureDir } from "./capture-dirs";
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const out = captureDir("build");
  await mkdir(out, { recursive: true });
  const profile = await mkdtemp(join(tmpdir(), "afterword-layout-"));
  const app = await electron.launch({
    executablePath: resolve("release/win-unpacked/Afterword.exe"),
    args: [],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  try {
    const page = await app.firstWindow(),
      errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page
      .getByRole("button", { name: "New assignment", exact: true })
      .click();
    await page
      .getByRole("button", { name: "I’m ready →", exact: true })
      .click();
    await passBoot(page);
    async function close() {
      while (await page.locator(".os-window").count()) {
        const n = await page.locator(".os-window").count();
        await page
          .locator('.os-window.active .window-controls button[title="Close"]')
          .last()
          .click();
        await page.waitForFunction(
          (n) => document.querySelectorAll(".os-window").length < n,
          n,
        );
      }
    }
    await close();
    const dimensions = [];
    for (const [width, height] of [
      [1280, 720],
      [2560, 1440],
    ]) {
      await app.evaluate(
        ({ BrowserWindow }, { width, height }) =>
          BrowserWindow.getAllWindows()[0].setContentSize(width, height),
        { width, height },
      );
      await page.waitForTimeout(400);
      const d = await page.locator(".stage").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          width: r.width,
          height: r.height,
          left: r.left,
          top: r.top,
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
        };
      });
      if (
        d.left < -0.5 ||
        d.top < -0.5 ||
        Math.abs(d.width / d.height - 1280 / 720) > 0.01
      )
        throw new Error("Logical stage does not fit " + JSON.stringify(d));
      dimensions.push(d);
      await page.screenshot({ path: join(out, `desktop-${width}.png`) });
    }
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].setContentSize(1280, 720),
    );
    await page.locator(".taskbar .start").click();
    await page
      .locator(".start-menu")
      .getByRole("button", { name: "Settings", exact: true })
      .click();
    await page
      .getByRole("combobox")
      .filter({ has: page.locator("option", { hasText: "130" }) })
      .selectOption("130");
    await page
      .getByRole("checkbox", { name: "Reduce motion", exact: true })
      .check();
    await page
      .getByRole("checkbox", {
        name: "Reduce flashing & glitch effects",
        exact: true,
      })
      .check();
    await close();
    for (const name of [
      "My Files",
      "Postbox",
      "Relay",
      "Snapshots",
      "Waveline",
      "Notes",
      "Driftwood",
      "Notebook",
    ]) {
      await page.locator(".taskbar .start").click();
      await page
        .locator(".start-menu")
        .getByRole("button", { name, exact: true })
        .click();
    }
    if ((await page.locator(".os-window").count()) !== 8)
      throw new Error("Eight apps did not remain open");
    const header = await page
      .locator(".os-window.active .titlebar")
      .boundingBox();
    if (!header) throw new Error("No drag target");
    await page.mouse.move(header.x + 100, header.y + 12);
    await page.mouse.down();
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(
        header.x + 100 + Math.sin(i * 0.15) * 80,
        header.y + 12 + Math.sin(i * 0.1) * 20,
      );
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.screenshot({ path: join(out, "eight-windows-130-text.png") });
    const version = await page.evaluate(() => window.afterword!.getVersion());
    if (version.debug)
      throw new Error("Production debug controls are enabled without --debug");
    await page.keyboard.press("Control+Shift+D");
    if (await page.locator(".debug-panel").count())
      throw new Error("Production debug panel opened");
    if (errors.length) throw new Error(errors.join("\n"));
    await writeFile(
      join(out, "layout-report.json"),
      JSON.stringify(
        {
          dimensions,
          eightWindows: true,
          textSize: 130,
          productionDebugHidden: true,
          rendererErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log(
      "PASS: packaged Windows app, both display sizes, 8 windows, text 130%, production debug hidden.",
    );
  } finally {
    await app.evaluate(({ app }) => app.exit());
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
