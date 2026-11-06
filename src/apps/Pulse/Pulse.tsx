import { useEffect, useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { EvidenceReader } from "../AppRouter";
import { audio } from "../../engine/audio/AudioEngine";
import { healthByDate, healthDayItem } from "../../content/health";
export default function Pulse() {
  const g = useGame(),
    [day, setDay] = useState("2026-02-07"),
    [playing, setPlaying] = useState(false),
    [frame, setFrame] = useState(0);
  const record = healthByDate[day] || healthByDate["2026-02-07"];
  const final = day === "2026-02-07",
    sleep = day === "2025-12-14";
  // Every day opens the same kind of sheet; the final night has only its
  // heart-rate record once the investigation reaches it.
  const sheet = final
    ? g.chapter >= 3
      ? evidenceById.E_HR_ZERO_130
      : null
    : sleep && g.chapter >= 2
      ? evidenceById.E_SLEEP_DEC14
      : healthDayItem(record.date);
  useEffect(() => {
    if (!playing) return;
    audio.duck("music", 1, 12000);
    const timer = setInterval(() => {
      setFrame((f) => {
        if (f >= 10) {
          setPlaying(false);
          return 10;
        }
        audio.sfx("beep");
        return f + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing]);
  const points = Array.from({ length: 100 }, (_, i) => {
    const y =
      final && i > 45
        ? 150
        : final && i > 35
          ? 75 + (i - 35) * 7
          : 65 + Math.sin(i * 0.6) * 9 + Math.sin(i * 1.7) * 6;
    return `${20 + i * 6.3},${y}`;
  }).join(" ");
  return (
    <div className="pulse padded">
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
            setFrame(0);
          }}
        />
      </header>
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
            {Math.floor(record.sleepMinutes / 60)}h {record.sleepMinutes % 60}m
          </strong>
        </article>
        <article>
          <small>STEPS</small>
          <strong>{record.steps.toLocaleString()}</strong>
        </article>
      </div>
      <section className="health-chart">
        <h3>{final ? "February 7 · 01:20–01:30 AM" : "Heart rate · " + day}</h3>
        <svg
          viewBox="0 0 680 180"
          role="img"
          aria-label={
            final ? "Heart rate falls to zero at 1:30 AM" : "Daily heart rate"
          }
        >
          <path
            d="M20 30H650M20 90H650M20 150H650"
            stroke="#d8c6db"
            strokeDasharray="3 4"
            fill="none"
          />
          <polyline
            points={points}
            fill="none"
            stroke={final && frame >= 10 ? "#9c4467" : "#a56c8e"}
            strokeWidth="2.5"
          />
          <text x="22" y="174">
            01:20
          </text>
          <text x="285" y="174">
            01:30
          </text>
          <text x="590" y="174">
            01:40
          </text>
        </svg>
        {final && (
          <button
            onClick={() => {
              setPlaying(true);
              setFrame(0);
              g.openEvidence("E_HR_ZERO_130");
            }}
          >
            {playing
              ? `01:${20 + frame} AM · replaying`
              : "Replay last ten minutes · 60×"}
          </button>
        )}
      </section>
      <section className="sleep-chart">
        <h3>Sleep stages</h3>
        <div className="sleep-bars">
          {Array.from({ length: 36 }, (_, i) => (
            <i
              key={i}
              style={{
                height: [18, 35, 50, 28][(i * 7 + 3) % 4],
                background: ["#cdb8f0", "#b9ddf5", "#bde8d4", "#f7c6d0"][
                  (i * 7 + 3) % 4
                ],
              }}
            />
          ))}
        </div>
        <small>Awake / REM / Light / Deep</small>
      </section>
      {sheet && <EvidenceReader item={sheet} />}
    </div>
  );
}
