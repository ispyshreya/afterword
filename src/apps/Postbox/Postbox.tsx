import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { mountedDriveFiles, keyRecordingId } from "../../content";
import { postboxItems, viewOf } from "../../content/visibility";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import AttachPicker from "../../engine/os/AttachPicker";
import { draftSendState } from "../../content/sending";
import { draftSendAction } from "../../content/media";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { newsKey } from "../../content/news";
import { useRovingFocus } from "../../engine/os/keyboard";
import { useSearchReport } from "../../engine/os/useSearchReport";
export default function Postbox({
  initialFolder = "Inbox",
  initialSelected = "",
}: {
  initialFolder?: string;
  initialSelected?: string;
}) {
  const g = useGame(),
    [folder, setFolder] = useState(initialFolder),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(initialSelected),
    [attachments, setAttachments] = useState<Record<string, string[]>>({});
  const all = postboxItems(viewOf(g)),
    // Newest first, like any mail client.
    items = all
      .filter(
        (i) =>
          (query || i.folder === folder) &&
          `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  const current = all.find((i) => i.id === selected);
  const isNew = (id: string) => g.fresh.includes(newsKey("Postbox", id));
  useSearchReport("Postbox", query);
  const roving = useRovingFocus(items.map((i) => i.id));
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <button
          onClick={() => {
            setFolder("Drafts");
            setSelected("");
            setQuery("");
          }}
        >
          Drafts
        </button>
        <input
          data-app-search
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
              {all.some((i) => i.folder === f && isNew(i.id)) && <NewsDot />}
            </button>
          ))}
          <small>All mail is cached locally.</small>
        </aside>
        <div className="item-list" {...roving.listProps}>
          {items.map((i) => (
            <button
              className={`item ${selected === i.id ? "selected" : ""} ${isNew(i.id) ? "is-new" : ""}`}
              key={i.id}
              {...newsProps(isNew(i.id))}
              {...roving.itemProps(i.id)}
              draggable
              onDragStart={(e) => startPinDrag(e, i)}
              onContextMenu={(e) => openContext(e, i, clickTarget(e))}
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
              {current.folder === "Drafts" && (
                <DraftComposer
                  draftId={current.id}
                  value={attachments[current.id] || []}
                  onChange={(ids) =>
                    setAttachments((a) => ({ ...a, [current.id]: ids }))
                  }
                />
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
function DraftComposer({
  draftId,
  value,
  onChange,
}: {
  draftId: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const g = useGame();
  const send = draftSendState(draftId, g);
  const noteId = `send-note-${draftId}`;
  return (
    <div
      className="draft-composer"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain");
        if (mountedDriveFiles(g.mounted).some((f) => f.id === id))
          onChange(value.includes(id) ? value : [...value, id]);
      }}
    >
      <h3>Attachments</h3>
      <AttachPicker value={value} onChange={onChange} />
      <button
        className="primary"
        disabled={!send.ready}
        title={send.note}
        aria-describedby={noteId}
        onClick={() => {
          const action = draftSendAction(draftId);
          if (action && send.ready)
            g.finish(action, value.includes(keyRecordingId));
        }}
      >
        Send
      </button>
      <p
        id={noteId}
        className={`send-note ${send.ready ? "ready" : ""}`}
        role="status"
      >
        {send.note}
      </p>
    </div>
  );
}
