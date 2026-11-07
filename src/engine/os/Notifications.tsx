import { useEffect } from "react";
import { PixelSprite } from "../sprites/PixelSprite";
import { audio } from "../audio/AudioEngine";
import { useGame } from "../state/store";
import { WIPE_TOTAL_SECONDS, countdownLabel } from "../systems/clock";

/** The single toast line shown above the taskbar. */
export function ToastCard({ text }: { text: string }) {
  return (
    <div className="toast">
      <PixelSprite size={30} />
      <span>{text}</span>
    </div>
  );
}

/**
 * The remote-wipe banner (set piece 8): full width across the top of the
 * stage in the Afterword console's own style, with a red lantern flame.
 */
export function WipeBanner({ seconds }: { seconds: number }) {
  return (
    <div className="wipe-bar" role="status">
      <span className="wipe-flame" aria-hidden="true">
        <svg viewBox="0 0 12 16" width="18" height="24">
          <path d="M6 15 C1 12 2 7 6 1 C10 7 11 12 6 15 Z" />
          <path
            className="core"
            d="M6 14 C4 12 4.5 9.5 6 7 C7.5 9.5 8 12 6 14 Z"
          />
        </svg>
      </span>
      <span className="wipe-label">
        <b>afterword</b> REMOTE WIPE IN PROGRESS
        <small>Local files are being removed. Drive T: remains mounted.</small>
      </span>
      <progress max={WIPE_TOTAL_SECONDS} value={WIPE_TOTAL_SECONDS - seconds} />
      <strong>{countdownLabel(seconds)}</strong>
    </div>
  );
}

/** Shows the store's current toast, if any. */
export function Toast() {
  const text = useGame((s) => s.toastText);
  // A new notification chimes.
  useEffect(() => {
    if (text) audio.sfx("notification");
  }, [text]);
  return text ? <ToastCard text={text} /> : null;
}

/** Shows the wipe banner while the remote wipe runs. */
export function WipeBar() {
  const seconds = useGame((s) => s.wipeSeconds);
  return seconds === null ? null : <WipeBanner seconds={seconds} />;
}
