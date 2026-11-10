import { useGame, defaultSettings } from "../../engine/state/store";
import { readSaves } from "../../engine/state/saves";
import { useRef, useState, useSyncExternalStore } from "react";
import SoundTest from "./SoundTest";
import { useAppVersion } from "../About/About";
import {
  durationLabel,
  hasPlaytestData,
  playtestReport,
} from "../../engine/systems/playtest";
import {
  clearPlaytest,
  flushPlaytest,
  usePlaytest,
} from "../../engine/systems/playtestRecorder";

/**
 * The opt-in offline playtest log: the switch, what it has recorded, and
 * the plain-text report for the clipboard. Turning it off offers to clear
 * what was recorded.
 */
export function PlaytestLog() {
  const on = useGame((s) => s.settings.playtestLog);
  const setting = useGame((s) => s.setting);
  // The same snapshot on the server, so static renders show the live log.
  const current = () => usePlaytest.getState().log;
  const log = useSyncExternalStore(usePlaytest.subscribe, current, current);
  const version = useAppVersion();
  const [offer, setOffer] = useState(false);
  const [status, setStatus] = useState("");
  const clearButton = useRef<HTMLButtonElement>(null);
  const recorded = hasPlaytestData(log);
  const clear = () => {
    setOffer(false);
    void clearPlaytest()
      .then(() => setStatus("The playtest log is cleared."))
      .catch(() => setStatus("The playtest log could not be cleared."));
  };
  return (
    <>
      <h3>Playtest log</h3>
      <p className="setting-note">
        Off unless you turn it on. While it is on, the game notes on this
        computer how long you actively play each chapter, how many hints and
        wrong solves each question takes, and how long it has been since you
        last made progress. Nothing is ever sent anywhere. The report holds only
        times, counts, chapter numbers and question numbers.
      </p>
      <label className="setting-row">
        <span>Record a playtest log</span>
        <input
          className="playtest-toggle"
          type="checkbox"
          checked={on}
          onChange={(e) => {
            const value = e.target.checked;
            setting("playtestLog", value);
            setStatus("");
            if (value) setOffer(false);
            else {
              void flushPlaytest();
              if (recorded) {
                setOffer(true);
                // The offer is the next thing to answer.
                setTimeout(() => clearButton.current?.focus(), 0);
              }
            }
          }}
        />
      </label>
      {offer && (
        <div
          className="playtest-offer"
          role="group"
          aria-label="Recording is off"
        >
          <p>Recording is off. Clear what was recorded so far?</p>
          <div className="row">
            <button ref={clearButton} onClick={clear}>
              Clear recorded data
            </button>
            <button
              onClick={() => {
                setOffer(false);
                setStatus("Kept. You can still copy the report.");
              }}
            >
              Keep it
            </button>
          </div>
        </div>
      )}
      <p className="setting-note playtest-summary">
        {recorded
          ? `Recorded so far: ${durationLabel(log.activeSeconds)} of active play, ${log.solved.length} solved ${log.solved.length === 1 ? "question" : "questions"}.`
          : "Nothing recorded yet."}
      </p>
      <div className="row playtest-actions">
        <button
          disabled={!recorded}
          onClick={() => {
            const text = playtestReport(log, version);
            void (
              navigator.clipboard?.writeText(text) ??
              Promise.reject(new Error("no clipboard"))
            )
              .then(() =>
                setStatus("Copied your playtest report to the clipboard."),
              )
              .catch(() =>
                setStatus("The clipboard could not be reached. Try again."),
              );
          }}
        >
          Copy my playtest report
        </button>
        <button disabled={!recorded} onClick={clear}>
          Clear playtest log
        </button>
        <small className="setting-status" role="status" aria-live="polite">
          {status}
        </small>
      </div>
    </>
  );
}

/** Copies the local error log; says what happened in words, not a toast. */
function CrashLog() {
  const [status, setStatus] = useState("");
  const bridge = window.afterword;
  return (
    <>
      <h3>Error log</h3>
      <p className="setting-note">
        If something goes wrong, the game writes a short error log on this
        computer. It is never sent anywhere. Copy it if you want to share it
        with whoever is helping you.
      </p>
      <div className="row">
        <button
          disabled={!bridge?.copyLog}
          onClick={() => {
            void bridge
              ?.copyLog()
              .then(({ length }) =>
                setStatus(
                  length
                    ? "Copied the error log to the clipboard."
                    : "No errors have been logged, so there was nothing to copy.",
                ),
              )
              .catch(() => setStatus("The error log could not be read."));
          }}
        >
          Copy log
        </button>
        <small className="setting-status" role="status" aria-live="polite">
          {status}
        </small>
      </div>
    </>
  );
}

export default function Settings() {
  const g = useGame();
  return (
    <div className="settings padded">
      <div className="eyebrow">MAKE YOURSELF COMFORTABLE</div>
      <h1>Settings</h1>
      <h3>Sound</h3>
      {(["master", "music", "sfx", "ambience", "voice"] as const).map((key) => (
        <label className="setting-row" key={key}>
          <span>{key}</span>
          <input
            aria-label={`${key} volume`}
            type="range"
            min="0"
            max="100"
            value={g.settings[key]}
            onChange={(e) => g.setting(key, Number(e.target.value))}
          />
          <small>{g.settings[key]}%</small>
        </label>
      ))}
      <SoundTest />
      <h3>Reading & accessibility</h3>
      <label className="setting-row">
        Text size
        <select
          value={g.settings.textSize}
          onChange={(e) => g.setting("textSize", Number(e.target.value))}
        >
          {[100, 115, 130].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label className="setting-row">
        Transcript speed
        <select
          value={g.settings.transcriptSpeed}
          onChange={(e) => g.setting("transcriptSpeed", e.target.value)}
        >
          {["normal", "fast", "instant"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {(["reduceMotion", "reduceFlashing", "crt", "fullscreen"] as const).map(
        (key, i) => (
          <label className="setting-row" key={key}>
            <span>
              {
                [
                  "Reduce motion",
                  "Reduce flashing & glitch effects",
                  "CRT mode",
                  "Fullscreen",
                ][i]
              }
            </span>
            <input
              type="checkbox"
              checked={g.settings[key]}
              onChange={(e) => g.setting(key, e.target.checked)}
            />
          </label>
        ),
      )}
      <h3>Progress</h3>
      {[1, 2, 3].map((slot) => (
        <div className="row" key={slot}>
          <span>Slot {slot}</span>
          <button
            onClick={() => {
              void g
                .save("slot" + slot)
                .then(() => g.toast("Saved in slot " + slot));
            }}
          >
            Save
          </button>
          <button
            onClick={() => {
              void readSaves().then((s) => {
                if (!s["slot" + slot]) g.toast("This slot is empty.");
                else g.load(s["slot" + slot]);
              });
            }}
          >
            Load
          </button>
        </div>
      ))}
      <PlaytestLog />
      <CrashLog />
      <h3>Defaults</h3>
      <button
        onClick={() => {
          // Resetting preferences does not make the boot unskippable again,
          // and never switches the playtest log (a choice to record, with
          // its own clear offer) on or off.
          for (const [key, value] of Object.entries(defaultSettings))
            if (key !== "bootSeen" && key !== "playtestLog")
              g.setting(key as keyof typeof defaultSettings, value as never);
        }}
      >
        Reset settings
      </button>
    </div>
  );
}
