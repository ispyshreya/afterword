import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import { EvidenceReader } from "../AppRouter";
import { browserHistory } from "../../content/browser";
export default function Driftwood() {
  const g = useGame(),
    [query, setQuery] = useState(""),
    [url, setUrl] = useState("lowtidepod.com"),
    [selected, setSelected] = useState("web_lowtide"),
    [mode, setMode] = useState("Bookmarks"),
    [attached, setAttached] = useState<string[]>([]),
    [tip, setTip] = useState("");
  const pages = visibleContent(
      "Driftwood",
      g.chapter,
      g.flags,
      g.mounted,
      g.wipeSeconds,
    ),
    filtered = pages.filter((i) =>
      `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
    ),
    current = pages.find((i) => i.id === selected);
  function navigate(value: string) {
    setUrl(value);
    const q = value
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "")
      .toLowerCase();
    const page = pages.find(
      (i) =>
        i.title.toLowerCase().includes(q) || i.body.toLowerCase().includes(q),
    );
    setSelected(page?.id || "offline");
    if (page) g.openEvidence(page.id);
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
          onClick={() => {
            setSelected("web_lowtide");
            setUrl("lowtidepod.com");
          }}
        >
          ←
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
            aria-label="Search browser history"
            placeholder="Search cached pages…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filtered.map((page) => (
            <button
              className={selected === page.id ? "selected" : ""}
              key={page.id}
              onClick={() => {
                setSelected(page.id);
                setUrl(
                  page.title.includes(".")
                    ? page.title
                    : page.id === "E_BANGOR_2010"
                      ? "bangordailynews.com/2010/voss-death"
                      : page.id === "E_KEYNOTE_WATCH"
                        ? "afterword.com/blog/five-years"
                        : "Cached: " + page.title,
                );
                g.openEvidence(page.id);
              }}
            >
              {page.title}
              <small>{page.date.slice(0, 10)}</small>
            </button>
          ))}
          {mode === "History" && (
            <details className="history-visits">
              <summary>150 cached visits · Jun 2025–Feb 2026</summary>
              {browserHistory
                .filter((v) =>
                  v.url.toLowerCase().includes(query.toLowerCase()),
                )
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setSelected(v.contentId);
                      setUrl(v.url);
                    }}
                  >
                    {v.date.slice(0, 10)} · {v.url}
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
                    if (g.mounted && attached.length)
                      g.finish(
                        "press",
                        attached.includes("callie_testimony.wav"),
                      );
                    else
                      g.toast("Attach recovered materials before submitting.");
                  }}
                >
                  <h2>Submit a tip</h2>
                  <textarea
                    aria-label="Tip details"
                    placeholder="What should the newsroom know?"
                    value={tip}
                    onChange={(e) => setTip(e.target.value)}
                  />
                  <h3>Attach recovered files</h3>
                  {["callie_testimony.wav", "dossier.pdf", "hi.mp4"].map(
                    (name) => (
                      <label key={name}>
                        <input
                          type="checkbox"
                          disabled={!g.mounted}
                          checked={attached.includes(name)}
                          onChange={() =>
                            setAttached((a) =>
                              a.includes(name)
                                ? a.filter((x) => x !== name)
                                : [...a, name],
                            )
                          }
                        />
                        {name}
                      </label>
                    ),
                  )}
                  <button className="primary" type="submit">
                    Submit to the newsroom →
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="app-empty">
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
