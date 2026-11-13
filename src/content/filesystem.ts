import {
  content,
  contentById,
  revealedFlag,
  survivesWipe,
  wipeExemptIds,
} from "./index";
import { ContentItem } from "./types";
import { canon } from "./canon";
import { CONTACTS_FILE, contactsSaveDates } from "./recovered";
import {
  appItems,
  hiddenShown,
  isRestored,
  myFilesItems,
  PlayerView,
} from "./visibility";
import {
  batchFileFor,
  deletedBatch,
  DeletedFile,
  SEASON2_FOLDER,
} from "./recycle";

/**
 * Wren's virtual filesystem (BUILD_SPEC section 7 "Virtual filesystem" and
 * section 11 "File system (key paths)"). Folders are a fixed canonical tree;
 * files come from the content tables, the restored Recycle Bin batch and the
 * mounted drive. Everything is computed for a PlayerView, so what My Files
 * shows follows the same visibility rules the reachability test checks.
 */
export type FsKind =
  | "folder"
  | "drive"
  | "text"
  | "image"
  | "audio"
  | "video"
  | "pdf"
  | "sheet"
  | "encrypted"
  | "app"
  | "archive";

export type FsNode = {
  id: string;
  name: string;
  /** Full path, e.g. C:\Users\wren\Documents\recipes\moms_enchiladas.txt */
  path: string;
  /** Folder the node is in. */
  parent: string;
  kind: FsKind;
  created: string;
  modified: string;
  /** Bytes (folders: 0). */
  size: number;
  hidden?: boolean;
  /** Restored from the Recycle Bin: when it had been deleted. */
  deletedAt?: string;
  meta?: Record<string, string>;
  /** Content item the file opens. */
  contentRef?: string;
  evidenceId?: string;
  /** Restored from the bin, but Bramble has not finished indexing it yet. */
  indexing?: boolean;
  /**
   * A raw production file from the restored batch: Bramble lists it with its
   * details but has no preview for it (no transcript, no readable text).
   */
  raw?: boolean;
  /** App the file launches instead of a viewer. */
  opensApp?: string;
  /**
   * Renamed so its ending no longer says what it holds: listed under the
   * new name, but no viewer can read it until it is named back.
   */
  mismatch?: boolean;
};

export const HOME = "C:\\Users\\wren";
export const T_DRIVE = "T:";
const S2 = SEASON2_FOLDER;

type FolderDef = {
  path: string;
  hidden?: boolean;
  /** Listed only while it holds something the player can see. */
  whenNonEmpty?: boolean;
  /** Listed only while a volume is mounted. */
  whenMounted?: boolean;
};

/** The canonical folder tree. */
export const folderDefs: FolderDef[] = [
  { path: "C:" },
  { path: "C:\\Users" },
  { path: HOME },
  { path: `${HOME}\\Desktop` },
  { path: `${HOME}\\Documents` },
  { path: `${HOME}\\Documents\\LOW TIDE` },
  { path: `${HOME}\\Documents\\LOW TIDE\\S1 - Harrow Street Fire` },
  { path: S2, whenNonEmpty: true },
  { path: `${S2}\\episodes`, whenNonEmpty: true },
  { path: `${S2}\\scripts`, whenNonEmpty: true },
  { path: `${S2}\\research`, whenNonEmpty: true },
  { path: `${S2}\\interviews`, whenNonEmpty: true },
  { path: `${S2}\\tape`, whenNonEmpty: true },
  { path: `${S2}\\edit`, whenNonEmpty: true },
  { path: `${S2}\\music`, whenNonEmpty: true },
  { path: `${S2}\\admin`, whenNonEmpty: true },
  { path: `${S2}\\admin\\artwork`, whenNonEmpty: true },
  { path: `${HOME}\\Documents\\LOW TIDE\\Assets` },
  { path: `${HOME}\\Documents\\Notes` },
  { path: `${HOME}\\Documents\\recovery` },
  { path: `${HOME}\\Documents\\Financial`, whenNonEmpty: true },
  { path: `${HOME}\\Documents\\taxes` },
  { path: `${HOME}\\Documents\\recipes` },
  { path: `${HOME}\\Downloads` },
  { path: `${HOME}\\Music` },
  { path: `${HOME}\\Music\\Voice Memos` },
  { path: `${HOME}\\Pictures` },
  { path: `${HOME}\\Pictures\\Camera Roll` },
  { path: `${HOME}\\Pictures\\Favorites` },
  { path: `${HOME}\\Pictures\\Screenshots` },
  { path: `${HOME}\\Pictures\\Low Tide` },
  { path: `${HOME}\\Pictures\\Professor` },
  { path: `${HOME}\\Pictures\\Port Ellery Research`, whenNonEmpty: true },
  { path: `${HOME}\\Videos` },
  { path: `${HOME}\\.cache`, hidden: true },
  { path: `${HOME}\\.cache\\tp`, hidden: true },
  { path: "C:\\Afterword_Intake", whenNonEmpty: true },
  { path: T_DRIVE, whenMounted: true },
];

