import { app, BrowserWindow, ipcMain, session } from "electron";
import { join } from "node:path";
import { mkdir, readFile, writeFile, rename, copyFile } from "node:fs/promises";
import { decodeSave } from "../src/engine/state/saves";
let win: BrowserWindow;
let quitting = false;
const saveQueues = new Map<string, Promise<unknown>>();
function allowResource(url: string) {
  if (url.startsWith("file:") || url.startsWith("devtools:")) return true;
  if (app.isPackaged || !process.env.VITE_DEV_SERVER_URL) return false;
  try {
    const target = new URL(url);
    if (target.protocol === "ws:") target.protocol = "http:";
    return target.origin === new URL(process.env.VITE_DEV_SERVER_URL).origin;
  } catch {
    return false;
  }
}
if (process.env.AFTERWORD_TEST_PROFILE)
  app.setPath("userData", process.env.AFTERWORD_TEST_PROFILE);
const root = () => join(app.getPath("userData"), "saves");
const allowed = (key: unknown) =>
  typeof key === "string" &&
  /^(autosave|chapter5|select|select5|slot[1-3]|settings)$/.test(key);
function validate(data: unknown, key: string) {
  if (key === "settings") {
    if (!data || typeof data !== "object")
      throw new Error("Unreadable settings");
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
  win.webContents.on("will-navigate", (event, url) => {
    if (!allowResource(url)) event.preventDefault();
  });
  session.defaultSession.webRequest.onBeforeRequest((details, callback) =>
    callback({
      cancel: !allowResource(details.url),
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
        await rename(path + ".tmp", path);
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
  ipcMain.handle("version", () => ({
    version: app.getVersion(),
    debug: !app.isPackaged || process.argv.includes("--debug"),
  }));
  if (!app.isPackaged && process.env.VITE_DEV_SERVER_URL)
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  else win.loadFile(join(__dirname, "../dist/index.html"));
});
app.on("window-all-closed", () => app.quit());
