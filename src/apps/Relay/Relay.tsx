import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { appItems, viewOf } from "../../content/visibility";
import { ContentItem } from "../../content/types";
import {
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import {
  FocusProps,
  standaloneFocus,
  useRovingFocus,
} from "../../engine/os/keyboard";
import { useSearchReport } from "../../engine/os/useSearchReport";
import { VoiceMessageBody } from "./VoiceMessage";
import { isVoiceMessage } from "../../content/media";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { newsKey } from "../../content/news";

/**
 * One message. Every message renders the same way, whatever it holds; a
 * voice message adds its player above the transcript. Every message takes
 * keyboard focus (one tab stop per thread, arrows between messages); Enter,
 * the context-menu key or Shift+F10 opens its menu.
 */
export function RelayMessage({
  item,
  showDevice,
  focus = standaloneFocus,
}: {
  item: ContentItem;
  showDevice: boolean;
  focus?: FocusProps;
}) {
  const openEvidence = useGame((s) => s.openEvidence);
  useEffect(() => {
    openEvidence(item.id);
  }, [item.id]);
  return (
    <div
      className={`relay-message ${item.body.startsWith("WREN:") ? "from-wren" : ""}`}
      data-item={item.id}
      {...focus}
      draggable
      onDragStart={(e) => startPinDrag(e, item)}
      onContextMenu={(e) => openContext(e, item)}
      onKeyDown={menuOnEnter}
    >
      <small>{item.date.replace("T", " · ")}</small>
      {/* Voice messages (texts, memos, voicemail) play as audio bubbles. */}
      {isVoiceMessage(item) ? (
        <VoiceMessageBody item={item} />
      ) : (
        <p>{item.body}</p>
      )}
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
  const all = appItems("Relay", viewOf(g)),
    items = all
      .filter(
        (i) =>
          (query || i.folder === thread) &&
          `${i.body} ${i.title}`.toLowerCase().includes(query.toLowerCase()),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  useSearchReport("Relay", query);
  // A thread with messages that arrived since it was last read.
  const threadIsNew = (t: string) =>
    all.some((i) => i.folder === t && g.fresh.includes(newsKey("Relay", i.id)));
  const roving = useRovingFocus(items.map((i) => i.id));
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <h3>Relay</h3>
        <input
          data-app-search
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
              {...newsProps(threadIsNew(t))}
              onClick={() => {
                setThread(t);
                setQuery("");
              }}
            >
              {t}
              {threadIsNew(t) && <NewsDot />}
            </button>
          ))}
        </aside>
        <div className="relay-thread" {...roving.listProps}>
          <div className="relay-thread-heading">
            <h2>{thread}</h2>
            <select
              aria-label="Tag thread"
              value={g.tags[thread] || ""}
              onChange={(e) => g.tag(thread, e.target.value, "Relay")}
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
              focus={roving.itemProps(i.id)}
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
