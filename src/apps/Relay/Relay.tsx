import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import { EvidenceReader } from "../AppRouter";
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
            <div
              className={`relay-message ${i.body.startsWith("WREN:") ? "from-wren" : ""}`}
              key={i.id}
            >
              <small>{i.date.replace("T", " · ")}</small>
              {i.evidenceId ? <EvidenceReader item={i} /> : <p>{i.body}</p>}
              {i.meta && g.toolAvailable("Metadata Inspector") && (
                <small>Sent via {i.meta["Sent via"] || "Phone"}</small>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <p className="padded">No matching messages.</p>
          )}
        </div>
      </div>
    </div>
  );
}
