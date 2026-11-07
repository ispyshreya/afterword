/**
 * Restored files fly from the Recycle Bin to their folder, then land in the
 * explorer with a short highlight. This module remembers which files came
 * back a moment ago and where the flight should aim.
 */
const fresh = new Map<string, number>();
export const FRESH_MS = 4000;

export function markRestored(ids: readonly string[]) {
  const now = Date.now();
  for (const id of ids) fresh.set(id, now);
}
/** True for a few seconds after a file was restored. */
export function justRestored(id: string) {
  const at = fresh.get(id);
  return at !== undefined && Date.now() - at < FRESH_MS;
}

/** Where a restored file flies to: its folder in an open explorer, else My Files. */
export function flightTarget(folder: string): Element | null {
  if (typeof document === "undefined") return null;
  const tree = [
    ...document.querySelectorAll<HTMLElement>("[data-tree-path]"),
  ];
  // The deepest visible tree row that contains the folder.
  const row = tree
    .filter(
      (el) =>
        folder === el.dataset.treePath ||
        folder.startsWith(el.dataset.treePath + "\\"),
    )
    .sort(
      (a, b) =>
        (b.dataset.treePath?.length ?? 0) - (a.dataset.treePath?.length ?? 0),
    )[0];
  return (
    row ??
    document.querySelector('.task-tab[data-window-id="My Files"]') ??
    document.querySelector('.desktop-icon[data-icon="My Files"]')
  );
}
