import { chromium } from "@playwright/test";
import { spawn, execFileSync } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { captureDir } from "./capture-dirs";
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const out = captureDir("build");
  await mkdir(out, { recursive: true });
  const profile = await mkdtemp(join(tmpdir(), "afterword-portable-"));
  const child = spawn(
    resolve("release/Afterword-1.0.0-portable.exe"),
    ["--remote-debugging-port=9347"],
    {
      env: { ...process.env, AFTERWORD_TEST_PROFILE: profile },
      stdio: "ignore",
      windowsHide: true,
    },
  );
  let browser;
  try {
    for (let i = 0; i < 45; i++) {
      try {
        browser = await chromium.connectOverCDP("http://127.0.0.1:9347");
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
    if (!browser)
      throw new Error("Portable launcher did not expose its game window");
    const context = browser.contexts()[0];
    let page = context.pages().find((p) => !p.url().startsWith("devtools:"));
    if (!page) page = await context.waitForEvent("page");
    await page
      .getByRole("button", { name: "New assignment", exact: true })
      .waitFor();
    const version = await page.evaluate(() => window.afterword!.getVersion());
    if (version.version !== "1.0.0" || version.debug)
      throw new Error("Unexpected portable version/debug state");
    await page.screenshot({ path: join(out, "portable-launch.png") });
    await writeFile(
      join(out, "portable-report.json"),
      JSON.stringify({ version, launched: true, profile }, null, 2),
    );
    await page.evaluate(() => window.afterword!.quit()).catch(() => {});
    console.log("PASS: portable EXE extracts and launches the offline game.");
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (child.pid && child.exitCode === null) {
      try {
        execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
          stdio: "ignore",
        });
      } catch {}
    }
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
