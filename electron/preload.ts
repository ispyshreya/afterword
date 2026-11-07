import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("afterword", {
  save: (json: string) => ipcRenderer.invoke("save", json),
  load: () => ipcRenderer.invoke("load"),
  quit: () => ipcRenderer.invoke("quit"),
  setFullscreen: (value: boolean) => ipcRenderer.invoke("fullscreen", value),
  getVersion: () => ipcRenderer.invoke("version"),
  logError: (entry: {
    level?: "error" | "warning";
    source: string;
    message: string;
    stack?: string;
  }) => ipcRenderer.invoke("log-error", entry),
  copyLog: () => ipcRenderer.invoke("copy-log"),
});
