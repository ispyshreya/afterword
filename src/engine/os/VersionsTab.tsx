import { useEffect, useRef, useState } from "react";
import { content, revealedFlag } from "../../content";
import { dateTimeLabel } from "../../content/dates";
import {
  VERSIONS_TOOL,
  versionKey,
  versionsOf,
  VersionRow,
} from "../../content/versions";
import { ContentItem } from "../../content/types";
import { useGame } from "../state/store";

/**
 * Properties > Previous versions (Bramble OS keeps older saves of a
 * document, content/versions.ts). The list shows every earlier version,
 * newest first. Open shows one read-only inside the dialog; Copy copies its
 * text; Restore puts it in place (the version it replaces stays listed, so
 * a restore can always be undone). Most files have nothing to show.
 */
export function VersionsTab({ fileId }: { fileId: string }) {
  const g = useGame();
  const rows = versionsOf(fileId, g);
  const [selected, setSelected] = useState<string | null>(null),
    [opened, setOpened] = useState<string | null>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const row = rows.find((r) => r.id === (opened ?? selected)) ?? null;
  const viewing = opened ? rows.find((r) => r.id === opened) ?? null : null;
  // A version that left the list (restored) closes, back to the list.
  useEffect(() => {
    if (opened && !viewing) setOpened(null);
    if (selected && !rows.some((r) => r.id === selected)) setSelected(null);
  });
  useEffect(() => {
    if (viewing) textRef.current?.focus({ preventScroll: true });
  }, [viewing?.id]);
  const open = (r: VersionRow) => {
    setOpened(r.id);
    g.useTool(VERSIONS_TOOL, versionKey(fileId, r.id));
  };
  const copy = (r: VersionRow) =>
    void navigator.clipboard
      ?.writeText(r.body)
      .then(() => g.toast("Text copied."))
      .catch(() => g.toast("Select the text to copy it."));
  const restore = (r: VersionRow) => {
    g.restoreVersion(fileId, r.id);
    g.toast(`Restored the version from ${dateTimeLabel(r.date)}.`);
    setOpened(null);
    setSelected(null);
    requestAnimationFrame(() =>
      listRef.current
        ?.closest(".properties-dialog")
        ?.querySelector<HTMLElement>("#props-tab-versions")
        ?.focus({ preventScroll: true }),
    );
  };
  // The reading of a save that the story brings out, pinnable once it has.
  const reading: ContentItem | null = viewing
    ? content.find(
        (i) =>
          i.readingOf === fileId &&
          i.body === viewing.body &&
          g.flags.includes(revealedFlag(i.id)),
      ) ?? null
    : null;
  return (
    <div
      role="tabpanel"
      id="props-panel-versions"
      aria-labelledby="props-tab-versions"
      className="versions-panel"
      ref={listRef}
    >
      {viewing ? (
        <div className="version-open">
          <p className="version-caption">
            <strong>{viewing.name}</strong>
            <span>
              {dateTimeLabel(viewing.date)} · opened read-only
            </span>
          </p>
          <div
            ref={textRef}
            className="version-text"
            tabIndex={0}
            role="document"
            aria-label={`${viewing.name}, version from ${dateTimeLabel(viewing.date)}`}
          >
            {viewing.body}
          </div>
          <div className="row version-actions">
            <button onClick={() => setOpened(null)}>Back to versions</button>
            <button onClick={() => copy(viewing)}>Copy</button>
            {reading && <ReadingPin item={reading} />}
            <button onClick={() => restore(viewing)}>Restore</button>
          </div>
        </div>
      ) : rows.length ? (
        <>
          <p className="versions-intro">
            Previous versions come from Bramble’s saved copies of this file.
          </p>
          <div className="version-list" role="group" aria-label="File versions">
            <div className="version-row version-head" aria-hidden="true">
              <span>Name</span>
              <span>Date modified</span>
            </div>
            {rows.map((r) => (
              <button
                key={r.id}
                data-version={r.id}
                className={`version-row ${r.id === selected ? "selected" : ""}`}
                aria-pressed={r.id === selected}
                onClick={() => setSelected(r.id)}
                onDoubleClick={() => open(r)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && r.id === selected) {
                    e.preventDefault();
                    open(r);
                  }
                }}
              >
                <span>{r.name}</span>
                <span>{dateTimeLabel(r.date)}</span>
              </button>
            ))}
          </div>
          <div className="row version-actions">
            <button disabled={!row} onClick={() => row && open(row)}>
              Open
            </button>
            <button disabled={!row} onClick={() => row && copy(row)}>
              Copy
            </button>
            <button disabled={!row} onClick={() => row && restore(row)}>
              Restore
            </button>
          </div>
        </>
      ) : (
        <p className="versions-empty">
          There are no previous versions available.
        </p>
      )}
    </div>
  );
}

/**
 * Pin the reading of the opened version (the same action as everywhere);
 * named apart from the dialog's own Pin button, which pins the file.
 */
function ReadingPin({ item }: { item: ContentItem }) {
  const pinned = useGame((s) => s.evidence.includes(item.id));
  const g = useGame();
  return (
    <button
      onClick={() => (pinned ? g.unpin(item.id) : g.pin(item.id, item))}
    >
      {pinned ? "Unpin this version" : "Pin this version"}
    </button>
  );
}
