import { _electron as electron } from "@playwright/test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-debug-"));
  const app = await electron.launch({
    executablePath: resolve("release/win-unpacked/Afterword.exe"),
    args: ["--", "--debug"],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  try {
    const page = await app.firstWindow();
    await page
      .getByRole("button", { name: "New assignment", exact: true })
      .waitFor();
    const version = await page.evaluate(() => window.afterword!.getVersion());
    if (!version.debug) throw new Error("--debug was not recognized");
    await page.keyboard.press("Control+Shift+D");
    await page.locator(".debug-panel").waitFor();
    console.log("PASS: --debug enables the production debug panel.");
  } finally {
    await app.evaluate(({ app }) => app.exit());
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
