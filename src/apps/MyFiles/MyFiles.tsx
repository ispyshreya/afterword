import { useEffect, useState } from "react";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { idOf, newsKey, placeOf } from "../../content/news";
import { audio } from "../../engine/audio/AudioEngine";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useGame } from "../../engine/state/store";
import {
  appItems,
  binBatchEntries,
  canSetFlag,
  hiddenShown,
  isRestored,
  viewOf,
} from "../../content/visibility";
import {
  canRename,
  countUnder,
  displayPath,
  renameProblem,
  fileNameOf,
  folderOf,
  FsNode,
  FsView,
  fsView,
  nodeVanishing,
  HOME,
  kindOfName,
  normalizePath,
  parentOf,
  typeLabel,
} from "../../content/filesystem";
import {
  deletedBatch,
  deletedById,
  deletedFolders,
  formatSize,
} from "../../content/recycle";
import { ContentItem } from "../../content/types";
import { contentById, survivesWipe } from "../../content";
import { fileIconName, Icon } from "../../art-next/PixelSprite";
import { EvidenceReader } from "../AppRouter";
import {
  openContext,
  openPlainContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { useRovingFocus } from "../../engine/os/keyboard";
import { useSearchReport } from "../../engine/os/useSearchReport";
import { centerOf, OpenApp } from "../../engine/os/WindowManager";
import type { Point } from "../../engine/os/windowGeometry";
import { nodeItem, nodeProperties, openNode } from "../../engine/os/openFile";
import {
  flightTarget,
  justRestored,
  markRestored,
} from "../../engine/os/restoreFlight";
import { dateTimeLabel } from "../../content/dates";

export default function MyFiles({
  bin = false,
  open,
  start,
}: {
  bin?: boolean;
  open: OpenApp;
  /** Folder to open in (defaults to the home folder). */
  start?: string;
}) {
  return bin ? <RecycleBin /> : <Explorer open={open} start={start} />;
}

const isFolder = (n: FsNode) => n.kind === "folder" || n.kind === "drive";
const byName = (a: FsNode, b: FsNode) =>
  Number(isFolder(b)) - Number(isFolder(a)) ||
  a.name.localeCompare(b.name, undefined, { numeric: true });
type SortKey = "name" | "type" | "size" | "modified";
function sorter(key: SortKey, desc: boolean) {
  return (a: FsNode, b: FsNode) => {
    const folders = Number(isFolder(b)) - Number(isFolder(a));
    if (folders) return folders;
    const v =
      key === "size"
        ? a.size - b.size
        : key === "modified"
          ? a.modified.localeCompare(b.modified)
          : key === "type"
            ? typeLabel(a).localeCompare(typeLabel(b))
            : a.name.localeCompare(b.name, undefined, { numeric: true });
    return desc ? -v : v;
  };
}
const iconOf = (n: FsNode) =>
  n.kind === "folder" ? "My Files" : n.kind === "drive" ? "Drive" : fileIconName(n.kind);
/** "Feb 7, 2026 · 1:47 AM" for a wall-clock string. */
const when = (wall: string) => dateTimeLabel(wall);

function Explorer({ open, start = HOME }: { open: OpenApp; start?: string }) {
  const g = useGame();
  const view = viewOf(g);
  const fs = fsView(view);
  const [hist, setHist] = useState({ stack: [start], at: 0 }),
    [query, setQuery] = useState(""),
    [details, setDetails] = useState(false),
    [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
      key: "name",
      desc: false,
    }),
    [selected, setSelected] = useState<string | null>(null),
    [renaming, setRenaming] = useState<FsNode | null>(null),
    [address, setAddress] = useState<string | null>(null),
    [expanded, setExpanded] = useState<string[]>(["C:", "C:\\Users", HOME]);
  useSearchReport("My Files", query);
  // A folder that disappears (drive unmounted, hidden files switched off)
  // drops the explorer back to the home folder.
  const wanted = hist.stack[hist.at];
  const here = fs.exists(wanted) ? wanted : HOME;
  // A new folder or drive is marked until the player opens it.
  const seen = g.seen;
  useEffect(() => seen(newsKey("My Files", "folder:" + here)), [here]);
  const newFolders = g.fresh
    .filter((k) => placeOf(k) === "My Files")
    .map((k) => idOf(k).slice("folder:".length));
  const marks: FolderMarks = {
    isNew: (path) => newFolders.includes(path),
    within: (path) => newFolders.some((p) => p.startsWith(path + "\\")),
  };
  function go(path: string) {
    setSelected(null);
    setQuery("");
    setAddress(null);
    if (path === here) return;
    setHist((h) => ({ stack: [...h.stack.slice(0, h.at + 1), path], at: h.at + 1 }));
    // Reveal the folder in the tree.
    const chain: string[] = [];
    for (let p = parentOf(path); p; p = parentOf(p)) chain.push(p);
    setExpanded((e) => [...new Set([...e, ...chain])]);
  }
  const q = query.trim().toLowerCase();
  const matches = (n: FsNode) => {
    if (n.name.toLowerCase().includes(q)) return true;
    const item = nodeItem(n);
    return `${item.title} ${item.body}`.toLowerCase().includes(q);
  };
  const listing = (q ? fs.files.filter(matches) : fs.children(here)).sort(
    details ? sorter(sort.key, sort.desc) : byName,
  );
  const total = listing.reduce((sum, n) => sum + n.size, 0);
  const current = listing.find((n) => n.path === selected) ?? null;
  const activate = (n: FsNode) => (isFolder(n) ? go(n.path) : openNode(open, n));
  function submitAddress() {
    const p = normalizePath(address ?? "");
    const file = fs.files.find((f) => f.path.toLowerCase() === p.toLowerCase());
    const folder = fs.folders.find(
      (f) => f.path.toLowerCase() === p.toLowerCase(),
    );
    if (folder) go(folder.path);
    else if (file) {
      setAddress(null);
      openNode(open, file);
    } else {
      setAddress(null);
      g.toast(`Bramble can't find "${address?.trim()}". Check the spelling and try again.`);
    }
  }
  const header = (key: SortKey, label: string) => (
    <button
      className={sort.key === key ? "sorted" : ""}
      onClick={() =>
        setSort((s) => ({ key, desc: s.key === key ? !s.desc : false }))
      }
    >
      {label}
      {sort.key === key ? (sort.desc ? " ▾" : " ▴") : ""}
    </button>
  );
  return (
    <div className="explorer" data-folder={here}>
      <div className="app-toolbar explorer-toolbar">
        <button
          title="Back"
          aria-label="Back"
          disabled={hist.at === 0}
          onClick={() => {
            setSelected(null);
            setHist((h) => ({ ...h, at: Math.max(0, h.at - 1) }));
          }}
        >
          ←
        </button>
        <button
          title="Forward"
          aria-label="Forward"
          disabled={hist.at >= hist.stack.length - 1}
          onClick={() => {
            setSelected(null);
            setHist((h) => ({ ...h, at: Math.min(h.stack.length - 1, h.at + 1) }));
          }}
        >
          →
        </button>
        <button
          title="Up one level"
          aria-label="Up"
          disabled={!parentOf(here)}
          onClick={() => go(parentOf(here))}
        >
          ↑
        </button>
        <div className="view-toggle" role="group" aria-label="View">
          <button
            className={details ? "" : "on"}
            aria-pressed={!details}
            onClick={() => setDetails(false)}
          >
            Icons
          </button>
          <button
            className={details ? "on" : ""}
            aria-pressed={details}
            onClick={() => setDetails(true)}
          >
            Details
          </button>
        </div>
        {g.gate("showHiddenToggle") && (
          <label
            className="tiny"
            title={
              canSetFlag("showHidden", view)
                ? "Show hidden files and folders"
                : "Requires Show Hidden in the Executor Console"
            }
          >
            <input
              type="checkbox"
              checked={hiddenShown(view)}
              disabled={!canSetFlag("showHidden", view)}
              onChange={(e) =>
                g.useTool("Show Hidden", e.target.checked ? "on" : "off")
              }
            />
            Show hidden
          </label>
        )}
        <input
          data-app-search
          aria-label="Search files"
          placeholder="Search this device…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
          }}
        />
      </div>
      <div className="address-bar">
        <Icon name={here.length <= 2 ? "Drive" : "Folder Open"} size={18} />
        <input
          className="address-input"
          aria-label="Folder address"
          value={q ? `Search results in This device` : address ?? displayPath(here)}
          onFocus={(e) => {
            setAddress(displayPath(here));
            e.currentTarget.select();
          }}
          onChange={(e) => setAddress(e.target.value)}
          onBlur={() => setAddress(null)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitAddress();
            if (e.key === "Escape") {
              setAddress(null);
              e.currentTarget.blur();
            }
          }}
        />
      </div>
      <div className="split-app">
        <FolderTree
          fs={fs}
          here={here}
          expanded={expanded}
          setExpanded={setExpanded}
          go={go}
          marks={marks}
        />
        <div
          className="file-pane"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          {details && (
            <div className="file-row file-column-head">
              {header("name", "Name")}
              {header("type", "Type")}
              {header("size", "Size")}
              {header("modified", "Modified")}
            </div>
          )}
          {!listing.length && (
            <p className="empty-folder">
              {q ? "No files match your search." : "This folder is empty."}
            </p>
          )}
          <div className={details ? "file-details" : "file-grid"}>
            {listing.map((n) => (
              <button
                key={n.path}
                data-path={n.path}
                className={`${details ? "file-row" : "file-icon"} ${n.path === selected ? "selected" : ""} ${n.hidden ? "ghost" : ""} ${justRestored(n.id) ? "just-restored" : ""} ${nodeVanishing(n, g.wipeSeconds) ? "wipe-vanish" : ""} ${isFolder(n) && marks.isNew(n.path) ? "is-new" : ""}`}
                {...newsProps(
                  isFolder(n) && marks.isNew(n.path),
                  isFolder(n) && marks.within(n.path),
                )}
                title={q ? n.parent : details ? undefined : n.name}
                onClick={() => setSelected(n.path)}
                onDoubleClick={() => {
                  audio.sfx("doubleClick");
                  activate(n);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") activate(n);
                  if (e.key === "F2" && canRename(n)) {
                    e.preventDefault();
                    setRenaming(n);
                  }
                }}
                draggable={!isFolder(n)}
                onDragStart={(e) => startPinDrag(e, nodeItem(n))}
                onContextMenu={(e) => {
                  setSelected(n.path);
                  if (isFolder(n))
                    openPlainContext(e, nodeProperties(n), () => go(n.path));
                  else
                    openContext(
                      e,
                      nodeItem(n),
                      () => activate(n),
                      { ...nodeProperties(n) },
                      canRename(n) ? () => setRenaming(n) : undefined,
                    );
                }}
              >
                <Icon name={iconOf(n)} size={details ? 20 : 34} />
                <span>{n.name}</span>
                {details && (
                  <>
                    <small>{typeLabel(n)}</small>
                    <small>{isFolder(n) ? "" : formatSize(n.size)}</small>
                    <small>{when(n.modified)}</small>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      {renaming && (
        <RenameDialog
          node={renaming}
          siblings={fs
            .children(renaming.parent)
            .filter((f) => f.id !== renaming.id)
            .map((f) => f.name)}
          onDone={(name) => {
            const node = renaming;
            setRenaming(null);
            if (name && name !== node.name) {
              g.rename(node.id, name, kindOfName(name));
              setSelected(`${node.parent}\\${name}`);
            }
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLElement>(
                  `.explorer [data-path="${CSS.escape(
                    name ? `${node.parent}\\${name}` : node.path,
                  )}"]`,
                )
                ?.focus({ preventScroll: true }),
            );
          }}
        />
      )}
      <div className="file-summary">
        <span>
          {listing.length} {listing.length === 1 ? "object" : "objects"}
          {total > 0 ? `, ${formatSize(total)}` : ""}
        </span>
        {current && (
          <span>
            {current.name} · {typeLabel(current)}
            {isFolder(current) ? "" : ` · ${formatSize(current.size)}`}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Rename, as the explorer asks it: the name in a box, the reason a name
 * won't do under it, Cancel and Rename. Enter renames, Escape cancels.
 */
function RenameDialog({
  node,
  siblings,
  onDone,
}: {
  node: FsNode;
  siblings: string[];
  onDone: (name: string | null) => void;
}) {
  const [name, setName] = useState(node.name),
    [tried, setTried] = useState(false);
  const problem = renameProblem(name, siblings);
  const submit = () => {
    setTried(true);
    if (!problem) onDone(name.trim());
  };
  const stage =
    typeof document === "undefined" ? null : document.querySelector(".stage");
  const dialog = (
    <div
      className="modal-overlay"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onDone(null);
      }}
    >
      <section
        className="dialog rename-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Rename"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onDone(null);
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
          if (e.key === "Tab") {
            const all = [
              ...e.currentTarget.querySelectorAll<HTMLElement>(
                "input, button:not([disabled])",
              ),
            ];
            const at = all.indexOf(document.activeElement as HTMLElement);
            const next =
              (at + (e.shiftKey ? -1 : 1) + all.length) % all.length;
            e.preventDefault();
            all[next]?.focus();
          }
        }}
      >
        <h2>Rename</h2>
        <label htmlFor="rename-input">New name</label>
        <input
          id="rename-input"
          value={name}
          autoFocus
          spellCheck={false}
          maxLength={80}
          aria-invalid={tried && !!problem}
          aria-describedby={tried && problem ? "rename-problem" : undefined}
          onFocus={(e) => {
            // As in most explorers: the name is selected, not its ending.
            const dot = e.currentTarget.value.lastIndexOf(".");
            const v = e.currentTarget.value;
            e.currentTarget.setSelectionRange(0, dot > 0 ? dot : v.length);
          }}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="rename-problem" id="rename-problem" role="alert">
          {tried && problem ? problem : ""}
        </p>
        <div className="rename-actions">
          <button type="button" onClick={() => onDone(null)}>
            Cancel
          </button>
          <button type="button" className="primary" onClick={submit}>
            Rename
          </button>
        </div>
      </section>
    </div>
  );
  return stage ? createPortal(dialog, stage) : dialog;
}

/** Which folders are new, and which hold a new folder somewhere inside. */
type FolderMarks = {
  isNew: (path: string) => boolean;
  within: (path: string) => boolean;
};
function FolderTree({
  fs,
  here,
  expanded,
  setExpanded,
  go,
  marks,
}: {
  fs: FsView;
  here: string;
  expanded: string[];
  setExpanded: (f: (e: string[]) => string[]) => void;
  go: (path: string) => void;
  marks: FolderMarks;
}) {
  const subfolders = (path: string) =>
    fs.folders
      .filter((f) => f.parent === path && f.path !== path)
      .sort(byName);
  function row(f: FsNode, depth: number): React.ReactNode {
    const kids = subfolders(f.path),
      isOpen = expanded.includes(f.path);
    return (
      <div key={f.path} className="tree-node">
        <div
          className={`tree-row ${f.path === here ? "selected" : ""} ${f.hidden ? "ghost" : ""}`}
          style={{ paddingLeft: 4 + depth * 12 }}
          data-tree-path={f.path}
        >
          <button
            className="tree-arrow"
            aria-label={isOpen ? `Collapse ${f.name}` : `Expand ${f.name}`}
            aria-expanded={kids.length ? isOpen : undefined}
            disabled={!kids.length}
            onClick={() =>
              setExpanded((e) =>
                e.includes(f.path) ? e.filter((p) => p !== f.path) : [...e, f.path],
              )
            }
          >
            {kids.length ? (isOpen ? "▾" : "▸") : ""}
          </button>
          <button
            className="tree-label"
            aria-current={f.path === here ? "location" : undefined}
            {...newsProps(marks.isNew(f.path), marks.within(f.path))}
            onClick={() => go(f.path)}
            onContextMenu={(e) =>
              openPlainContext(e, nodeProperties(f), () => go(f.path))
            }
          >
            <Icon
              name={
                f.kind === "drive"
                  ? "Drive"
                  : f.path === here || isOpen
                    ? "Folder Open"
                    : "My Files"
              }
              size={16}
            />
            <span>{f.path === HOME ? "wren" : f.name}</span>
            {(marks.isNew(f.path) || marks.within(f.path)) && (
              <NewsDot within={!marks.isNew(f.path)} />
            )}
          </button>
        </div>
        {isOpen && kids.map((k) => row(k, depth + 1))}
      </div>
    );
  }
  const home = fs.folders.find((f) => f.path === HOME);
  return (
    <nav className="app-sidebar folder-tree" aria-label="Folders">
      <small>QUICK ACCESS</small>
      {home && (
        <div
          className={`tree-row ${here === HOME ? "selected" : ""}`}
          data-tree-path={HOME}
        >
          <span className="tree-arrow" />
          <button
            className="tree-label"
            aria-current={here === HOME ? "location" : undefined}
            onClick={() => go(HOME)}
            onContextMenu={(e) =>
              openPlainContext(e, nodeProperties(home), () => go(HOME))
            }
          >
            <Icon name="Folder Open" size={16} />
            <span>wren</span>
          </button>
        </div>
      )}
      <small>THIS DEVICE</small>
      {fs.folders.filter((f) => !f.parent).map((f) => row(f, 0))}
    </nav>
  );
}

type BinRow = {
  id: string;
  name: string;
  original: string;
  deletedAt: string;
  size: number;
  restored: boolean;
  /** Authored file shown in the preview pane when selected. */
  item?: ContentItem;
  /** A deleted folder: the batch files still inside it (restored together). */
  files?: string[];
  /**
   * Thrown away this run (the Chapter 6 ghost cursor): the bin restores it
   * by itself, with or without the console's Recovery tool.
   */
  thrown?: boolean;
};
type Flight = { key: number; from: Point; to: Point };
/** What a bin row is: a deleted folder, or a file of its own kind. */
const rowKind = (r: BinRow) => (r.files ? "folder" : kindOfName(r.name));
const fileCount = (n: number) => `${n} ${n === 1 ? "file" : "files"}`;
/** A bin entry as a card: its deletion time travels with it. */
function binItem(r: BinRow): ContentItem {
  return (
    r.item ?? {
      id: "file:" + r.original + "\\" + r.name,
      title: r.name,
      app: "Recycle Bin",
      folder: r.original,
      body: `${r.name}${r.files ? `\nFolder · ${r.files.length} ${r.files.length === 1 ? "file" : "files"}` : ""}\nDate deleted: ${when(r.deletedAt)}\nOriginal location: ${r.original}`,
      date: r.deletedAt,
      chapter: 0,
    }
  );
}

function RecycleBin() {
  const g = useGame();
  const view = viewOf(g);
  const [query, setQuery] = useState(""),
    [details, setDetails] = useState(false),
    [selected, setSelected] = useState<string | null>(null),
    [flights, setFlights] = useState<Flight[]>([]);
  useSearchReport("Recycle Bin", query);
  const authored = appItems("Recycle Bin", view);
  // The deleted batch as a whole is itself a record you can pin (Details view).
  const batchRecord = authored.find((i) => i.evidenceId) ?? null;
  // The bin is local storage too: the wipe empties it batch by batch.
  // The batch is listed as the folders it deleted (recycle.ts deletedFolders);
  // a folder leaves the bin once every file in it has been restored.
  const all: BinRow[] = [
    ...deletedFolders(binBatchEntries(view)).map((d) => {
      const waiting = d.files.filter((f) => !isRestored(f.id, view));
      return {
        id: d.id,
        name: d.name,
        original: d.original,
        deletedAt: d.files[0].deletedAt,
        size: waiting.reduce((sum, f) => sum + f.size, 0),
        restored: !waiting.length,
        files: waiting.map((f) => f.id),
      };
    }),
    ...authored
      .filter((i) => !i.evidenceId)
      .map((i) => ({
        id: i.id,
        name: i.title,
        original: folderOf(i),
        deletedAt: i.date,
        size: Math.max(1024, new Blob([i.body]).size),
        restored: isRestored(i.id, view, false),
        item: i,
      })),
    // Files thrown away this run, under the name they had when they went.
    ...g.trashed.flatMap((id): BinRow[] => {
      const i = contentById[id];
      if (!i || !survivesWipe(i, g.wipeSeconds)) return [];
      return [
        {
          id,
          name: g.renamed[id] ?? fileNameOf(i),
          original: folderOf(i),
          deletedAt: g.ghost?.target === id ? g.ghost.clock : g.inGameClock,
          size: Math.max(1024, new Blob([i.body]).size),
          restored: false,
          item: i,
          thrown: true,
        },
      ];
    }),
  ];
  // A restored file leaves the bin for its original folder.
  const rows = all.filter((r) => !r.restored);
  const restoredCount = all.length - rows.length;
  const q = query.trim().toLowerCase();
  const shown = rows
    .filter((r) =>
      // A folder also matches by the names of the files inside it.
      `${r.name} ${r.original} ${(r.files ?? []).map((id) => deletedById[id]?.name).join(" ")}`
        .toLowerCase()
        .includes(q),
    )
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const canRestore = canSetFlag("recovered", view);
  const waiting = rows;
  // What the bin can always give back, Recovery or not.
  const thrownRows = rows.filter((r) => r.thrown);
  const current =
    selected === "batch"
      ? null
      : (rows.find((r) => r.id === selected) ?? null);
  function fly(restoring: BinRow[]) {
    if (g.settings.reduceMotion) return;
    const out: Flight[] = [];
    restoring.slice(0, 10).forEach((r, i) => {
      const from =
        centerOf(document.querySelector(`[data-bin-id="${CSS.escape(r.id)}"]`)) ??
        centerOf(document.querySelector(".bin-toolbar"));
      const to = centerOf(flightTarget(r.original));
      if (from && to)
        out.push({ key: Date.now() + i, from, to });
    });
    setFlights((f) => [...f, ...out]);
    setTimeout(
      () => setFlights((f) => f.filter((x) => !out.includes(x))),
      1100,
    );
  }
  function restore(list: BinRow[], all: boolean) {
    if (!list.length) return;
    fly(list);
    const thrown = list.filter((r) => r.thrown);
    if (thrown.length) g.restoreTrashed(thrown.map((r) => r.id));
    list = list.filter((r) => !r.thrown);
    if (!list.length) {
      g.toast(
        thrown.length === 1
          ? `${thrown[0].name} restored to ${thrown[0].original}.`
          : `${thrown.length} items restored to their original folders.`,
      );
      return;
    }
    const ids = list.flatMap((r) => r.files ?? [r.id]);
    markRestored([
      ...list.map((r) => r.id),
      ...ids,
      ...deletedBatch
        .filter((f) => f.contentRef && ids.includes(f.id))
        .map((f) => f.contentRef!),
    ]);
    g.restore(ids, all);
    g.toast(
      list.length === 1
        ? `${list[0].name} restored to ${list[0].original}.`
        : `${list.length} items restored to their original folders.`,
    );
  }
  // Details view groups the bin by when things were deleted. The batch keeps
  // its deletion record even after every file in it has been restored.
  const batchKey = deletedBatch[0].deletedAt.slice(0, 16);
  const keyOf = (r: BinRow) => r.deletedAt.slice(0, 16);
  const groups = details
    ? [
        ...new Set([
          ...shown.map(keyOf),
          ...(batchRecord ? [batchKey] : []),
        ]),
      ]
        .sort((a, b) => b.localeCompare(a))
        .map((key) => ({
          key,
          rows: shown.filter((r) => keyOf(r) === key),
          total: (key === batchKey ? all : rows).filter((r) => keyOf(r) === key)
            .length,
          restored: all.filter((r) => keyOf(r) === key && r.restored).length,
        }))
    : [{ key: "", rows: shown, total: shown.length, restored: 0 }];
  // The batch's summary row: shown in both views, and kept after every file
  // in it has been restored, so the deletion time can always be read and
  // pinned.
  const batchFiles = binBatchEntries(view);
  const inBatch = batchFiles;
  const batchRestored = batchFiles.filter((f) => isRestored(f.id, view)).length;
  const batchSummary = batchRecord ? (
    <button
      className={`bin-group-header bin-batch ${selected === "batch" ? "selected" : ""}`}
      data-group={batchKey}
      draggable
      onDragStart={(e) => startPinDrag(e, batchRecord)}
      onContextMenu={(e) => {
        setSelected("batch");
        openContext(e, batchRecord);
      }}
      onClick={() => setSelected("batch")}
    >
      Deleted {when(batchKey)} · {inBatch.length} items
      {batchRestored > 0 &&
        (batchRestored === inBatch.length
          ? " · all restored"
          : ` · ${batchRestored} restored`)}
    </button>
  ) : null;
  const stage =
    typeof document === "undefined" ? null : document.querySelector(".stage");
  const roving = useRovingFocus(groups.flatMap((g) => g.rows.map((r) => r.id)));
  return (
    <div className="explorer recycle-bin">
      <div className="app-toolbar bin-toolbar">
        <div className="view-toggle" role="group" aria-label="View">
          <button
            className={details ? "" : "on"}
            aria-pressed={!details}
            onClick={() => setDetails(false)}
          >
            Icons
          </button>
          <button
            className={details ? "on" : ""}
            aria-pressed={details}
            onClick={() => setDetails(true)}
          >
            Details
          </button>
        </div>
        <button
          disabled={!current || (!canRestore && !current.thrown)}
          title={
            canRestore || current?.thrown
              ? "Restore the selected item"
              : "Requires Afterword Recovery"
          }
          onClick={() => current && restore([current], false)}
        >
          Restore
        </button>
        <button
          disabled={!(canRestore ? waiting : thrownRows).length}
          title={
            canRestore || thrownRows.length
              ? "Restore every item"
              : "Requires Afterword Recovery"
          }
          onClick={() =>
            canRestore ? restore(waiting, true) : restore(thrownRows, false)
          }
        >
          Restore All
        </button>
        <input
          data-app-search
          aria-label="Search files"
          placeholder="Search Recycle Bin…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="address-bar">
        <Icon name="Recycle Bin" size={18} />
        <input className="address-input" aria-label="Folder address" readOnly value="Recycle Bin" />
      </div>
      <div className="file-pane bin-pane" {...roving.listProps}>
        {details && (
          <div className="file-row file-column-head bin-row">
            <span>Name</span>
            <small>Original Location</small>
            <small>Date Deleted</small>
            <small>Size</small>
          </div>
        )}
        {!details && batchSummary}
        {groups.map((group) => (
          <section key={group.key} className="bin-group">
            {details &&
              (group.key === batchKey && batchSummary ? (
                batchSummary
              ) : (
                <div className="bin-group-header" data-group={group.key}>
                  Deleted {when(group.key)} · {group.total}{" "}
                  {group.total === 1 ? "item" : "items"}
                </div>
              ))}
            <div className={details ? "file-details" : "file-grid"}>
              {group.rows.map((r) => (
                <button
                  key={r.id}
                  data-bin-id={r.id}
                  {...roving.itemProps(r.id)}
                  className={`${details ? "file-row bin-row" : "file-icon"} ${r.id === selected ? "selected" : ""}`}
                  title={details ? undefined : r.name}
                  onClick={() => {
                    setSelected(r.id);
                    if (r.item) g.openEvidence(r.item.id);
                    if (r.item?.id === "priya_scratch") g.readPriya("scratch");
                  }}
                  draggable
                  onDragStart={(e) => startPinDrag(e, binItem(r))}
                  onContextMenu={(e) => {
                    setSelected(r.id);
                    openContext(e, binItem(r), undefined, {
                      title: r.name,
                      rows: [
                        ["Type", typeLabel({ kind: rowKind(r), name: r.name })],
                        ...(r.files
                          ? [["Contains", fileCount(r.files.length)] as [string, string]]
                          : []),
                        ["Original location", r.original],
                        ["Date deleted", when(r.deletedAt)],
                        ["Size", formatSize(r.size)],
                      ],
                      meta: r.item?.meta,
                    });
                  }}
                >
                  <Icon
                    name={r.files ? "My Files" : fileIconName(kindOfName(r.name))}
                    size={details ? 20 : 34}
                  />
                  <span>{r.name}</span>
                  {details && (
                    <>
                      <small title={r.original}>{r.original}</small>
                      <small>{when(r.deletedAt)}</small>
                      <small>{formatSize(r.size)}</small>
                    </>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))}
        {!shown.length && (
          <p className="empty-folder">
            {q ? "Nothing matches your search." : "The Recycle Bin is empty."}
          </p>
        )}
      </div>
      {(selected === "batch" && batchRecord) || current?.item ? (
        <div className="bin-preview">
          <EvidenceReader item={selected === "batch" ? batchRecord! : current!.item!} />
        </div>
      ) : current ? (
        <div className="bin-preview bin-details">
          <strong>{current.name}</strong>
          <span>Original location: {current.original}</span>
          <span>Date deleted: {when(current.deletedAt)}</span>
          <span>
            {typeLabel({ kind: rowKind(current), name: current.name })} ·{" "}
            {formatSize(current.size)}
          </span>
          {current.files && (
            <span>
              Contains {fileCount(current.files.length)}. Restore the folder
              to open them.
            </span>
          )}
        </div>
      ) : null}
      <div className="file-summary">
        <span>
          {rows.length} {rows.length === 1 ? "item" : "items"} · {restoredCount}{" "}
          restored
        </span>
        <span>Restored files go back to their original folders.</span>
      </div>
      {stage &&
        createPortal(
          <div className="restore-flights" aria-hidden="true">
            {flights.map((f, i) => (
              <motion.div
                key={f.key}
                className="restore-flight"
                style={{ left: f.from.x - 14, top: f.from.y - 14 }}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{
                  x: [0, (f.to.x - f.from.x) * 0.5, f.to.x - f.from.x],
                  y: [0, Math.min(f.to.y, f.from.y) - f.from.y - 70, f.to.y - f.from.y],
                  scale: [1, 0.9, 0.5],
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 0.75, delay: i * 0.05, ease: "easeInOut" }}
              >
                <Icon name="Text File" size={28} />
              </motion.div>
            ))}
          </div>,
          stage,
        )}
    </div>
  );
}
