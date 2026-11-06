const { _electron: electron } = require("@playwright/test");
(async () => {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({ args: ["."], env: { ...process.env } });
  const page = await app.firstWindow();
  await page.waitForSelector("main");
  console.log("Electron renderer loaded:", await page.title());
  console.log(
    "Preload:",
    await page.evaluate(async () => await window.afterword.getVersion()),
  );
  await page.screenshot({ path: "build/smoke.png" });
  await app.evaluate(({ app }) => app.exit());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
