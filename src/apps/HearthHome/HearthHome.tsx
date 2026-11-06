import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidence } from "../../content/evidence";
import { canon } from "../../content/canon";
import { doorbellFrames } from "../../content/smarthome";
import { audio } from "../../engine/audio/AudioEngine";
import Scene from "../../engine/procedural/Scene";
import { EvidenceReader } from "../AppRouter";
const ordinary = Array.from({ length: 14 }, (_, i) => ({
  label: `${new Date(2026, 0, 24 + i).toLocaleDateString("en-US", { month: "short", day: "numeric" })}  ${i % 2 ? "06:42 PM Unlocked — Keypad (Wren)" : "06:15 PM Locked — Keypad (Wren)"}`,
  note:
    i % 3 === 0
      ? "Recovery meeting"
      : i % 3 === 1
        ? "Groceries"
        : "Mail and a walk",
}));
export default function HearthHome() {
  const g = useGame(),
    [tab, setTab] = useState("Front Door"),
    [selected, setSelected] = useState(""),
    [time, setTime] = useState(0);
  const all = evidence.filter(
      (i) => i.app === "Hearth Home" && i.chapter <= g.chapter,
    ),
    current = all.find((i) => i.id === selected);
  return (
    <div className="hearth padded">
      <header className="hearth-brand">
        <span>⌂</span>
        <div>
          <h1>HEARTH Home</h1>
          <small>Small comforts. Safe at home.</small>
        </div>
        <span className="offline-badge">OFFLINE RECORDS</span>
      </header>
      <nav className="device-cards">
        {["Front Door", "Doorbell Cam", "Living Room Lights", "Thermostat"].map(
          (t, i) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setSelected("");
              }}
              className={tab === t ? "selected" : ""}
            >
              <span>{["⌂", "▣", "◌", "°"][i]}</span>
              <strong>{t}</strong>
              <small>{["Locked", "3 saved frames", "Off", "67°F"][i]}</small>
            </button>
          ),
        )}
      </nav>
      <label className="timeline-scrub">
        Feb 7 ·{" "}
        {Math.floor(time / 60)
          .toString()
          .padStart(2, "0")}
        :{String(time % 60).padStart(2, "0")} AM
        <input
          aria-label="Smart home timeline"
          type="range"
          min="0"
          max="180"
          value={time}
          onChange={(e) => {
            const t = Number(e.target.value);
            setTime(t);
            if (t === 72) {
              audio.sfx("door");
              g.flag("saw_unlock");
              window.dispatchEvent(new CustomEvent("afterword-led"));
              setSelected("E_HEARTH_UNLOCK_112");
            }
          }}
        />
      </label>
      {current ? (
        <>
          <button onClick={() => setSelected("")}>← Activity</button>
          {current.id === "E_DOORBELL_109" && (
            <div className="doorbell-frame">
              <Scene scene="rain" seed="doorbell" width={400} />
              <div className="hooded-figure">
                <span className="watch-dial" />
              </div>
              <small>02/07/2026 01:09 AM</small>
            </div>
          )}
          <EvidenceReader item={current} />
        </>
      ) : (
        <section className="lock-log">
          <h3>{tab} · Activity</h3>
          {tab === "Doorbell Cam" &&
            doorbellFrames
              .filter((frame) => frame.id !== "E_DOORBELL_109")
              .map((frame) => (
                <article className="saved-frame" key={frame.id}>
                  <Scene scene={frame.scene} seed={frame.id} width={160} />
                  <p>
                    {frame.date.replace("T", " · ")}
                    <br />
                    {frame.caption}
                  </p>
                </article>
              ))}
          {tab === "Thermostat" ? (
            <p>
              Feb 6, 10:00 PM · 67°F → 64°F — Routine
              <br />
              Feb 7, 7:00 AM · 64°F → 67°F — Routine
            </p>
          ) : (
            <>
              {tab === "Front Door" && (
                <>
                  <div className="log-line">
                    Feb 8 10:05 AM Unlocked — Master Key (Landlord)
                  </div>
                  <div className="log-line">Feb 7 02:31 AM Locked — Manual</div>
                </>
              )}
              {all
                .filter((i) =>
                  tab === "Front Door"
                    ? i.folder === "Front Door"
                    : tab === "Doorbell Cam"
                      ? i.folder === "Saved Frames"
                      : i.folder === "Lights",
                )
                .map((i) => (
                  <button
                    className="log-entry"
                    key={i.id}
                    onClick={() => {
                      setSelected(i.id);
                      g.openEvidence(i.id);
                      if (i.id === "E_HEARTH_UNLOCK_112") {
                        audio.sfx("door");
                        window.dispatchEvent(new CustomEvent("afterword-led"));
                      }
                    }}
                  >
                    {i.body.split("\n")[0]} <span>View →</span>
                  </button>
                ))}
              {tab === "Front Door" && (
                <>
                  <div className="log-line">Feb 7 01:41 AM Locked — Manual</div>
                  <div className="log-line">
                    Feb 6 11:02 PM Locked — Keypad (Wren)
                  </div>
                  {ordinary
                    .slice()
                    .reverse()
                    .map((i, n) => (
                      <div key={n} className="log-line">
                        {i.label}
                        <small>{i.note}</small>
                      </div>
                    ))}
                </>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
