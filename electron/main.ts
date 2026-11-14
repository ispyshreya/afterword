import { app, BrowserWindow, clipboard, ipcMain, session } from "electron";
import { join } from "node:path";
import { homedir } from "node:os";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { decodeSave } from "../src/engine/state/saves";
import { navigationRules } from "./navigation";
import { createCrashLog } from "./crashLog";
import { renameWithRetry } from "./atomicRename";
let win: BrowserWindow;
let quitting = false;
const saveQueues = new Map<string, Promise<unknown>>();
const rules = navigationRules({
  appDir: join(__dirname, "../dist"),
  devServer:
    !app.isPackaged && process.env.VITE_DEV_SERVER_URL
      ? process.env.VITE_DEV_SERVER_URL
      : undefined,
});
if (process.env.AFTERWORD_TEST_PROFILE)
  app.setPath("userData", process.env.AFTERWORD_TEST_PROFILE);
const root = () => join(app.getPath("userData"), "saves");
// Local-only error log in userData/logs (see crashLog.ts). Never sent anywhere.
const crashLog = createCrashLog({
  dir: () => join(app.getPath("userData"), "logs"),
  version: app.getVersion(),
  home: homedir(),
});
const logError = (source: string, error: unknown) =>
  crashLog.write({
    level: "error",
    source,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
process.on("uncaughtException", (error) => void logError("main", error));
process.on("unhandledRejection", (reason) =>
  void logError("main (promise)", reason),
);
app.on("child-process-gone", (_, details) => {
  if (details.reason !== "clean-exit")
    void logError(
      `process: ${details.type}`,
      `${details.reason} (exit code ${details.exitCode})`,
    );
});
const allowed = (key: unknown) =>
  typeof key === "string" &&
  /^(autosave|chapter5|select|select5|slot[1-3]|settings|playtest)$/.test(key);
function validate(data: unknown, key: string) {
  // Settings and the opt-in playtest log (numbers and ids only) are plain
  // objects; the renderer reads both tolerantly.
  if (key === "settings" || key === "playtest") {
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Error("Unreadable " + key);
    return data;
  }
  decodeSave(data);
  return data;
}
async function read(key: string) {
  try {
    return validate(
      JSON.parse(await readFile(join(root(), key + ".json"), "utf8")),
      key,
    );
  } catch {
    try {
      return {
        ...(validate(
          JSON.parse(
            await readFile(join(root(), key + ".previous.json"), "utf8"),
          ),
          key,
        ) as object),
        recovered: true,
      };
    } catch {
      return null;
    }
  }
}
app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1280,
    minHeight: 720,
    show: false,
    backgroundColor: "#1a1424",
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.setMenu(null);
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("render-process-gone", (_, details) =>
    void logError(
      "renderer process",
      `${details.reason} (exit code ${details.exitCode})`,
    ),
  );
  win.on("unresponsive", () =>
    void crashLog.write({
      level: "warning",
      source: "window",
      message: "The game window stopped responding.",
    }),
  );
  // Only the game's own page may ever be shown. Dropped files, links and
  // redirects are refused.
  const guard = (event: { preventDefault: () => void }, url: string) => {
    if (!rules.canNavigate(url)) event.preventDefault();
  };
  win.webContents.on("will-navigate", guard);
  win.webContents.on("will-redirect", guard);
  win.webContents.on("will-frame-navigate", (event) => {
    if (!rules.canNavigate(event.url)) event.preventDefault();
  });
  session.defaultSession.webRequest.onBeforeRequest((details, callback) =>
    callback({
      cancel: !rules.canLoad(details.url),
    }),
  );
  win.on("close", (event) => {
    if (!quitting) {
      event.preventDefault();
      win.webContents.send("request-quit");
      win.webContents
        .executeJavaScript("window.dispatchEvent(new Event('afterword-quit'))")
        .catch(() => {});
    }
  });
  // The opt-in playtest log counts active play only: tell the page when the
  // window is minimized or hidden and when it is back. A DOM event, like
  // the quit request above; nothing new for the page to call.
  const tellPage = (name: string) =>
    void win.webContents
      .executeJavaScript(`window.dispatchEvent(new Event("${name}"))`)
      .catch(() => {});
  win.on("minimize", () => tellPage("afterword-away"));
  win.on("hide", () => tellPage("afterword-away"));
  win.on("restore", () => tellPage("afterword-back"));
  win.on("show", () => tellPage("afterword-back"));
  win.webContents.on("before-input-event", (event, input) => {
    if (input.key === "F11" && input.type === "keyDown") {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });
  ipcMain.handle("save", async (_, json: string) => {
    const data = JSON.parse(json);
    if (!allowed(data.key)) throw new Error("Invalid save slot");
    const previous = saveQueues.get(data.key) || Promise.resolve();
    const task = previous
      .catch(() => {})
      .then(async () => {
        await mkdir(root(), { recursive: true });
        const path = join(root(), data.key + ".json");
        try {
          validate(JSON.parse(await readFile(path, "utf8")), data.key);
          await copyFile(path, join(root(), data.key + ".previous.json"));
        } catch {}
        await writeFile(path + ".tmp", JSON.stringify(data.value), "utf8");
        await renameWithRetry(path + ".tmp", path);
        return true;
      });
    saveQueues.set(data.key, task);
    return task;
  });
  ipcMain.handle("load", async () => {
    await mkdir(root(), { recursive: true });
    const result: Record<string, unknown> = {};
    for (const key of [
      "autosave",
      "chapter5",
      "select",
      "select5",
      "slot1",
      "slot2",
      "slot3",
      "settings",
      "playtest",
    ])
      result[key] = await read(key);
    return result;
  });
  ipcMain.handle("quit", () => {
    quitting = true;
    app.quit();
  });
  ipcMain.handle("fullscreen", (_, value: boolean) =>
    win.setFullScreen(!!value),
  );
  ipcMain.handle("log-error", (_, entry: unknown) =>
    crashLog.fromRenderer(entry),
  );
  // Copies every kept log to the clipboard (left alone when nothing was
  // logged). Returns the number of characters copied.
  ipcMain.handle("copy-log", async () => {
    const text = await crashLog.read();
    if (text) clipboard.writeText(text);
    return { length: text.length };
  });
  ipcMain.handle("version", () => ({
    version: app.getVersion(),
    debug: !app.isPackaged || process.argv.includes("--debug"),
    capture: process.argv.includes("--capture"),
  }));
  if (!app.isPackaged && process.env.VITE_DEV_SERVER_URL)
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  else win.loadFile(join(__dirname, "../dist/index.html"));
});
app.on("window-all-closed", () => app.quit());
