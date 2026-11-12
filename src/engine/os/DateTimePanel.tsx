import { useEffect, useRef, useState } from "react";
import { useGame } from "../state/store";
import { desktopClock, offsetFor } from "../systems/clock";
import { dateTimeLabel, wallSeconds } from "../../content/dates";

/** Earliest and latest days the panel accepts. */
const FIRST_DAY = "2000-01-01",
  LAST_DAY = "2099-12-31";
const DAY = /^\d{4}-\d{2}-\d{2}$/,
  TIME = /^\d{2}:\d{2}$/;

/**
 * Why a typed date and time can't be set; null when they can. The date must
 * be a real day in range.
 */
export function clockProblem(date: string, time: string): string | null {
  if (!DAY.test(date)) return "Choose a date.";
  if (!TIME.test(time)) return "Choose a time.";
  if (date < FIRST_DAY || date > LAST_DAY)
    return "Choose a date between 2000 and 2099.";
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || min > 59)
    return "That date doesn’t exist.";
  // A day past the end of its month rolls over: it doesn't exist.
  const back = new Date(Date.UTC(y, m - 1, d));
  if (back.getUTCMonth() !== m - 1) return "That date doesn’t exist.";
  return null;
}

/**
 * The tray's Date & time panel. It sets the laptop's own clock: what the
 * tray shows and what timed files go by (engine/systems/clock.ts). Story
 * time, chat times, file dates and saves never move.
 */
export default function DateTimePanel({ onClose }: { onClose: () => void }) {
  const playtime = useGame((s) => s.playtimeSeconds),
    offset = useGame((s) => s.osClockOffset),
    setOsClock = useGame((s) => s.setOsClock);
  const now = desktopClock(playtime, offset);
  const [date, setDate] = useState(now.slice(0, 10)),
    [time, setTime] = useState(now.slice(11, 16)),
    [problem, setProblem] = useState<string | null>(null);
  const [manual, setManual] = useState(offset !== 0);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current
      ?.querySelector<HTMLElement>("input, button")
      ?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!panel.current?.contains(t) && !t.closest(".tray-clock")) onClose();
    };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, []);
  const apply = () => {
    const p = clockProblem(date, time);
    setProblem(p);
    if (p) return;
    const wall = `${date}T${time}:00`;
    // Setting it to the current minute is the same as automatic.
    const off = offsetFor(wall, playtime);
    const same =
      Math.abs(wallSeconds(wall) - wallSeconds(desktopClock(playtime))) < 60;
    setOsClock(same ? 0 : off);
  };
  return (
    <section
      ref={panel}
      className="datetime-panel"
      role="dialog"
      aria-label="Date and time"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <h2>Date &amp; time</h2>
      <p className="datetime-now" aria-live="polite">
        {dateTimeLabel(now)}
      </p>
      <label className="datetime-auto">
        <input
          type="checkbox"
          checked={!manual}
          onChange={(e) => {
            setManual(!e.target.checked);
            if (e.target.checked) {
              setOsClock(0);
              const reset = desktopClock(playtime);
              setDate(reset.slice(0, 10));
              setTime(reset.slice(11, 16));
              setProblem(null);
            }
          }}
        />
        Set time automatically
      </label>
      <div className="datetime-fields">
        <label>
          Date
          <input
            type="date"
            value={date}
            min={FIRST_DAY}
            max={LAST_DAY}
            disabled={!manual}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Time
          <input
            type="time"
            value={time}
            disabled={!manual}
            onChange={(e) => setTime(e.target.value)}
          />
        </label>
      </div>
      <p className="datetime-problem" role="alert">
        {problem ?? ""}
      </p>
      <div className="datetime-actions">
        <button type="button" onClick={onClose}>
          Close
        </button>
        <button
          type="button"
          className="primary"
          disabled={!manual}
          onClick={apply}
        >
          Apply
        </button>
      </div>
    </section>
  );
}
