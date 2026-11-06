import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import { ContentItem } from "../../content/types";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";

/** One text message. Every message renders the same way, whatever it holds. */
export function RelayMessage({
  item,
  showDevice,
}: {
  item: ContentItem;
  showDevice: boolean;
}) {
  const openEvidence = useGame((s) => s.openEvidence);
  useEffect(() => {
    openEvidence(item.id);
  }, [item.id]);
  return (
    <div
      className={`relay-message ${item.body.startsWith("WREN:") ? "from-wren" : ""}`}
      data-item={item.id}
      draggable
      onDragStart={(e) => startPinDrag(e, item)}
      onContextMenu={(e) => openContext(e, item)}
    >
      <small>{item.date.replace("T", " · ")}</small>
      <p>{item.body}</p>
      {showDevice && (
        <small>Sent via {item.meta?.["Sent via"] || "Phone"}</small>
      )}
    </div>
  );
}
export default function Relay() {
  const g = useGame(),
    [thread, setThread] = useState("Tess"),
    [query, setQuery] = useState("");
  const all = visibleContent(
      "Relay",
      g.chapter,
      g.flags,
      g.mounted,
      g.wipeSeconds,
    ),
    items = all
      .filter(
        (i) =>
          (query || i.folder === thread) &&
          `${i.body} ${i.title}`.toLowerCase().includes(query.toLowerCase()),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <h3>Relay</h3>
        <input
          aria-label="Search Relay"
          placeholder="Search all messages…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="local-label">PHONE SYNC · CACHED</span>
      </div>
      <div className="split-app">
        <aside className="app-sidebar">
          {[
            "Tess",
            "Devan",
            "Mom",
            "Dr. Lena Okafor",
            "Sam",
            "low tide crew",
            "unknown number",
          ].map((t) => (
            <button
              className={t === thread ? "selected" : ""}
              key={t}
              onClick={() => {
                setThread(t);
                setQuery("");
              }}
            >
              {t}
            </button>
          ))}
        </aside>
        <div className="relay-thread">
          <div className="relay-thread-heading">
            <h2>{thread}</h2>
            <select
              aria-label="Tag thread"
              value={g.tags[thread] || ""}
              onChange={(e) => {
                g.tag(thread, e.target.value);
                if (g.chapter >= 2) g.flag("threadTagged");
              }}
            >
              <option value="">Tag thread…</option>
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
          </div>
          {items.map((i) => (
            <RelayMessage
              key={i.id}
              item={i}
              showDevice={g.toolAvailable("Metadata Inspector")}
            />
          ))}
          {items.length === 0 && (
            <p className="padded">No matching messages.</p>
          )}
        </div>
      </div>
    </div>
  );
}
