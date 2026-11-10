import { _electron as electron, ElectronApplication } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { verifyGameEnvironment } from "./verify-environment-ui";
import { captureDir } from "./capture-dirs";
import { verifyWipeViews } from "./verify-wipe-views";

// Captures and the metrics file go to the scratch folder by default;
// AFTERWORD_ENVIRONMENT_SCREENSHOTS sends all of them (contact sheets
// included) to one folder you name (see capture-dirs.ts).
const privateDir = captureDir("environment");
const contactDir = captureDir("environmentContact");
async function run() {
  const [{ createServer }, { default: react }] = await Promise.all([
    import("vite"),
    import("@vitejs/plugin-react"),
  ]);
  delete process.env.ELECTRON_RUN_AS_NODE;
  await mkdir(privateDir, { recursive: true });
  await mkdir(contactDir, { recursive: true });
  const server = await createServer({
    configFile: false,
    plugins: [react()],
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0 },
    cacheDir: join(privateDir, ".vite"),
  });
  server.middlewares.use("/__environment", (_req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end("<!doctype html><html><body></body></html>");
  });
  let app: ElectronApplication | undefined;
  try {
    await server.listen();
    const address = server.httpServer!.address();
    if (!address || typeof address === "string")
      throw new Error("No local preview port");
    const helper = join(
      await mkdtemp(join(tmpdir(), "afterword-art-")),
      "main.cjs",
    );
    await writeFile(
      helper,
      `const {app,BrowserWindow}=require('electron'); app.whenReady().then(()=>{const w=new BrowserWindow({width:1280,height:960,show:false,webPreferences:{backgroundThrottling:false}});w.loadURL(process.env.AFTERWORD_VISUAL_URL)});app.on('window-all-closed',()=>app.quit());`,
    );
    app = await electron.launch({
      args: [helper],
      env: {
        ...process.env,
        AFTERWORD_VISUAL_URL: `http://127.0.0.1:${address.port}/__environment`,
      } as Record<string, string>,
    });
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.waitForLoadState("domcontentloaded");
    const modulePath = "/scripts/environment-preview.ts";
    for (let i = 0; i < 6; i++) {
      const sheet = await page.evaluate(
        async ({ modulePath, i }) => (await import(modulePath)).contactSheet(i),
        { modulePath, i },
      );
      await writeFile(
        join(contactDir, `session-7-contact-${i + 1}.png`),
        Buffer.from(sheet.image.split(",")[1], "base64"),
      );
      console.log(
        `PASS contact sheet ${i + 1}: ${sheet.count} ordinary images`,
      );
    }
    const metrics = await page.evaluate(
      async (path) => (await import(path)).inspectArtwork(),
      modulePath,
    );
    const performance = await page.evaluate(
      async (path) => (await import(path)).benchmarkGallery(),
      modulePath,
    );
    await writeFile(
      join(privateDir, "visual-metrics.json"),
      JSON.stringify({ metrics, performance, errors }, null, 2),
    );
    // Every ordinary photograph kept after the content cut paints uniquely.
    const ordinaryCount = metrics.pixelHashes.length;
    if (ordinaryCount < 10 || metrics.uniqueImages !== ordinaryCount)
      throw new Error("Duplicate ordinary rendered photographs");
    if (
      performance.coldPaints !== ordinaryCount ||
      performance.warmPaints !== 0 ||
      performance.updatePaints !== 0 ||
      performance.cachedCanvases > performance.cacheLimit
    )
      throw new Error("Gallery cache regression");
    if (errors.length)
      throw new Error("Preview renderer errors; inspect private log");
    console.log(
      `PASS ${ordinaryCount} unique rendered photographs and deterministic cache reuse`,
    );
    console.log(
      JSON.stringify({
        photographs: metrics.photographs,
        uniqueCaptions: metrics.uniqueCaptions,
        calendarEvents: metrics.calendarEvents,
        uniqueCalendarTitles: metrics.uniqueCalendarTitles,
        performance,
      }),
    );
  } finally {
    if (app) await app.close();
    await server.close();
  }
}
run()
  .then(verifyGameEnvironment)
  .then(verifyWipeViews)
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
