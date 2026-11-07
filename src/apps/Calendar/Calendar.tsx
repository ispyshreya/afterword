import { daysInMonth, weekday } from "../../content/dates";
import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { calendarLayers, viewOf } from "../../content/visibility";
import { ContentItem } from "../../content/types";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
export default function Calendar() {
  const g = useGame(),
    [month, setMonth] = useState("2026-02"),
    [shared, setShared] = useState(false),
    [selected, setSelected] = useState("");
  // Everything on the shared layer renders alike, whatever it holds.
  const layers = calendarLayers(viewOf(g));
  const events: ContentItem[] = [
    ...layers.own,
    ...(shared ? layers.shared : []),
  ];
  const relevant = events.filter((e) => e.date.startsWith(month));
  const current = events.find((e) => e.id === selected);
  return (
    <div className="calendar-app padded">
      <div className="row">
        <h1>Calendar</h1>
        <MonthPicker
          value={month}
          min="2025-06"
          max="2026-02"
          onChange={setMonth}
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
        {Array.from({ length: weekday(month + "-01") }, (_, i) => (
          <div key={"blank" + i} />
        ))}
        {Array.from({ length: daysInMonth(month) }, (_, i) => {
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
                    title={e.schedule ? `${e.schedule.start} · ${e.schedule.durationMinutes} min` : undefined}
                    draggable
                    onDragStart={(ev) => startPinDrag(ev, e)}
                    onContextMenu={(ev) => openContext(ev, e, clickTarget(ev))}
                    onClick={() => setSelected(e.id)}
                  >
                    {e.title}
                    {e.schedule && <small style={{ display: "block" }}>{e.schedule.start}</small>}
                  </button>
                ))}
            </div>
          );
        })}
      </div>
      {current && <EvidenceReader item={current} />}
    </div>
  );
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** "YYYY-MM" plus `n` months. */
export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}
/** A month stepper with a pop-up grid of months (no browser date picker). */
export function MonthPicker({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min: string;
  max: string;
  onChange: (month: string) => void;
}) {
  const [openYear, setOpenYear] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // A click anywhere else closes the month grid.
  useEffect(() => {
    if (openYear === null) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpenYear(null);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [openYear]);
  const [y, m] = value.split("-").map(Number);
  const within = (month: string) => month >= min && month <= max;
  const step = (n: number) => {
    const next = shiftMonth(value, n);
    if (within(next)) onChange(next);
  };
  return (
    <div className="month-picker" ref={box}>
      <button
        aria-label="Previous month"
        disabled={!within(shiftMonth(value, -1))}
        onClick={() => step(-1)}
      >
        ‹
      </button>
      <button
        className="month-label"
        aria-label="Calendar month"
        aria-haspopup="dialog"
        aria-expanded={openYear !== null}
        onClick={() => setOpenYear(openYear === null ? y : null)}
      >
        {MONTH_NAMES[m - 1]} {y} ▾
      </button>
      <button
        aria-label="Next month"
        disabled={!within(shiftMonth(value, 1))}
        onClick={() => step(1)}
      >
        ›
      </button>
      {openYear !== null && (
        <div className="month-grid" role="dialog" aria-label="Choose a month">
          <header>
            <button
              aria-label="Previous year"
              disabled={`${openYear - 1}-12` < min}
              onClick={() => setOpenYear(openYear - 1)}
            >
              ‹
            </button>
            <span>{openYear}</span>
            <button
              aria-label="Next year"
              disabled={`${openYear + 1}-01` > max}
              onClick={() => setOpenYear(openYear + 1)}
            >
              ›
            </button>
          </header>
          <div className="months">
            {MONTH_NAMES.map((name, i) => {
              const month = `${openYear}-${String(i + 1).padStart(2, "0")}`;
              return (
                <button
                  key={name}
                  className={month === value ? "on" : ""}
                  disabled={!within(month)}
                  onClick={() => {
                    onChange(month);
                    setOpenYear(null);
                  }}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
