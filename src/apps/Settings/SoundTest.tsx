import { useEffect, useState } from "react";
import { audio, Preview } from "../../engine/audio/AudioEngine";
import { soundTestTracks } from "../../engine/audio/music";
import { ambienceLayers } from "../../engine/audio/ambience";

/** Neutral labels only: the Sound Test never names what a sound is for. */
export const soundTestItems: { label: string; preview: Preview }[] = [
  ...soundTestTracks.map((_, index) => ({
    label: `Track ${index + 1}`,
    preview: { kind: "track", index } as Preview,
  })),
  ...ambienceLayers.map((layer, i) => ({
    label: `Ambience ${"ABCDE"[i]}`,
    preview: { kind: "ambience", layer } as Preview,
  })),
  { label: "UI sounds", preview: { kind: "ui" } },
];

/**
 * Settings > Sound Test: play any music track, ambience layer or the UI
 * sounds on their own, at the current volume settings.
 */
export default function SoundTest() {
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => audio.stopPreview(), []);
  useEffect(() => {
    if (playing !== "UI sounds") return;
    const t = setTimeout(() => setPlaying(null), audio.uiSequenceMs);
    return () => clearTimeout(t);
  }, [playing]);
  const toggle = (item: (typeof soundTestItems)[number]) => {
    audio.start();
    if (playing === item.label) {
      audio.stopPreview();
      setPlaying(null);
      return;
    }
    audio.preview(item.preview);
    setPlaying(item.label);
  };
  const groups = [
    soundTestItems.filter((i) => i.preview.kind === "track"),
    soundTestItems.filter((i) => i.preview.kind === "ambience"),
    soundTestItems.filter((i) => i.preview.kind === "ui"),
  ];
  return (
    <section className="sound-test" aria-label="Sound Test">
      <h3>Sound Test</h3>
      <p className="sound-test-note">
        Plays one sound at a time in place of the game&rsquo;s own audio. Leave
        Settings or press it again to stop.
      </p>
      {groups.map((items, g) => (
        <div className="sound-test-row" key={g}>
          {items.map((item) => (
            <button
              key={item.label}
              aria-pressed={playing === item.label}
              className={playing === item.label ? "playing" : ""}
              onClick={() => toggle(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ))}
      {playing && (
        <button
          className="sound-test-stop"
          onClick={() => {
            audio.stopPreview();
            setPlaying(null);
          }}
        >
          Stop
        </button>
      )}
    </section>
  );
}
