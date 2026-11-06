import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import { EvidenceReader } from "../AppRouter";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
export default function Notes({ open }: { open: (app: string) => void }) {
  const g = useGame(),
    [selected, setSelected] = useState("");
  const all = visibleContent(
      "Notes",
      g.chapter,
      g.flags,
      g.mounted,
      g.wipeSeconds,
    ),
    current = all.find((i) => i.id === selected);
  return (
    <div className="split-app notes-app">
      <aside className="notes-sidebar">
        <h2>Notes</h2>
        <small>WREN’S LITTLE CHAOS</small>
        {all.map((n) => (
          <button
            className={selected === n.id ? "selected" : ""}
            key={n.id}
            draggable
            onDragStart={(e) => startPinDrag(e, n)}
            onContextMenu={(e) => openContext(e, n)}
            onClick={() => setSelected(n.id)}
          >
            {n.title}
          </button>
        ))}
        {g.chapter >= 5 && !g.flags.includes("sessionDecrypted") && (
          <button onClick={() => setSelected("locked")}>
            ▣ Session notes — T (Nov 9)
          </button>
        )}
      </aside>
      <div className="reading-pane">
        {selected === "locked" ? (
          <div className="password-app">
            <h1>A private conversation.</h1>
            <p>
              This note is encrypted. Wren left a reminder on the Corkboard.
            </p>
            <button
              disabled={!g.toolAvailable("Decryptor")}
              onClick={() => open("Decryptor")}
            >
              Open Decryptor
            </button>
          </div>
        ) : current ? (
          <EvidenceReader item={current} />
        ) : (
          <div className="padded">
            <h1 className="handwriting">Notes to myself.</h1>
            <p>Not everything needs to be an episode.</p>
          </div>
        )}
      </div>
    </div>
  );
}
