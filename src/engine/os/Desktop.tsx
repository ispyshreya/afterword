import { Icon, appNames } from "../sprites/PixelSprite";
import { useGame } from "../state/store";
import { WIPE_TOTAL_SECONDS } from "../systems/clock";
import type { OpenApp } from "./WindowManager";

/** Desktop icons fade out one by one while the remote wipe runs. */
const DESKTOP_APPS = 16;
const SECONDS_PER_ICON = 20;

export function visibleDesktopApps(wipeSeconds: number | null): string[] {
  return appNames
    .slice(0, DESKTOP_APPS)
    .filter(
      (name, i) =>
        wipeSeconds === null ||
        name === "Postbox" ||
        i <
          DESKTOP_APPS -
            Math.floor((WIPE_TOTAL_SECONDS - wipeSeconds) / SECONDS_PER_ICON),
    );
}

/** The desktop surface: brand mark, app icons and the sticky note. */
export default function Desktop({ open }: { open: OpenApp }) {
  const g = useGame();
  return (
    <>
      <div className="desktop-brand">
        <span>bramble</span> OS 3.1 <small>make yourself at home.</small>
      </div>
      <div className="desktop-icons">
        {visibleDesktopApps(g.wipeSeconds).map((name) => (
          <button
            key={name}
            className="desktop-icon"
            onDoubleClick={() => open(name)}
            onKeyDown={(e) => {
              if (e.key === "Enter") open(name);
            }}
          >
            <Icon name={name} size={40} />
            <span>{name}</span>
          </button>
        ))}
        {g.gate("listenerOnDesktop") &&
          ["READ_ME_LISTENER.txt", "TIDEPOOL"].map((name) => (
            <button
              key={name}
              className="desktop-icon listener-icon"
              onDoubleClick={() => open(name)}
            >
              <Icon name={name} size={40} />
              <span>{name}</span>
            </button>
          ))}
      </div>
      <aside className="sticky">
        ep 9 — DON'T let T<br />
        talk you out of it.<small>— w.</small>
      </aside>
    </>
  );
}
