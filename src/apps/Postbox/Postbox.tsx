import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import { EvidenceReader } from "../AppRouter";
export default function Postbox() {
  const g = useGame(),
    [folder, setFolder] = useState("Inbox"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [attachment, setAttachment] = useState(false);
  const all = visibleContent(
      "Postbox",
      g.chapter,
      g.flags,
      g.mounted,
      g.wipeSeconds,
    ),
    items = all
      .filter(
        (i) =>
          (query || i.folder === folder) &&
          `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
      )
      .filter(
        (i) =>
          i.id !== "E_PORT_ELLERY_IP" ||
          g.toolAvailable("Metadata Inspector") ||
          g.chapter >= 6,
      );
  const current = all.find((i) => i.id === selected);
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <button
          onClick={() => {
            setFolder("Drafts");
            setSelected("E_OWEN_DRAFT");
          }}
        >
          Drafts
        </button>
        <input
          aria-label="Search Postbox"
          placeholder="Search sender, subject, or words…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          title="Postbox settings → Rules"
          onClick={() => {
            setFolder("Rules");
            setQuery("");
          }}
        >
          Settings · Rules
        </button>
      </div>
      <div className="split-app">
        <aside className="app-sidebar">
          <h3>Postbox</h3>
          {[
            "Inbox",
            "Sent",
            "Drafts",
            "Scheduled",
            "Junk",
            "Archive",
            "Rules",
          ].map((f) => (
            <button
              className={folder === f ? "selected" : ""}
              key={f}
              onClick={() => {
                setFolder(f);
                setQuery("");
                setSelected("");
              }}
            >
              {f}{" "}
              <small>{all.filter((i) => i.folder === f).length || ""}</small>
            </button>
          ))}
          <small>All mail is cached locally.</small>
        </aside>
        <div className="item-list">
          {items.map((i) => (
            <button
              className={`item ${selected === i.id ? "selected" : ""}`}
              key={i.id}
              onClick={() => {
                setSelected(i.id);
                g.openEvidence(i.id);
              }}
            >
              <strong>{i.title}</strong>
              <small>{i.date.slice(0, 10)}</small>
              <span>{i.body.slice(0, 90)}</span>
            </button>
          ))}
        </div>
        <div className="reading-pane">
          {current ? (
            <>
              <EvidenceReader item={current} />
              {current.id === "E_OWEN_DRAFT" && (
                <div
                  className="draft-composer"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.getData("text/plain") === "testimony")
                      setAttachment(true);
                  }}
                >
                  <h3>Attachments</h3>
                  {attachment ? (
                    <p className="attachment">
                      callie_testimony.wav{" "}
                      <button onClick={() => setAttachment(false)}>×</button>
                    </p>
                  ) : (
                    <p>No attachment. The original file was removed.</p>
                  )}
                  <button
                    disabled={!g.mounted}
                    onClick={() => setAttachment(true)}
                  >
                    Attach → T: / callie_testimony.wav
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      if (!g.mounted)
                        g.toast("The recording is still missing.");
                      else g.finish("owen", attachment);
                    }}
                  >
                    Send to Owen →
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="app-empty">
              <h2>A little piece of someone’s life.</h2>
              <p>
                {folder === "Scheduled"
                  ? "No scheduled mail."
                  : "Select a message to read."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
