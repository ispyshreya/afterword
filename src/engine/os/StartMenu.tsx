import { Icon, appNames } from "../sprites/PixelSprite";
import { useGame } from "../state/store";
import type { OpenApp } from "./WindowManager";

export function startMenuApps(tidepoolListed: boolean): string[] {
  return [
    ...appNames.filter((n) => n !== "TIDEPOOL" || tidepoolListed),
    "Chat",
    "Case File",
  ];
}

export default function StartMenu({
  open,
  onClose,
  onPortal,
}: {
  open: OpenApp;
  onClose: () => void;
  /** Back to the contractor portal (the caller saves). */
  onPortal: () => void;
}) {
  const g = useGame();
  return (
    <div className="start-menu">
      <h2>Wren Castellano</h2>
      <p>Bramble OS · WREN-MBP</p>
      {startMenuApps(g.gate("tidepoolInStartMenu")).map((name) => (
        <button
          key={name}
          onClick={() => {
            open(name);
            onClose();
          }}
        >
          <Icon name={name} size={24} />
          {name}
        </button>
      ))}
      <button
        onClick={() => {
          onPortal();
          onClose();
        }}
      >
        Contractor portal
      </button>
      <button onClick={() => g.requestQuit(true)}>Save & Quit…</button>
    </div>
  );
}
