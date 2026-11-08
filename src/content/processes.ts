import { canon } from "./canon";
import { addSeconds } from "./dates";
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

/**
 * System Log lines, oldest first. `at` is wall-clock "YYYY-MM-DDTHH:MM:SS";
 * `chapter` is the earliest chapter a line may show (the log itself opens
 * only with the Process & Log Viewer). Most lines are routine housekeeping.
 */
export type SystemLogEntry = { at: string; text: string; chapter: number };
const LOG_FROM = 3;
const log = (at: string, text: string, chapter = LOG_FROM): SystemLogEntry => ({
  at,
  text,
  chapter,
});
export const systemLog: SystemLogEntry[] = [
  log("2025-10-01T08:02:11", "boot: Bramble OS 4.2.1 started"),
  log("2025-10-01T08:02:38", "wifi: connected, signal 4/5"),
  log("2025-10-03T09:14:05", "update: no updates available"),
  log(canon.dates.afterglowInstalled, "service installed: afterglow_svc"),
  log("2025-10-14T03:00:00", "backup: skipped, external drive not connected"),
  log(
    "2025-11-02T02:00:00",
    "clock: daylight saving time ended, set back 1 hour",
  ),
  log("2025-11-18T10:41:27", "audio: USB audio interface connected"),
  log("2025-12-22T19:05:44", "power: battery at 10%, sleep in 5 minutes"),
  log("2025-12-22T19:10:44", "power: sleep"),
  log("2026-01-09T08:30:12", "disk: scheduled check finished, no errors"),
  log(
    "2026-01-21T07:58:03",
    "update: Bramble OS 4.2.2 ready, restart required",
  ),
  log("2026-01-21T08:01:47", "boot: Bramble OS 4.2.2 started"),
  log("2026-02-02T13:12:50", "audio: USB audio interface disconnected"),
  log("2026-02-06T08:02:00", "boot: Bramble OS 4.2.2 started"),
  log("2026-02-06T08:03:00", "update: no updates available"),
  log(canon.dates.unlock, `hearth.remote_unlock ${canon.device}`),
  log(canon.dates.deletion, "intake_batch_delete by svc_trustsafety"),
  log(
    addSeconds(canon.dates.deletion, 1),
    "mail.schedule_cancel — Drafts excluded",
  ),
  log("2026-03-14T09:16:02", `contractor ${canon.previousExecutor} REASSIGNED`),
];

/** "2026-02-07 01:12:00 hearth.remote_unlock …" */
export const systemLogLine = (e: SystemLogEntry) =>
  `${e.at.replace("T", " ")} ${e.text}`;

/** Lines whose text or timestamp contains the filter (case-insensitive). */
export function filterSystemLog(entries: SystemLogEntry[], filter: string) {
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((e) => {
    const line = systemLogLine(e).toLowerCase();
    return words.every((w) => line.includes(w));
  });
}
