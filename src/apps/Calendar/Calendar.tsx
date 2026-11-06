import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { calendar } from "../../content/calendar";
import { visibleContent } from "../../content";
import { ContentItem } from "../../content/types";
import { EvidenceReader } from "../AppRouter";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
export default function Calendar() {
  const g = useGame(),
    [month, setMonth] = useState("2026-02"),
    [shared, setShared] = useState(false),
    [selected, setSelected] = useState("");
  // Everything on the shared layer renders alike, whatever it holds.
  const sharedLayer: ContentItem[] = visibleContent(
    "Calendar",
    g.chapter,
    g.flags,
  ).filter((e) => e.folder === "Tess");
  const events = [...calendar, ...(shared ? sharedLayer : [])];
  const relevant = events.filter((e) => e.date.startsWith(month));
  const current = events.find((e) => e.id === selected);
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
            onChange={(e) => {
              setShared(e.target.checked);
              setSelected("");
            }}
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
                  .filter((e) => e.date.slice(0, 10) === date)
                  .map((e) => (
                    <button
                      key={e.id}
                      className={e.folder === "Tess" ? "shared-event" : ""}
                      draggable
                      onDragStart={(ev) => startPinDrag(ev, e)}
                      onContextMenu={(ev) => openContext(ev, e)}
                      onClick={() => setSelected(e.id)}
                    >
                      {e.title}
                    </button>
                  ))}
              </div>
            );
          },
        )}
      </div>
      {current && <EvidenceReader item={current} />}
    </div>
  );
}
