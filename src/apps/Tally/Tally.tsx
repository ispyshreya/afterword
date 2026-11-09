import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { tallyItems, viewOf } from "../../content/visibility";
import { EvidenceReader } from "../AppRouter";
import { dayCountCommentId } from "../../content/media";
import { dayNote, tallyRowItem } from "../../content/pins";
import {
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { useRovingFocus } from "../../engine/os/keyboard";

export default function Tally() {
  const g = useGame(),
    [comment, setComment] = useState(false),
    [start, setStart] = useState(700);
  const items = tallyItems(viewOf(g));
  const shownDays = Array.from(
    { length: start === 0 ? 55 : 50 },
    (_, i) => start + i,
  );
  const roving = useRovingFocus(shownDays.map(String));
  // The sheet goes when the remote wipe takes it.
  if (!items.length)
    return (
      <div className="app-empty" data-wiped>
        <h2>This sheet is no longer here.</h2>
        <p>It was removed from the device.</p>
      </div>
    );
  return (
    <div className="tally">
      <div className="app-toolbar">
        <span className="local-label">TALLY / days.xlsx</span>
        <button onClick={() => setStart(start === 0 ? 700 : 0)}>
          {start === 0 ? "Last rows" : "First rows"}
        </button>
        <span className="sheet-formula">Σ = DAYS(B750, B1)</span>
      </div>
      <div className="sheet-banner">
        <h2>one day at a time.</h2>
        <span>not a grade. a record.</span>
      </div>
      <table className="sheet">
        <thead>
          <tr>
            <th />
            <th>Day</th>
            <th>Date</th>
            <th>Note</th>
            <th>♥</th>
          </tr>
        </thead>
        <tbody {...roving.listProps}>
          {shownDays.map((n) => {
            const row = tallyRowItem(n),
              focus = roving.itemProps(String(n));
            return (
              <tr
                key={n}
                className={n === 749 ? "last-day" : ""}
                {...focus}
                draggable
                onDragStart={(e) => startPinDrag(e, row)}
                onContextMenu={(e) => openContext(e, row)}
                onKeyDown={menuOnEnter}
              >
                <td>{n + 1}</td>
                <td>{n}</td>
                <td>{row.date}</td>
                <td>
                  {dayNote(n)}
                  {n === 749 && g.gate("dayCountComment") && (
                    <button
                      title="Cell comment"
                      onClick={() => {
                        setComment(!comment);
                        g.openEvidence(dayCountCommentId);
                      }}
                    >
                      ◩
                    </button>
                  )}
                </td>
                <td>♥</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {comment && (
        <aside className="cell-comment">
          her count matters. someone should finish this. — P
        </aside>
      )}
      {items.map((item) => (
        <EvidenceReader key={item.id} item={item} />
      ))}
    </div>
  );
}
