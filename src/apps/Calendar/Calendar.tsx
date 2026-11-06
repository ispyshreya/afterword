import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { calendar } from "../../content/calendar";
import { evidenceById } from "../../content/evidence";
import { EvidenceReader } from "../AppRouter";
export default function Calendar() {
  const g = useGame(),
    [month, setMonth] = useState("2026-02"),
    [shared, setShared] = useState(false),
    [selected, setSelected] = useState("");
  const relevant = calendar.filter((e) => e.date.startsWith(month));
  return (
    <div className="calendar-app padded">
      <div className="row">
        <h1>Calendar</h1>
        <input
          aria-label="Calendar month"
          type="month"
          min="2025-06"
          max="2026-02"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={shared}
            onChange={(e) => setShared(e.target.checked)}
          />
          Tess’s shared calendar
        </label>
      </div>
      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <strong key={d}>{d}</strong>
        ))}
        {Array.from(
          { length: new Date(month + "-01T12:00:00").getDay() },
          (_, i) => (
            <div key={"blank" + i} />
          ),
        )}
        {Array.from(
          {
            length: new Date(
              Number(month.slice(0, 4)),
              Number(month.slice(5)),
              0,
            ).getDate(),
          },
          (_, i) => {
            const day = String(i + 1).padStart(2, "0"),
              date = month + "-" + day;
            return (
              <div key={day}>
                <span>{i + 1}</span>
                {relevant
                  .filter((e) => e.date === date)
                  .map((e) => (
                    <button key={e.id} onClick={() => setSelected(e.id)}>
                      {e.title}
                    </button>
                  ))}
                {shared && date === "2026-02-07" && g.chapter >= 5 && (
                  <button
                    className="shared-event"
                    onClick={() => setSelected("E_TESS_RIDESHARE")}
                  >
                    Tess · rideshare receipt
                  </button>
                )}
                {date === "2026-02-10" && <small>Ep 9 — The Lantern</small>}
              </div>
            );
          },
        )}
      </div>
      {selected &&
        (selected === "E_TESS_RIDESHARE" ? (
          <EvidenceReader item={evidenceById[selected]} />
        ) : (
          <EvidenceReader item={calendar.find((e) => e.id === selected)!} />
        ))}
      {shared && g.chapter >= 5 && (
        <button onClick={() => setSelected("E_TESS_RIDESHARE")}>
          Feb 7 · Tess’s rideshare receipt →
        </button>
      )}
    </div>
  );
}
