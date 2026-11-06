import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidence } from "../../content/evidence";
import { doorbellFrames, hearthLog } from "../../content/smarthome";
import { ContentItem } from "../../content/types";
import { audio } from "../../engine/audio/AudioEngine";
import Scene from "../../engine/procedural/Scene";
import { EvidenceReader } from "../AppRouter";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
const frameItems: ContentItem[] = doorbellFrames
  .filter((f) => !f.id.startsWith("E_"))
  .map((f) => ({
    id: "frame_" + f.id,
    title: "Doorbell Cam · " + f.date.slice(11, 16),
    app: "Hearth Home",
    chapter: 0,
    folder: "Saved Frames",
    date: f.date,
    body: f.caption + "\nSaved still frame.",
    scene: f.scene,
  }));
export default function HearthHome() {
  const g = useGame(),
    [tab, setTab] = useState("Front Door"),
    [selected, setSelected] = useState(""),
    [time, setTime] = useState(0);
  // Ordinary records and evidence share one list and one format.
  const all = [
      ...hearthLog,
      ...frameItems,
      ...evidence.filter(
        (i) => i.app === "Hearth Home" && i.chapter <= g.chapter,
      ),
    ].sort((a, b) => b.date.localeCompare(a.date)),
    current = all.find((i) => i.id === selected);
  const folder =
    tab === "Front Door"
      ? "Front Door"
      : tab === "Doorbell Cam"
        ? "Saved Frames"
        : "Lights";
  const rows = all.filter((i) => i.folder === folder),
    frames = all.filter((i) => i.folder === "Saved Frames");
  const openRow = (i: ContentItem) => {
    setSelected(i.id);
    g.openEvidence(i.id);
    if (i.id === "E_HEARTH_UNLOCK_112") {
      audio.sfx("door");
      window.dispatchEvent(new CustomEvent("afterword-led"));
    }
  };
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
              <small>
                {
                  [
                    "Locked",
                    `${frames.length} saved frame${frames.length === 1 ? "" : "s"}`,
                    "Off",
                    "67°F",
                  ][i]
                }
              </small>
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
          {current.folder === "Saved Frames" && (
            <div className="doorbell-frame">
              <Scene
                scene={current.scene || "rain"}
                seed={current.id === "E_DOORBELL_109" ? "doorbell" : current.id}
                width={400}
              />
              {current.id === "E_DOORBELL_109" && (
                <div className="hooded-figure">
                  <span className="watch-dial" />
                </div>
              )}
              <small>
                {current.date.slice(5, 7)}/{current.date.slice(8, 10)}/
                {current.date.slice(0, 4)} {current.date.slice(11, 16)}
              </small>
            </div>
          )}
          <EvidenceReader item={current} />
        </>
      ) : (
        <section className="lock-log">
          <h3>{tab} · Activity</h3>
          {tab === "Thermostat" ? (
            <p>
              Feb 6, 10:00 PM · 67°F → 64°F — Routine
              <br />
              Feb 7, 7:00 AM · 64°F → 67°F — Routine
            </p>
          ) : tab === "Doorbell Cam" ? (
            <div className="saved-frames">
              {rows.map((i) => (
                <button
                  className="saved-frame"
                  key={i.id}
                  aria-label={i.title}
                  draggable
                  onDragStart={(e) => startPinDrag(e, i)}
                  onContextMenu={(e) => openContext(e, i)}
                  onClick={() => openRow(i)}
                >
                  <Scene
                    scene={i.scene || "rain"}
                    seed={i.id === "E_DOORBELL_109" ? "doorbell" : i.id}
                    width={160}
                  />
                  <span>
                    {i.date.slice(0, 10)} · {i.date.slice(11, 16)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            rows.map((i) => (
              <button
                className="log-entry"
                key={i.id}
                draggable
                onDragStart={(e) => startPinDrag(e, i)}
                onContextMenu={(e) => openContext(e, i)}
                onClick={() => openRow(i)}
              >
                {i.body.split("\n")[0]} <span>View →</span>
              </button>
            ))
          )}
        </section>
      )}
    </div>
  );
}
