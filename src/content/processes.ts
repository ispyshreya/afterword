import { canon } from "./canon";
export const processes = [
  {
    name: "bramble_shell.exe",
    pid: 201,
    user: "wren",
    cpu: "0.2%",
    permissions: "desktop",
  },
  {
    name: "hearth_desktop.exe",
    pid: 850,
    user: "wren",
    cpu: "0.0%",
    permissions: "smart home",
  },
  {
    name: "relay_sync.exe",
    pid: 210,
    user: "wren",
    cpu: "0.0%",
    permissions: "messages",
  },
  {
    name: "afterglow_svc",
    pid: 4112,
    user: "SYSTEM",
    cpu: "0.3%",
    permissions: "camera, microphone, keyboard, files, network",
    started: canon.dates.afterglowInstalled,
    endpoint: canon.endpoint,
  },
];
