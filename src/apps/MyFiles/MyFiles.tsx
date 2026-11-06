import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { content, visibleContent } from "../../content";
import { ContentItem } from "../../content/types";
import { evidenceById } from "../../content/evidence";
import { Icon } from "../../engine/sprites/PixelSprite";
import { EvidenceReader } from "../AppRouter";
export default function MyFiles({
  bin = false,
  open,
}: {
  bin?: boolean;
  open: (app: string, id?: string, title?: string) => void;
}) {
  const g = useGame(),
    [folder, setFolder] = useState(bin ? "Deleted files" : "Home"),
    [query, setQuery] = useState(""),
    [details, setDetails] = useState(false),
    [selected, setSelected] = useState<ContentItem | null>(null);
  const relevant = content.filter(
    (i) =>
      ["My Files", "Notes", "Tally", "Waveline", "Snapshots"].includes(i.app) &&
      i.chapter <= g.chapter &&
      (!i.requires || g.mounted) &&
      (!i.hidden || g.flags.includes("showHidden")) &&
      (i.id !== "E_AGEPROG" || g.flags.includes("showHidden")) &&
      (i.id !== "listener" || g.flags.includes("listenerAppeared")) &&
      (!i.id.startsWith("episode") || g.flags.includes("recovered")),
  );
  // Folders that only exist once something is in them.
  const occupied = (f: string) => relevant.some((i) => i.folder === f);
  const folders = [
    "Home",
    "Desktop",
    "Documents",
    "LOW TIDE",
    "recovery",
    "Pictures",
    "Downloads",
    ...(occupied("Afterword_Intake") ? ["Afterword_Intake"] : []),
    ...(g.flags.includes("showHidden") ? ["Hidden"] : []),
    ...(g.mounted ? ["T:"] : []),
  ];
  const binItems = visibleContent(
    "Recycle Bin",
    g.chapter,
    g.flags,
    g.mounted,
    g.wipeSeconds,
  );
  const ordinary = relevant.filter(
    (i) =>
      !i.evidenceId &&
      !["T:", "Hidden"].includes(i.folder) &&
      i.id !== "listener",
  );
  const deleted: ContentItem[] = [
    ...binItems,
    ...Array.from({ length: Math.max(0, 312 - binItems.length) }, (_, i) => ({
      ...ordinary[i % Math.max(1, ordinary.length)],
      id: "deleted_" + i,
      title: `${ordinary[i % Math.max(1, ordinary.length)]?.title || "Archive note"} · copy ${Math.floor(i / Math.max(1, ordinary.length)) + 1}`,
      date: "2026-02-07T01:47:00",
      folder: "Deleted files",
    })),
  ];
  const all = bin ? deleted : relevant;
  const filtered = all.filter(
    (i) =>
      (bin ||
        folder === "Home" ||
        (folder === "Documents" && i.app === "My Files") ||
        (folder === "Pictures" && i.app === "Snapshots") ||
        (folder === "recovery" && i.app === "Tally") ||
        (folder === "LOW TIDE" &&
          (i.app === "Waveline" || i.folder.includes("LOW TIDE"))) ||
        i.folder === folder) &&
      `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
  );
  function read(i: ContentItem) {
    if (i.id === "tidepool_volume") {
      open("TIDEPOOL");
      return;
    }
    setSelected(i);
    if (i.id === "priya_scratch") g.readPriya("scratch");
    g.openEvidence(i.id);
  }
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <button
          onClick={() => {
            setSelected(null);
            setFolder(bin ? "Deleted files" : "Home");
          }}
        >
          ← Back
        </button>
        <button onClick={() => setSelected(null)}>↑ Up</button>
        <button onClick={() => setDetails(!details)}>
          {details ? "Icons" : "Details"}
        </button>
        {bin ? (
          <button
            disabled={!g.toolAvailable("Recovery")}
            title="Requires Afterword Recovery"
            onClick={() => {
              g.flag("recovered");
              g.toast("312 items restored to their original folders.");
            }}
          >
            Restore All
          </button>
        ) : g.chapter >= 4 ? (
          <label className="tiny">
            <input
              type="checkbox"
              checked={g.flags.includes("showHidden")}
              onChange={(e) => {
                if (e.target.checked) g.flag("showHidden");
                else
                  useGame.setState((s) => ({
                    flags: s.flags.filter((f) => f !== "showHidden"),
                  }));
              }}
            />
            Show hidden
          </label>
        ) : null}
        <input
          aria-label="Search files"
          placeholder="Search this device…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="address-bar">
        {bin
          ? "Recycle Bin"
          : folder === "T:"
            ? "T:\\"
            : `C:\\Users\\wren\\${folder === "Home" ? "" : folder + "\\"}`}
      </div>
      <div className="split-app">
        <aside className="app-sidebar">
          {(bin ? ["Deleted files"] : folders).map((f) => (
            <button
              key={f}
              className={f === folder ? "selected" : ""}
              onClick={() => {
                setFolder(f);
                setSelected(null);
              }}
            >
              <Icon name="My Files" size={16} /> {f}
            </button>
          ))}
        </aside>
        <div className="file-pane">
          {selected ? (
            <>
              <div className="file-actions">
                {bin && (
                  <button
                    disabled={!g.toolAvailable("Recovery")}
                    onClick={() => {
                      g.flag("recovered");
                      if (selected.id === "priya_scratch")
                        g.readPriya("scratch");
                      g.toast("Restored to original location.");
                    }}
                  >
                    Restore
                  </button>
                )}
                <select
                  aria-label="Tag file"
                  value={g.tags[selected.id] || ""}
                  onChange={(e) => g.tag(selected.id, e.target.value)}
                >
                  <option value="">Tag…</option>
                  {[
                    "Personal",
                    "Financial",
                    "Sensitive",
                    "Keep for Family",
                    "Destroy",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                {selected.kind === "audio" && (
                  <button
                    onClick={() =>
                      open("Waveline", selected.id, selected.title)
                    }
                  >
                    Open in Waveline
                  </button>
                )}
                {selected.kind === "video" && (
                  <button
                    onClick={() => open("Reel", selected.id, selected.title)}
                  >
                    Play in Reel
                  </button>
                )}
              </div>
              <EvidenceReader item={selected} />
              {selected.id === "E_AGEPROG" && (
                <div className="padded">
                  <button onClick={() => g.pin("E_AGEPROG")}>
                    Pin comparison portrait
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {!bin && folder === "Home" && !query && (
                <div className="folder-grid">
                  {folders
                    .filter((f) => f !== "Home")
                    .map((f) => (
                      <button
                        key={f}
                        onDoubleClick={() => setFolder(f)}
                        onClick={() => setFolder(f)}
                      >
                        <Icon name="My Files" size={40} />
                        <span>{f}</span>
                      </button>
                    ))}
                </div>
              )}
              {details && (
                <div className="file-row file-column-head">
                  <span>Name</span>
                  <small>{bin ? "Date deleted" : "Modified"}</small>
                  <small>Type</small>
                </div>
              )}
              <div className={details ? "file-details" : "file-grid"}>
                {filtered.slice(0, bin ? 312 : 250).map((i) => (
                  <button
                    key={i.id}
                    className={details ? "file-row" : "file-icon"}
                    onClick={() => read(i)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (i.evidenceId) g.pin(i.evidenceId);
                    }}
                  >
                    <Icon
                      name={
                        i.app === "Snapshots"
                          ? "Snapshots"
                          : i.kind === "audio"
                            ? "Waveline"
                            : i.kind === "video"
                              ? "Reel"
                              : i.kind === "pdf"
                                ? "Notes"
                                : i.app
                      }
                      size={details ? 23 : 35}
                    />
                    <span>{i.title}</span>
                    {details && (
                      <>
                        <small>{i.date.replace("T", " ")}</small>
                        <small>{i.kind || "text"}</small>
                      </>
                    )}
                  </button>
                ))}
              </div>
              <div className="file-summary">
                {filtered.length} objects ·{" "}
                {g.flags.includes("recovered")
                  ? "Recovered items available"
                  : "Local device inventory"}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
