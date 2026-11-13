import { contentById } from "../../content";
import { ContentItem } from "../../content/types";
import { FsNode, typeLabel } from "../../content/filesystem";
import { formatSize } from "../../content/recycle";
import { dateTimeLabel } from "../../content/dates";
import type { PropertiesView } from "./ContextMenu";
import type { OpenApp } from "./WindowManager";

/**
 * Opening files from the explorer, the start menu and the desktop. Recordings
 * open in Waveline, videos in Reel, the sheet in Tally, everything else in a
 * document viewer window (one window per file).
 */
const nodes = new Map<string, FsNode>();
/** Window id for a file's viewer. */
export const viewerId = (nodeId: string) => "doc:" + nodeId;
/** The file a viewer window shows (files opened this session). */
export const nodeForViewer = (windowId: string) =>
  nodes.get(windowId.replace(/^doc:/, "")) ?? null;

export function openNode(open: OpenApp, node: FsNode) {
  if (node.opensApp) return open(node.opensApp);
  if (node.mismatch) {
    nodes.set(node.id, node);
    return open("Document", viewerId(node.id), node.name);
  }
  const item = node.contentRef ? contentById[node.contentRef] : undefined;
  if (item?.kind === "audio" && !node.indexing)
    return open("Waveline", item.id, item.title);
  if (item?.kind === "video") return open("Reel", item.id, item.title);
  if (item?.app === "Tally") return open("Tally");
  nodes.set(node.id, node);
  open("Document", viewerId(node.id), node.name);
}

/** The item a file stands for in menus, pins and drags. */
export function nodeItem(node: FsNode): ContentItem {
  const item = node.contentRef ? contentById[node.contentRef] : undefined;
  if (item && !node.indexing && !node.mismatch)
    return { ...item, path: node.path };
  return {
    id: "file:" + node.path,
    title: node.name,
    app: "My Files",
    folder: node.parent,
    body: `${node.name}\n${typeLabel(node)} · ${formatSize(node.size)}\n${node.parent}${
      node.deletedAt
        ? `\nDate deleted: ${dateTimeLabel(node.deletedAt)} · restored from the Recycle Bin`
        : ""
    }`,
    date: node.modified,
    path: node.path,
    chapter: 0,
  };
}

/** Properties rows for a file or folder. */
export function nodeProperties(
  node: FsNode,
  extra: [string, string][] = [],
): PropertiesView {
  const rows: [string, string][] = [
    ["Type", typeLabel(node)],
    ["Location", node.parent || "This device"],
  ];
  if (node.kind !== "folder" && node.kind !== "drive")
    rows.push(["Size", formatSize(node.size)]);
  rows.push(
    ["Created", node.created.replace("T", " · ")],
    ["Modified", node.modified.replace("T", " · ")],
    ...extra,
  );
  // A file back from the Recycle Bin keeps the record of its deletion.
  if (node.deletedAt)
    rows.push(
      ["Date deleted", dateTimeLabel(node.deletedAt)],
      ["Restored from", "Recycle Bin"],
    );
  if (node.hidden) rows.push(["Attributes", "Hidden"]);
  // A file Bramble can read has a Previous versions tab (folders do not).
  const fileId =
    node.contentRef && !node.indexing && !node.raw && contentById[node.contentRef]
      ? node.contentRef
      : undefined;
  return { title: node.name, rows, meta: node.meta, ...(fileId ? { fileId } : {}) };
}