export const parentOf = (path: string) => {
  const i = path.lastIndexOf("\\");
  return i < 0 ? "" : path.slice(0, i);
};
export const baseName = (path: string) => path.slice(path.lastIndexOf("\\") + 1);
/** "T:" shows as "T:\" in an address bar; everything else as is. */
export const displayPath = (path: string) =>
  /^[A-Z]:$/.test(path) ? path + "\\" : path;
/** Accepts "c:\users\wren\", "T:\", "~\Documents" and returns a folder path. */
export function normalizePath(input: string): string {
  let p = input.trim().replace(/\//g, "\\").replace(/\\+$/, "");
  if (p === "~" || p.startsWith("~\\")) p = HOME + p.slice(1);
  if (/^[a-z]:/.test(p)) p = p[0].toUpperCase() + p.slice(1);
  return p;
}

/** Where a content item lives. */
const byId: Record<string, string> = {
  reyes_obit: `${S2}\\research`,
  festival_map: `${S2}\\research`,
  union_tape: `${S2}\\research`,
  E_JAIL_REDACTED: `${S2}\\research`,
  E_DOODLE_SCRIPT: `${S2}\\scripts`,
  tidepool_volume: `${HOME}\\.cache\\tp`,
  E_AGEPROG: `${HOME}\\.cache\\tp`,
};
const myFilesFolder: Record<string, string> = {
  Desktop: "Desktop",
  Documents: "Documents",
  Taxes: "Documents\\taxes",
  Financial: "Documents\\Financial",
  "S1 - Harrow Street Fire": "Documents\\LOW TIDE\\S1 - Harrow Street Fire",
  Downloads: "Downloads",
  Hidden: ".cache\\tp",
  "LOW TIDE": "Documents\\LOW TIDE",
};
const wavelineFolder: Record<string, string> = {
  "Voice memos": `${HOME}\\Music\\Voice Memos`,
  Downloads: `${HOME}\\Downloads`,
  Assets: `${HOME}\\Documents\\LOW TIDE\\Assets`,
  Research: `${S2}\\research`,
  "Season 2": `${S2}\\episodes`,
};
export function folderOf(i: ContentItem): string {
  if (byId[i.id]) return byId[i.id];
  if (i.path) return `${HOME}\\${i.path}`;
  if (i.folder === "T:") return T_DRIVE;
  if (i.folder === "Afterword_Intake") return "C:\\Afterword_Intake";
  const original = i.meta?.["Original location"];
  if (original) return parentOf(original);
  switch (i.app) {
    case "Notes":
      return `${HOME}\\Documents\\Notes`;
    case "Tally":
      return `${HOME}\\Documents\\recovery`;
    case "Waveline":
      return wavelineFolder[i.folder] ?? `${HOME}\\Music`;
    case "Snapshots":
      return `${HOME}\\Pictures\\${i.folder === "All" ? "Camera Roll" : i.folder}`;
    default:
      return `${HOME}\\${myFilesFolder[i.folder] ?? "Documents"}`;
  }
}

/** A file's own name: the part of a title before " — ", with an extension. */
export function fileNameOf(i: ContentItem): string {
  const batch = batchFileFor[i.id];
  if (batch) return batch.name;
  const name = i.title.split(" — ")[0];
  if (/\.[A-Za-z0-9]{2,5}$/.test(name)) return name;
  const extension =
    i.app === "Notes"
      ? ".txt"
      : i.kind === "image"
        ? ".png"
        : i.kind === "pdf"
          ? ".pdf"
          : i.kind === "audio"
            ? ".wav"
            : i.kind === "sheet"
              ? ".xlsx"
              : ".txt";
  return name + extension;
}

/** File type from its name. */
export function kindOfName(name: string): FsKind {
  const e = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  if (["wav", "m4a", "mp3", "flac"].includes(e)) return "audio";
  if (["png", "jpg", "jpeg", "gif"].includes(e)) return "image";
  if (["mp4", "mov"].includes(e)) return "video";
  if (e === "pdf") return "pdf";
  if (["xlsx", "csv"].includes(e)) return "sheet";
  if (["vol"].includes(e)) return "encrypted";
  if (["exe", "sesx", "bak"].includes(e)) return "app";
  if (["zip"].includes(e)) return "archive";
  return "text";
}

/** Human file type, as in a Details view. */
export function typeLabel(node: Pick<FsNode, "kind" | "name">): string {
  if (node.kind === "folder") return "File folder";
  if (node.kind === "drive") return "Drive";
  const e = node.name.slice(node.name.lastIndexOf(".") + 1).toUpperCase();
  const labels: Record<string, string> = {
    WAV: "WAV audio",
    M4A: "M4A audio",
    MP3: "MP3 audio",
    PNG: "PNG image",
    JPG: "JPEG image",
    MP4: "MP4 video",
    PDF: "PDF document",
    XLSX: "Spreadsheet",
    TXT: "Text document",
    NOTE: "Sticky note",
    DOCX: "Word document",
    SESX: "Edit session",
    BAK: "Backup file",
    EXE: "Application",
    ZIP: "Compressed archive",
    VOL: "Encrypted volume",
  };
  return labels[e] ?? `${e} file`;
}

const KB = 1024;
function seededSize(id: string, min: number, max: number) {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Math.round(min + (h % 1000) / 1000 * (max - min));
}
/** A believable size for an authored file. */
export function sizeOf(i: ContentItem, kind: FsKind): number {
  if (i.sizeBytes !== undefined) return i.sizeBytes;
  if (kind === "text") return Math.max(KB, new Blob([i.body]).size);
  if (kind === "audio")
    return seededSize(i.id, 1800 * KB, 4.2 * 1024 * KB) *
      (i.id.startsWith("episode") ? 14 : 1);
  if (kind === "image") return seededSize(i.id, 900 * KB, 4.1 * 1024 * KB);
  if (kind === "video") return seededSize(i.id, 24 * 1024 * KB, 140 * 1024 * KB);
  if (kind === "pdf") return seededSize(i.id, 90 * KB, 2.4 * 1024 * KB);
  if (kind === "sheet") return seededSize(i.id, 18 * KB, 64 * KB);
  if (kind === "encrypted") return seededSize(i.id, 2048 * 1024 * KB, 2600 * 1024 * KB);
  return seededSize(i.id, 40 * KB, 3 * 1024 * KB);
}

/**
 * When a file was first saved: its earliest kept save (content/versions.ts
 * lists them), else its own date.
 */
const firstSaveDate: Readonly<Record<string, string>> = {
  [CONTACTS_FILE]: contactsSaveDates.first,
};
function contentNode(i: ContentItem, folder: string): FsNode {
  const name = fileNameOf(i),
    kind = i.id === "tidepool_volume" ? "encrypted" : kindOfName(name);
  return {
    id: i.id,
    name,
    path: `${folder}\\${name}`,
    parent: folder,
    kind,
    created: firstSaveDate[i.id] ?? i.date,
    modified: i.date,
    size: sizeOf(i, kind),
    hidden: folder.includes("\\.cache") || undefined,
    meta: i.meta,
    contentRef: i.id,
    evidenceId: i.evidenceId,
    opensApp: i.id === "tidepool_volume" ? "TIDEPOOL" : undefined,
  };
}
/** When a raw batch file was made: its own date, else its episode's release. */
function rawDate(name: string) {
  const ep = /^ep(\d\d)_/.exec(name);
  return ep
    ? canon.episodes[Number(ep[1]) - 1].date
    : canon.episodes[0].date;
}
function batchNode(f: DeletedFile, item: ContentItem | null): FsNode {
  const readable = !!contentById[f.contentRef];
  const created =
    f.name.match(/\d{4}-\d{2}-\d{2}/)?.[0] ??
    item?.date.slice(0, 10) ??
    (readable ? "2025-12-16" : rawDate(f.name));
  return {
    id: item ? item.id : f.id,
    name: f.name,
    path: `${f.folder}\\${f.name}`,
    parent: f.folder,
    kind: kindOfName(f.name),
    created,
    modified: created,
    size: f.size,
    deletedAt: f.deletedAt,
    ...(item
      ? { contentRef: item.id, evidenceId: item.evidenceId, meta: item.meta }
      : readable
        ? { indexing: true }
        : { raw: true }),
  };
}

/** Characters a file name cannot hold. */
const BAD_NAME = /[\\/:*?"<>|]/;
export const MAX_FILE_NAME = 64;

/** Can the player rename this file? Ordinary files only, never the drive's. */
export const canRename = (n: FsNode) =>
  !!n.contentRef &&
  !n.opensApp &&
  !n.indexing &&
  !n.raw &&
  n.kind !== "folder" &&
  n.kind !== "drive" &&
  n.parent !== T_DRIVE &&
  !n.parent.startsWith(T_DRIVE + "\\");

/**
 * Why a new name is refused, in the explorer's own words; null when it is
 * fine. `siblings` are the other names in the same folder.
 */
export function renameProblem(
  name: string,
  siblings: readonly string[],
): string | null {
  const n = name.trim();
  if (!n) return "Type a name for the file.";
  if (BAD_NAME.test(n))
    return 'A file name can’t contain any of these: \\ / : * ? " < > |';
  if (n.length > MAX_FILE_NAME)
    return `Keep the name to ${MAX_FILE_NAME} characters or fewer.`;
  if (/^\.+$/.test(n) || n.endsWith("."))
    return "A file name can’t end with a full stop.";
  if (siblings.some((s) => s.toLowerCase() === n.toLowerCase()))
    return "This folder already has a file with that name.";
  return null;
}

/**
 * A file under the name the player gave it. The name's ending decides what
 * the explorer takes the file for: a file whose ending no longer matches
 * what it holds will not open (`mismatch`) until it is named back. A file
 * that was misnamed all along (`disguises`) opens as what it really is once
 * its ending says so.
 */
function renamedNode(n: FsNode, v: PlayerView, source: readonly ContentItem[]) {
  const item = n.contentRef
    ? source.find((i) => i.id === n.contentRef)
    : undefined;
  const real = item?.disguises
    ? source.find((i) => i.id === item.disguises)
    : undefined;
  const given = v.renamed?.[n.id];
  // Its real item already revealed (a chapter started later): it has its
  // proper name unless the player chose another.
  const name =
    given ??
    (real && v.flags.includes(revealedFlag(real.id)) ? fileNameOf(real) : null);
  if (!name || name === n.name || !canRename(n)) return n;
  const kind = kindOfName(name);
  const out = { ...n, name, path: `${n.parent}\\${name}`, kind };
  if (real && kind === kindOfName(fileNameOf(real)))
    return { ...out, contentRef: real.id, evidenceId: real.evidenceId };
  return kind === n.kind ? out : { ...out, mismatch: true };
}

/** Every file the player can see right now. */
export function visibleFiles(v: PlayerView, source = content): FsNode[] {
  return authoredFiles(v, source).map((n) => renamedNode(n, v, source));
}
function authoredFiles(v: PlayerView, source = content): FsNode[] {
  const items = myFilesItems(v, source);
  const shown = new Set(items.map((i) => i.id));
  const out: FsNode[] = items
    .filter((i) => !batchFileFor[i.id])
    .map((i) => contentNode(i, folderOf(i)));
  for (const f of deletedBatch)
    if (isRestored(f.id, v))
      out.push(
        batchNode(
          f,
          f.contentRef && shown.has(f.contentRef)
            ? contentById[f.contentRef]
            : null,
        ),
      );
  // The desktop shortcut to the encrypted volume appears with the readme.
  if (v.flags.includes("listenerAppeared"))
    out.push({
      id: "tidepool_shortcut",
      name: "tidepool.lnk",
      path: `${HOME}\\Desktop\\tidepool.lnk`,
      parent: `${HOME}\\Desktop`,
      kind: "app",
      created: "2026-02-06",
      modified: "2026-02-06",
      size: 2048,
      opensApp: "TIDEPOOL",
    });
  // Files restored on their own from the bin.
  for (const i of appItems("Recycle Bin", v, source))
    if (!i.evidenceId && isRestored(i.id, v, false))
      out.push({ ...contentNode(i, folderOf(i)), deletedAt: i.date });
  // Research documents Wren also pinned to her corkboard are files in the
  // season's research folder, listed from the same chapter as the board.
  for (const i of appItems("Corkboard", v, source))
    if (byId[i.id]) out.push(contentNode(i, byId[i.id]));
  // Files thrown in the Recycle Bin this run wait there until restored.
  // The remote wipe removes local files in batches (set piece 8).
  return out.filter(
    (n) => !v.trashed?.includes(n.id) && nodeSurvivesWipe(n, v.wipeSeconds),
  );
}

/** Files the remote wipe never reaches: the mounted drive and the readme. */
const WIPE_EXEMPT = wipeExemptIds;

/** Does a file survive the wipe with `wipeSeconds` left? */
export function nodeSurvivesWipe(n: FsNode, wipeSeconds: number | null) {
  if (wipeSeconds === null) return true;
  if (n.kind === "folder" || n.kind === "drive") return true;
  if (n.path === T_DRIVE || n.path.startsWith(T_DRIVE + "\\")) return true;
  if (WIPE_EXEMPT.has(n.id) || (n.contentRef && WIPE_EXEMPT.has(n.contentRef)))
    return true;
  const item = n.contentRef ? contentById[n.contentRef] : undefined;
  return survivesWipe(item ?? ({ id: n.id, folder: "" } as ContentItem), wipeSeconds);
}

/** Files the wipe takes in the coming second: they visibly vanish now. */
export const nodeVanishing = (n: FsNode, wipeSeconds: number | null) =>
  wipeSeconds !== null &&
  wipeSeconds > 1 &&
  nodeSurvivesWipe(n, wipeSeconds) &&
  !nodeSurvivesWipe(n, wipeSeconds - 1);

export type FsView = {
  files: FsNode[];
  folders: FsNode[];
  /** Folder path -> its visible child folders and files. */
  children: (path: string) => FsNode[];
  exists: (path: string) => boolean;
};

const folderNode = (path: string, hidden?: boolean): FsNode => ({
  id: "folder:" + path,
  name: path === T_DRIVE ? "TIDEPOOL (T:)" : path === "C:" ? "Local Disk (C:)" : baseName(path),
  path,
  parent: parentOf(path),
  kind: /^[A-Z]:$/.test(path) ? "drive" : "folder",
  created: "2024-01-03",
  modified: "2026-02-07",
  size: 0,
  hidden,
});

/** The tree as the player sees it: hidden folders, empty gated folders and unmounted drives drop out. */
export function fsView(v: PlayerView, source = content): FsView {
  const files = visibleFiles(v, source);
  const showHidden = hiddenShown(v);
  const holds = (path: string) =>
    files.some((f) => f.parent === path || f.parent.startsWith(path + "\\"));
  const folders = folderDefs
    .filter(
      (d) =>
        (!d.hidden || showHidden) &&
        (!d.whenMounted || v.mounted) &&
        (!d.whenNonEmpty || holds(d.path)),
    )
    .map((d) => folderNode(d.path, d.hidden));
  const visibleFileList = files.filter((f) => !f.hidden || showHidden);
  const folderSet = new Set(folders.map((f) => f.path));
  return {
    files: visibleFileList,
    folders,
    children: (path) => [
      ...folders.filter((f) => f.parent === path && f.path !== path),
      ...visibleFileList.filter((f) => f.parent === path),
    ],
    exists: (path) => folderSet.has(path),
  };
}

/** Number of files under a folder, counted recursively. */
export function countUnder(view: FsView, path: string) {
  return view.files.filter(
    (f) => f.parent === path || f.parent.startsWith(path + "\\"),
  ).length;
}
