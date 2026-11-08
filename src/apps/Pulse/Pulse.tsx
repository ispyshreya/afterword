import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { EvidenceReader } from "../AppRouter";
import { audio } from "../../engine/audio/AudioEngine";
import {
  HealthDay,
  healthByDate,
  heartRateAt,
  heartRateSpan,
  minuteOf,
  REPLAY_SPEED,
} from "../../content/health";
import {
  pulseDayWiped,
  pulseSheet,
  PULSE_FINAL_DAY,
} from "../../content/visibility";
import { flashWindowClass } from "../../engine/vfx/fxStore";

/** The title bar stays grey this long after the replay ends. */
export const GREY_TITLE_MS = 2000;

const W = 680,
  H = 180,
  LEFT = 34,
  RIGHT = 650,
  TOP = 20,
  BOTTOM = 150,
  MAX_BPM = 120;
const stageStyle = {
  Awake: { height: 50, color: "#f7c6d0" },
  REM: { height: 38, color: "#cdb8f0" },
  Light: { height: 26, color: "#b9ddf5" },
  Deep: { height: 14, color: "#bde8d4" },
} as const;
const clock = (minute: number) => {
  const m = Math.round(minute);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
/** Polyline points for a day's readings from `first` up to `upTo` minutes. */
function linePoints(day: HealthDay, upTo: number) {
  const { first, last } = heartRateSpan(day),
    span = Math.max(1, last - first);
  const x = (m: number) => LEFT + ((m - first) / span) * (RIGHT - LEFT),
    y = (bpm: number) => BOTTOM - (bpm / MAX_BPM) * (BOTTOM - TOP);
  const minutes = [
    ...day.heartRate.map((p) => minuteOf(p.time)).filter((m) => m < upTo),
    Math.min(upTo, last),
  ];
  return minutes.map((m) => `${x(m)},${y(heartRateAt(day, m))}`).join(" ");
}

export default function Pulse() {
  const g = useGame(),
    [day, setDay] = useState(PULSE_FINAL_DAY),
    // The final night starts un-played; `progress` is the replayed minute.
    [progress, setProgress] = useState<number | null>(null),
    [playing, setPlaying] = useState(false),
    root = useRef<HTMLDivElement>(null);
  const record = healthByDate[day] || healthByDate[PULSE_FINAL_DAY];
  const final = day === PULSE_FINAL_DAY;
  const { first, last } = heartRateSpan(record);
  // Every day opens the same kind of sheet; the final night has only its
  // heart-rate record once the investigation reaches it.
  const sheet = pulseSheet(record.date, g);
  // The remote wipe takes each day's record with its batch.
  const wiped = pulseDayWiped(record.date, g);
  useEffect(() => {
    if (wiped) setPlaying(false);
  }, [wiped]);
  useEffect(() => {
    if (!playing) return;
    // Silence except the monitor: the replay runs at 60x, the beeps in real
    // time. Music, ambience and voices stay down until the grey title is over.
    const replayMs = ((last - first) / REPLAY_SPEED) * 60000;
    audio.silence(replayMs + GREY_TITLE_MS + 500, ["sfx"]);
    const started = performance.now();
    let nextBeep = started,
      frame = 0;
    const loop = (now: number) => {
      const minute = Math.min(
        last,
        first + ((now - started) / 60000) * REPLAY_SPEED,
      );
      setProgress(minute);
      const bpm = heartRateAt(record, minute);
      if (bpm > 0 && now >= nextBeep) {
        audio.sfx("beep");
        audio.sfx("heartbeat");
        nextBeep = now + 60000 / bpm;
      }
      if (minute >= last) {
        setPlaying(false);
        // The window's title bar greys out for two seconds.
        const win = root.current?.closest<HTMLElement>(".os-window");
        if (win?.dataset.windowId)
          flashWindowClass(win.dataset.windowId, "title-grey", GREY_TITLE_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing, day]);
  const shownUpTo = final ? progress : last;
  const points = shownUpTo === null ? "" : linePoints(record, shownUpTo);
  const ticks = [first, (first + last) / 2, last];
  return (
    <div className="pulse padded" ref={root}>
      <header className="pulse-header">
        <h1>Pulse</h1>
        <span>LISTEN TO YOUR BODY.</span>
        <input
          aria-label="Health day"
          type="date"
          min="2025-12-01"
          max="2026-02-07"
          value={day}
          onChange={(e) => {
            setDay(e.target.value);
            setPlaying(false);
            setProgress(null);
          }}
        />
      </header>
      {wiped ? (
        <div className="app-empty" data-wiped>
          <h2>This day’s record is no longer here.</h2>
          <p>It was removed from the device.</p>
        </div>
      ) : (
        <>
          <div className="health-cards">
            <article>
              <small>RESTING HEART RATE</small>
              <strong>
                {record.resting}
                <span> bpm</span>
              </strong>
            </article>
            <article>
              <small>SLEEP</small>
              <strong>
                {Math.floor(record.sleepMinutes / 60)}h{" "}
                {record.sleepMinutes % 60}m
              </strong>
            </article>
            <article>
              <small>STEPS</small>
              <strong>{record.steps.toLocaleString()}</strong>
            </article>
          </div>
          <section className="health-chart" data-day={record.date}>
            <h3>
              Heart rate · {record.date} · {clock(first)}–{clock(last)}
            </h3>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Heart rate, ${record.date}`}
            >
              <path
                d={`M${LEFT} ${TOP}H${RIGHT}M${LEFT} ${(TOP + BOTTOM) / 2}H${RIGHT}M${LEFT} ${BOTTOM}H${RIGHT}`}
                stroke="#d8c6db"
                strokeDasharray="3 4"
                fill="none"
              />
              <text x="2" y={TOP + 4}>
                {MAX_BPM}
              </text>
              <text x="10" y={BOTTOM + 4}>
                0
              </text>
              {points && (
                <polyline
                  data-series="heart-rate"
                  points={points}
                  fill="none"
                  stroke={
                    final && progress !== null && progress >= last
                      ? "#9c4467"
                      : "#a56c8e"
                  }
                  strokeWidth="2.5"
                />
              )}
              {ticks.map((m, i) => (
                <text
                  key={i}
                  x={LEFT + (i * (RIGHT - LEFT)) / 2 - (i ? 18 : 0)}
                  y="174"
                >
                  {clock(m)}
                </text>
              ))}
            </svg>
            {final && (
              <button
                disabled={playing}
                onClick={() => {
                  setProgress(first);
                  setPlaying(true);
                  // Keep the whole chart in view while it replays.
                  root.current
                    ?.querySelector(".health-chart")
                    ?.scrollIntoView({ block: "center" });
                  if (sheet) g.openEvidence(sheet.id);
                }}
              >
                {playing && progress !== null
                  ? `${clock(progress)} AM · replaying`
                  : progress === null
                    ? "Replay last ten minutes · 60×"
                    : "Replay again · 60×"}
              </button>
            )}
          </section>
          <section className="sleep-chart">
            <h3>Sleep stages · {record.date}</h3>
            <div className="sleep-bars" data-series="sleep">
              {record.sleepStages.map((stage, i) => (
                <i
                  key={i}
                  title={stage}
                  data-stage={stage}
                  style={{
                    height: stageStyle[stage].height,
                    background: stageStyle[stage].color,
                  }}
                />
              ))}
            </div>
            <small>Awake / REM / Light / Deep</small>
          </section>
          {sheet && <EvidenceReader item={sheet} />}
        </>
      )}
    </div>
  );
}
