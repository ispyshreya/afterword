import { PixelSprite } from "../sprites/PixelSprite";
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

/** The remote-wipe progress banner. */
export function WipeBanner({ seconds }: { seconds: number }) {
  return (
    <div className="wipe-bar">
      <span>REMOTE WIPE IN PROGRESS</span>
      <progress max={WIPE_TOTAL_SECONDS} value={WIPE_TOTAL_SECONDS - seconds} />
      <strong>{countdownLabel(seconds)}</strong>
      <small>Local files are being removed. Drive T: remains mounted.</small>
    </div>
  );
}

/** Shows the store's current toast, if any. */
export function Toast() {
  const text = useGame((s) => s.toastText);
  return text ? <ToastCard text={text} /> : null;
}

/** Shows the wipe banner while the remote wipe runs. */
export function WipeBar() {
  const seconds = useGame((s) => s.wipeSeconds);
  return seconds === null ? null : <WipeBanner seconds={seconds} />;
}
