import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { appItems, viewOf } from "../../content/visibility";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { browserHistory } from "../../content/browser";
import AttachPicker from "../../engine/os/AttachPicker";
import { keyRecordingId } from "../../content";
import { pageAt, pageUrl } from "../../content/media";
import { useSearchReport } from "../../engine/os/useSearchReport";
export default function Driftwood({
  initialPage = "web_lowtide",
}: {
  initialPage?: string;
}) {
  const g = useGame(),
    [query, setQuery] = useState(""),
    [url, setUrl] = useState("lowtidepod.com"),
    [selected, setSelected] = useState(initialPage),
    // Back/Forward: visited page ids ("offline" for the lost-at-sea page).
    [trail, setTrail] = useState<{ ids: string[]; at: number }>({
      ids: [initialPage],
      at: 0,
    }),
    [mode, setMode] = useState("Bookmarks"),
    [attached, setAttached] = useState<string[]>([]),
    [tip, setTip] = useState("");
  const pages = appItems("Driftwood", viewOf(g)),
    filtered = pages.filter((i) =>
      `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
    ),
    current = pages.find((i) => i.id === selected),
    // History, newest first. A visit to a page the player can't see yet is
    // left out; visits with no cached copy open the offline page.
    visits = browserHistory
      .filter((v) => !v.contentId || pages.some((p) => p.id === v.contentId))
      .reverse();
  useSearchReport("Driftwood", query);
  /** Show a page (or the offline page) and remember it for Back/Forward. */
  function show(id: string, address: string) {
    setSelected(id);
    setUrl(address);
    setTrail((t) => {
      const ids = [...t.ids.slice(0, t.at + 1), id];
      return { ids, at: ids.length - 1 };
    });
    if (id !== "offline") g.openEvidence(id);
  }
  /** The address bar loads exact cached addresses only. */
  function navigate(value: string) {
    const page = pageAt(pages, value);
    show(page?.id || "offline", value);
  }
  function step(by: number) {
    const at = trail.at + by;
    if (at < 0 || at >= trail.ids.length) return;
    const id = trail.ids[at],
      page = pages.find((p) => p.id === id);
    setTrail({ ...trail, at });
    setSelected(id);
    if (page) setUrl(pageUrl(page));
  }
  return (
    <div className="app-list-layout">
      <form
        className="app-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(url);
        }}
      >
        <button
          type="button"
          title="Back"
          aria-label="Back"
          disabled={trail.at === 0}
          onClick={() => step(-1)}
        >
          ←
        </button>
        <button
          type="button"
          title="Forward"
          aria-label="Forward"
          disabled={trail.at >= trail.ids.length - 1}
          onClick={() => step(1)}
        >
          →
        </button>
        <span className="local-label">DRIFTWOOD</span>
        <input
          aria-label="Cached website address"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit">Go</button>
        <button
          type="button"
          onClick={() => setMode(mode === "History" ? "Bookmarks" : "History")}
        >
          {mode === "History" ? "Bookmarks" : "History"}
        </button>
      </form>
      <div className="split-app">
        <aside className="browser-sidebar">
          <h3>{mode}</h3>
          <input
            data-app-search
            aria-label="Search browser history"
            placeholder="Search cached pages…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filtered.map((page) => (
            <button
              className={selected === page.id ? "selected" : ""}
              key={page.id}
              draggable
              onDragStart={(e) => startPinDrag(e, page)}
              onContextMenu={(e) => openContext(e, page, clickTarget(e))}
              onClick={() => show(page.id, pageUrl(page))}
            >
              {page.title}
              <small>{page.date.slice(0, 10)}</small>
            </button>
          ))}
          {mode === "History" && (
            <details className="history-visits">
              <summary>{visits.length} visits · Jun 2025–Feb 2026</summary>
              {visits
                .filter((v) =>
                  v.url.toLowerCase().includes(query.toLowerCase()),
                )
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => show(v.contentId ?? "offline", v.url)}
                  >
                    {v.date.slice(0, 16).replace("T", " ")} · {v.url}
                  </button>
                ))}
            </details>
          )}
        </aside>
        <div className="reading-pane cached-page">
          {current ? (
            <>
              <div className="cached-banner">
                SAVED COPY · Available offline · {current.date.slice(0, 10)}
              </div>
              <EvidenceReader item={current} />
              {current.id === "web_tips" && (
                <form
                  className="tips-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (g.gate("finalActions") && attached.length)
                      g.finish("press", attached.includes(keyRecordingId));
                    else if (!tip.trim())
                      g.toast("Tell the newsroom what you found first.");
                    else
                      g.toast(
                        "Thanks. Tips without supporting files are queued for review.",
                      );
                  }}
                >
                  <h2>Submit a tip</h2>
                  <textarea
                    aria-label="Tip details"
                    placeholder="What should the newsroom know?"
                    value={tip}
                    onChange={(e) => setTip(e.target.value)}
                  />
                  <h3>Attachments</h3>
                  <AttachPicker value={attached} onChange={setAttached} />
                  <button className="primary" type="submit">
                    Submit to the newsroom →
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="app-empty">
              <div className="bobbing-boat" aria-hidden="true">
                <i />
              </div>
              <h1>Driftwood is lost at sea.</h1>
              <p>This page isn’t in Wren’s offline cache.</p>
              <button onClick={() => navigate("lowtidepod.com")}>
                Sail home
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
