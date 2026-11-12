import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import {
  appItems,
  closedNoteCards,
  viewOf,
} from "../../content/visibility";
import { timedNote } from "../../content/recovered";
import { newsKey } from "../../content/news";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { dateTimeLabel } from "../../content/dates";
import { desktopClock } from "../../engine/systems/clock";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
export default function Notes({ open }: { open: (app: string) => void }) {
  const g = useGame(),
    [selected, setSelected] = useState("");
  // The closed note's card shows the laptop clock: keep it to the minute.
  const minute = useGame((s) => Math.floor(s.playtimeSeconds / 60));
  const view = viewOf(g),
    all = appItems("Notes", view),
    cards = closedNoteCards(view);
  const isNew = (id: string) => g.fresh.includes(newsKey("Notes", id));
  // A closed note that has just opened shows as itself.
  const showing =
    selected === timedNote.card && !cards.includes(timedNote.card)
      ? timedNote.id
      : selected;
  const current = all.find((i) => i.id === showing);
  // Something that turns up while it is on screen has been seen.
  const shownNew = !!current && isNew(current.id);
  useEffect(() => {
    if (shownNew && current) g.seen(newsKey("Notes", current.id));
  }, [shownNew, current?.id]);
  return (
    <div className="split-app notes-app">
      <aside className="notes-sidebar">
        <h2>Notes</h2>
        <small>WREN’S LITTLE CHAOS</small>
        {all.map((n) => (
          <button
            className={showing === n.id ? "selected" : ""}
            key={n.id}
            {...newsProps(isNew(n.id))}
            draggable
            onDragStart={(e) => startPinDrag(e, n)}
            onContextMenu={(e) => openContext(e, n, clickTarget(e))}
            onClick={() => setSelected(n.id)}
          >
            {n.title}
            {isNew(n.id) && <NewsDot />}
          </button>
        ))}
        {cards.map((id) => (
          <button
            key={id}
            className={`closed-note ${showing === id ? "selected" : ""}`}
            {...newsProps(isNew(id))}
            onClick={() => {
              setSelected(id);
              g.openEvidence(id);
            }}
          >
            ▣ {timedNote.title}
            {isNew(id) && <NewsDot />}
          </button>
        ))}
        {g.gate("lockedSessionNote") && (
          <button onClick={() => setSelected("locked")}>
            ▣ Session notes — T (Nov 9)
          </button>
        )}
      </aside>
      <div className="reading-pane">
        {cards.includes(showing) ? (
          <div className="password-app closed-note-card" data-closed-note>
            <h1>This note has closed.</h1>
            <p>
              It closed itself at {dateTimeLabel(timedNote.closes)}. A timed
              note opens only before its closing time.
            </p>
            <p className="closed-note-clock">
              This laptop’s clock reads{" "}
              {dateTimeLabel(desktopClock(minute * 60, g.osClockOffset))}.
            </p>
            <button onClick={() => g.openEvidence(timedNote.card)}>
              Open note
            </button>
          </div>
        ) : selected === "locked" ? (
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
