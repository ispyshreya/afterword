import { content } from "../index";
import { episodeMaterial } from "../pins";

/**
 * Item lists Marcus's task counters count over. Built from the content
 * tables, so a new photograph or thread is counted without code changes.
 */
const ids = (pred: (i: (typeof content)[number]) => boolean) =>
  content.filter(pred).map((i) => i.id);

/** Every photograph in Snapshots. */
export const photographIds = ids((i) => i.app === "Snapshots");

/** The Port Ellery Research album. */
export const portElleryAlbumIds = ids(
  (i) => i.app === "Snapshots" && i.folder === "Port Ellery Research",
);

/** Bank statements in My Files. */
export const bankStatementIds = ids(
  (i) => i.app === "My Files" && i.folder === "Financial",
);

/** Message threads in Relay (a thread is tagged by its name). */
export const relayThreads = [
  ...new Set(content.filter((i) => i.app === "Relay").map((i) => i.folder)),
];

/**
 * Season 2 episodes to review (numbers are 1-based), one group per
 * episode: its recording, its script (the accessibility transcript) and any
 * production copy. Opening any of them reviews the episode, so reading
 * counts as much as listening.
 */
export const episodeMaterials = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => episodeMaterial(from + i));

/** Hearth Home's device cards; reviewing one records `hearth:<device>`. */
export const hearthDevices = [
  "Front Door",
  "Doorbell Cam",
  "Living Room Lights",
  "Thermostat",
];
export const hearthDeviceKey = (device: string) => "hearth:" + device;

/** Folders in the Console's Catalog; reviewing one sets `catalog_<folder>`. */
export const catalogFolders = [
  "Desktop",
  "Documents",
  "Pictures",
  "Music",
  "Downloads",
];
export const catalogFlag = (folder: string) => "catalog_" + folder;
