import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { canon } from "../../content/canon";
import { evidenceById } from "../../content/evidence";
import { EvidenceReader } from "../AppRouter";
export default function Tally() {
  const g = useGame(),
    [comment, setComment] = useState(false),
    [start, setStart] = useState(700);
  return (
    <div className="tally">
      <div className="app-toolbar">
        <span className="local-label">TALLY / days.xlsx</span>
        <button onClick={() => setStart(start === 0 ? 700 : 0)}>
          {start === 0 ? "Last rows" : "First rows"}
        </button>
        <button onClick={() => g.pin("E_DAY749")}>Pin Day 749</button>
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
        <tbody>
          {Array.from({ length: start === 0 ? 55 : 50 }, (_, i) => {
            const n = start + i,
              d = new Date(canon.dates.sobriety + "T12:00:00");
            d.setDate(d.getDate() + n);
            return (
              <tr key={n} className={n === 749 ? "last-day" : ""}>
                <td>{n + 1}</td>
                <td>{n}</td>
                <td>{d.toISOString().slice(0, 10)}</td>
                <td>
                  {n === 749
                    ? "rough week. didn't drink. proud of me."
                    : n === 0
                      ? "showed up."
                      : n % 50 === 0
                        ? "little number. big feeling."
                        : n % 7 === 0
                          ? "meeting. coffee. home."
                          : "still here."}
                  {n === 749 && g.chapter >= 3 && (
                    <button
                      title="Cell comment"
                      onClick={() => {
                        setComment(!comment);
                        g.readPriya("cell");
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
      <EvidenceReader item={evidenceById.E_DAY749} />
    </div>
  );
}
