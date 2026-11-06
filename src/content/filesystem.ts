import { content } from "./index";
export type FsNode = {
  id: string;
  name: string;
  path: string;
  kind:
    | "folder"
    | "text"
    | "image"
    | "audio"
    | "video"
    | "pdf"
    | "sheet"
    | "encrypted"
    | "app";
  created: string;
  modified: string;
  deletedAt?: string;
  hidden?: boolean;
  meta?: Record<string, string>;
  contentRef: string;
  evidenceId?: string;
  chapter: number;
};
const paths: Record<string, string> = {
  "My Files": "Documents",
  Snapshots: "Pictures",
  Waveline: "Documents\\LOW TIDE",
  Notes: "Documents\\Notes",
  Tally: "Documents\\recovery",
};
export const filesystem: FsNode[] = content
  .filter((i) => paths[i.app])
  .map((i) => ({
    id: i.id,
    name: i.title,
    path:
      (i.folder === "T:"
        ? "T:\\"
        : "C:\\Users\\wren\\" +
          (i.id === "listener" ? "Desktop" : paths[i.app]) +
          "\\" +
          i.folder +
          "\\") + i.title,
    kind: i.kind || (/\.pdf$/.test(i.title) ? "pdf" : "text"),
    created: i.date,
    modified: i.date,
    hidden: i.hidden,
    meta: i.meta,
    contentRef: i.id,
    evidenceId: i.evidenceId,
    chapter: i.chapter,
  }));
