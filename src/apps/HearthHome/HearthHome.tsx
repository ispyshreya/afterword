import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { hearthItems, viewOf } from "../../content/visibility";
import { ContentItem } from "../../content/types";
import { frameArt } from "../../content/media";
import {
  crossedEntries,
  deviceStatesAt,
  SCRUB_MINUTES,
  scrubLabel,
  scrubMinute,
} from "../../content/smarthome";
import {
  hearthDeviceKey,
  hearthDevices,
} from "../../content/chapters/taskLists";
import Scene from "../../engine/procedural/Scene";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";

const deviceIcons = ["⌂", "▣", "◌", "°"];
const folderFor = (tab: string) =>
  tab === "Front Door"
    ? "Front Door"
    : tab === "Doorbell Cam"
      ? "Saved Frames"
      : "Lights";

export default function HearthHome() {
  const g = useGame(),
    [tab, setTab] = useState(hearthDevices[0]),
    [selected, setSelected] = useState(""),
    // The scrubber starts at the beginning of its range (Feb 6, midnight).
    [time, setTime] = useState(0),
    last = useRef(0),
    [swing, setSwing] = useState(0);
  // Ordinary records and evidence share one list and one format.
  const all = hearthItems(viewOf(g)),
    current = all.find((i) => i.id === selected);
  const rows = all.filter((i) => i.folder === folderFor(tab)),
    frames = all.filter((i) => i.folder === "Saved Frames");
  const states = deviceStatesAt(time, all);
  const review = (device: string) => g.openEvidence(hearthDeviceKey(device));
  useEffect(() => review(tab), []);
  const openRow = (i: ContentItem) => {
    setSelected(i.id);
    g.openEvidence(i.id);
  };
  // Log entries on the timeline (saved frames are stills, not log events).
  const timeline = all.filter(
    (i) => i.folder !== "Saved Frames" && scrubMinute(i.date) !== null,
  );
  /**
   * Moving the slider reports every log entry it passes, in order, so a
   * fast drag still plays each moment. The view lands on the last one.
   */
  const scrub = (to: number) => {
    const crossed = crossedEntries(timeline, last.current, to);
    last.current = to;
    setTime(to);
    for (const i of crossed) g.openEvidence(i.id);
    const door = crossed.filter((i) => i.folder === "Front Door");
    if (door.some((i) => / Unlocked /.test(" " + i.body.split("\n")[0])))
      setSwing((n) => n + 1);
    if (crossed.length) setSelected(crossed[crossed.length - 1].id);
  };
  const cardState = [
    states.door.label,
    `${frames.length} saved frame${frames.length === 1 ? "" : "s"}`,
    states.lights.label,
    states.thermostat,
  ];
  return (
    <div className="hearth padded">
      <header className="hearth-brand">
        <HouseIcon key={swing} open={!states.door.locked} swing={swing > 0} />
        <div>
          <h1>HEARTH Home</h1>
          <small>Small comforts. Safe at home.</small>
        </div>
        <span className="offline-badge">OFFLINE RECORDS</span>
      </header>
      <nav className="device-cards">
        {hearthDevices.map((t, i) => (
          <button
            key={t}
            data-device={t}
            onClick={() => {
              setTab(t);
              setSelected("");
              review(t);
            }}
            className={`${tab === t ? "selected" : ""} ${
              (i === 0 && !states.door.locked) || (i === 2 && states.lights.on)
                ? "device-active"
                : ""
            }`}
          >
            <span>{deviceIcons[i]}</span>
            <strong>{t}</strong>
            <small data-state>{cardState[i]}</small>
            {i === 1 && <small className="device-sub">{states.doorbell}</small>}
          </button>
        ))}
      </nav>
      <label className="timeline-scrub">
        <span data-scrub-time>{scrubLabel(time)}</span>
        <input
          aria-label="Smart home timeline"
          type="range"
          min="0"
          max={SCRUB_MINUTES}
          value={time}
          onChange={(e) => scrub(Number(e.target.value))}
        />
      </label>
      {current ? (
        <>
          <button onClick={() => setSelected("")}>← Activity</button>
          {current.folder === "Saved Frames" && (
            <div className="doorbell-frame">
              <Scene
                scene={frameArt(current).scene}
                seed={frameArt(current).seed}
                width={400}
              />
              {frameArt(current).figure && (
                <div className="hooded-figure">
                  <span className="hooded-arm">
                    <span className="watch-dial" />
                  </span>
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
          {g.wipeSeconds !== null && tab !== "Thermostat" && !rows.length && (
            <p className="wiped-note">No records left on this device.</p>
          )}
          {tab === "Thermostat" ? (
            <p>
              Every night, 10:00 PM · 67°F → 64°F — Routine
              <br />
              Every morning, 7:00 AM · 64°F → 67°F — Routine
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
                  onContextMenu={(e) => openContext(e, i, clickTarget(e))}
                  onClick={() => openRow(i)}
                >
                  <Scene
                    scene={frameArt(i).scene}
                    seed={frameArt(i).seed}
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
                onContextMenu={(e) => openContext(e, i, clickTarget(e))}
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

/**
 * The Hearth Home house, drawn with its front door on a hinge. When the
 * scrubber crosses an unlock the door swings open (set piece 2); with
 * Reduce Motion it is simply shown open.
 */
function HouseIcon({ open, swing }: { open: boolean; swing: boolean }) {
  return (
    <span
      className={`house-door ${open ? "open" : "locked"} ${swing ? "swing" : ""}`}
      role="img"
      aria-label={open ? "Door unlocked" : "Door locked"}
    >
      <svg viewBox="0 0 32 28" width="44" height="38" aria-hidden="true">
        <path className="house-roof" d="M2 14 L16 2 L30 14" />
        <rect className="house-body" x="5" y="12" width="22" height="15" />
        <rect className="house-window" x="8" y="15" width="5" height="5" />
        <rect className="house-doorway" x="16" y="16" width="7" height="11" />
        <g className="house-door-leaf">
          <rect x="16" y="16" width="7" height="11" />
          <rect className="house-knob" x="21" y="21" width="1" height="1" />
        </g>
      </svg>
    </span>
  );
}
