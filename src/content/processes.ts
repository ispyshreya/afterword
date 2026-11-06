import { canon } from "./canon";
import { evidenceById } from "./evidence";
import { ContentItem } from "./types";

// Process & Log Viewer rows. Every row opens a detail sheet in the same
// format, so nothing in the list stands out except what the player reads.
type Row = { label: string; item: ContentItem };

function processItem(
  id: string,
  name: string,
  pid: number,
  user: string,
  cpu: string,
  started: string,
  permissions: string,
  description: string,
): ContentItem {
  return {
    id,
    title: name,
    app: "Processes",
    chapter: 3,
    folder: "Processes",
    date: "2026-02-06",
    body: `${name}\nPID: ${pid}\nUser: ${user}\nCPU: ${cpu}\nStarted ${started}\nPermissions: ${permissions}\nDescription: ${description}`,
  };
}
function networkItem(
  id: string,
  process: string,
  host: string,
  state: string,
  note: string,
): ContentItem {
  return {
    id,
    title: `${process} · Network`,
    app: "Processes",
    chapter: 3,
    folder: "Network",
    date: "2026-02-07",
    body: `Process: ${process}\nRemote host: ${host}\nProtocol: TLS\nConnection: ${state}\n${note}`,
  };
}

const shell = processItem(
    "proc_shell",
    "bramble_shell.exe",
    201,
    "wren",
    "0.2%",
    "Feb 6, 2026 · 8:02 AM",
    "desktop",
    "Bramble OS desktop and taskbar",
  ),
  hearth = processItem(
    "proc_hearth",
    "hearth_desktop.exe",
    850,
    "wren",
    "0.0%",
    "Feb 6, 2026 · 8:02 AM",
    "smart home",
    "HEARTH Home desktop companion",
  ),
  relay = processItem(
    "proc_relay",
    "relay_sync.exe",
    210,
    "wren",
    "0.0%",
    "Feb 6, 2026 · 8:02 AM",
    "messages",
    "Relay phone message sync",
  ),
  updater = processItem(
    "proc_update",
    "bramble_update.exe",
    388,
    "SYSTEM",
    "0.0%",
    "Feb 6, 2026 · 8:02 AM",
    "network, system files",
    "Bramble OS update checker",
  );

export const processRows: Row[] = [
  {
    label: "bramble_shell.exe　201　wren　0.2%",
    item: shell,
  },
  {
    label: "hearth_desktop.exe　850　wren　0.0%",
    item: hearth,
  },
  {
    label: "relay_sync.exe　　　210　wren　0.0%",
    item: relay,
  },
  {
    label: "bramble_update.exe　388　SYSTEM　0.0%",
    item: updater,
  },
  {
    label:
      "afterglow_svc　　　4112　SYSTEM　0.3%　camera, microphone, keyboard, files, network",
    item: evidenceById.E_AFTERGLOW_PROC,
  },
];

export const networkRows: Row[] = [
  {
    label: "relay_sync.exe → sync.relay-msg.com:443",
    item: networkItem(
      "net_relay",
      "relay_sync.exe",
      "sync.relay-msg.com",
      "ESTABLISHED",
      "Last sync: Feb 6, 2026 · 11:58 PM",
    ),
  },
  {
    label: "hearth_desktop.exe → api.hearthhome.com:443",
    item: networkItem(
      "net_hearth",
      "hearth_desktop.exe",
      "api.hearthhome.com",
      "ESTABLISHED",
      "Keep-alive every 60 s",
    ),
  },
  {
    label: "bramble_update.exe → updates.bramble-os.net:443",
    item: networkItem(
      "net_update",
      "bramble_update.exe",
      "updates.bramble-os.net",
      "TIME_WAIT",
      "Last check: Feb 6, 2026 · 8:03 AM · no updates",
    ),
  },
  {
    label: "afterglow_svc → " + canon.endpoint,
    item: evidenceById.E_AFTERGLOW_NET,
  },
];
