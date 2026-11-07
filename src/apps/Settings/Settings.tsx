import { useGame, defaultSettings } from "../../engine/state/store";
import { readSaves } from "../../engine/state/saves";
import SoundTest from "./SoundTest";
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
      <button
        onClick={() => {
          // Resetting preferences does not make the boot unskippable again.
          for (const [key, value] of Object.entries(defaultSettings))
            if (key !== "bootSeen")
              g.setting(key as keyof typeof defaultSettings, value as never);
        }}
      >
        Reset settings
      </button>
    </div>
  );
}
