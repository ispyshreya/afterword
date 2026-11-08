import { addDays, daysInMonth, weekday } from "../../content/dates";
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
const MIN_MONTH = "2025-06",
  MAX_MONTH = "2026-02";
export default function Calendar() {
  const g = useGame(),
    [month, setMonth] = useState(MAX_MONTH),
    [view, setView] = useState<CalendarView>("Month"),
    [week, setWeek] = useState(weekStartOf(MAX_MONTH + "-01")),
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
        <div className="view-switch" role="group" aria-label="Calendar view">
          {CALENDAR_VIEWS.map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              className={view === v ? "on" : ""}
              onClick={() => {
                if (v === view) return;
                // Keep the same stretch of time in view when switching.
                if (v === "Week") setWeek(weekStartOf(month + "-01"));
                else setMonth(weekMonth(week, MIN_MONTH, MAX_MONTH));
                setView(v);
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {view === "Month" ? (
          <MonthPicker
            value={month}
            min={MIN_MONTH}
            max={MAX_MONTH}
            onChange={setMonth}
          />
        ) : (
          <WeekStepper
            value={week}
            min={MIN_MONTH}
            max={MAX_MONTH}
            onChange={setWeek}
          />
        )}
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
      {view === "Week" ? (
        <WeekView start={week} events={events} onSelect={setSelected} />
      ) : (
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
                      title={
                        e.schedule
                          ? `${e.schedule.start} · ${e.schedule.durationMinutes} min`
                          : undefined
                      }
                      draggable
                      onDragStart={(ev) => startPinDrag(ev, e)}
                      onContextMenu={(ev) =>
                        openContext(ev, e, clickTarget(ev))
                      }
                      onClick={() => setSelected(e.id)}
                    >
                      {e.title}
                      {e.schedule && (
                        <small style={{ display: "block" }}>
                          {e.schedule.start}
                        </small>
                      )}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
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

export type CalendarView = "Month" | "Week";
export const CALENDAR_VIEWS: CalendarView[] = ["Month", "Week"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The Sunday that starts the week holding `date` ("YYYY-MM-DD"). */
export function weekStartOf(date: string) {
  return addDays(date.slice(0, 10), -weekday(date.slice(0, 10)));
}
/** The seven dates of the week starting on `start`. */
export function weekDays(start: string) {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
/** True when any day of the week falls inside the months `min`..`max`. */
export function weekWithin(start: string, min: string, max: string) {
  return weekDays(start).some(
    (d) => d.slice(0, 7) >= min && d.slice(0, 7) <= max,
  );
}
/** The month to show for a week: its first day inside `min`..`max`. */
export function weekMonth(start: string, min: string, max: string) {
  const day = weekDays(start).find(
    (d) => d.slice(0, 7) >= min && d.slice(0, 7) <= max,
  );
  return (day ?? start).slice(0, 7);
}
/** One day's events, timed ones in order of start, untimed ones after. */
export function eventsOnDay(events: ContentItem[], date: string) {
  return events
    .filter((e) => e.date.slice(0, 10) === date)
    .sort((a, b) =>
      (a.schedule?.start ?? "99").localeCompare(b.schedule?.start ?? "99"),
    );
}
/** "Feb 1 – 7, 2026" or "Jan 25 – Feb 1, 2026" (or across a year). */
export function weekLabel(start: string) {
  const end = addDays(start, 6),
    short = (d: string) =>
      `${MONTH_NAMES[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${Number(d.slice(8, 10))}`;
  if (start.slice(0, 4) !== end.slice(0, 4))
    return `${short(start)}, ${start.slice(0, 4)} – ${short(end)}, ${end.slice(0, 4)}`;
  if (start.slice(0, 7) === end.slice(0, 7))
    return `${short(start)} – ${Number(end.slice(8, 10))}, ${end.slice(0, 4)}`;
  return `${short(start)} – ${short(end)}, ${end.slice(0, 4)}`;
}
const dateAria = (date: string) =>
  `${DAY_NAMES[weekday(date)]} ${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;
/** "7:00 PM" for "19:00". */
function timeLabel(hhmm: string) {
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 || 12}:${hhmm.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
}

/** Previous / next week buttons around the week's date range. */
export function WeekStepper({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min: string;
  max: string;
  onChange: (start: string) => void;
}) {
  const prev = addDays(value, -7),
    next = addDays(value, 7);
  return (
    <div className="month-picker week-stepper">
      <button
        aria-label="Previous week"
        disabled={!weekWithin(prev, min, max)}
        onClick={() => onChange(prev)}
      >
        ‹
      </button>
      <span className="month-label" aria-live="polite">
        {weekLabel(value)}
      </span>
      <button
        aria-label="Next week"
        disabled={!weekWithin(next, min, max)}
        onClick={() => onChange(next)}
      >
        ›
      </button>
    </div>
  );
}

/** Seven day columns with each day's events listed by start time. */
export function WeekView({
  start,
  events,
  onSelect,
}: {
  start: string;
  events: ContentItem[];
  onSelect: (id: string) => void;
}) {
  return (
    <div
      className="calendar-week"
      role="region"
      aria-label={`Week of ${weekLabel(start)}`}
    >
      {weekDays(start).map((date) => {
        const day = eventsOnDay(events, date);
        return (
          <section
            className="week-day"
            key={date}
            data-date={date}
            aria-label={dateAria(date)}
          >
            <header>
              <strong>{DAY_NAMES[weekday(date)]}</strong>
              <span>
                {MONTH_NAMES[Number(date.slice(5, 7)) - 1].slice(0, 3)}{" "}
                {Number(date.slice(8, 10))}
              </span>
            </header>
            {day.length === 0 && <p className="week-empty">Nothing planned</p>}
            {day.map((e) => (
              <button
                key={e.id}
                className={e.folder === "Tess" ? "shared-event" : ""}
                draggable
                onDragStart={(ev) => startPinDrag(ev, e)}
                onContextMenu={(ev) => openContext(ev, e, clickTarget(ev))}
                onClick={() => onSelect(e.id)}
              >
                {e.schedule && (
                  <time>
                    {timeLabel(e.schedule.start)} · {e.schedule.durationMinutes}{" "}
                    min
                  </time>
                )}
                <span>{e.title}</span>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
