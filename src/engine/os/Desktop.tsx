import { useState } from "react";
import { Icon, appNames } from "../sprites/PixelSprite";
import { useGame } from "../state/store";
import { WIPE_TOTAL_SECONDS } from "../systems/clock";
import { contentById } from "../../content";
import { allocateIcons } from "./iconGrid";
import { openAppContext, openContext } from "./ContextMenu";
import { centerOf, type OpenApp } from "./WindowManager";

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

/** Shortcuts that appear on the desktop late in the story. */
export const lateDesktopIcons = ["READ_ME_LISTENER.txt", "TIDEPOOL"];
/** File behind a late desktop shortcut, if it is a document. */
const lateIconFile: Record<string, string> = {
  "READ_ME_LISTENER.txt": "listener",
};

/**
 * Every icon that can ever be on the desktop, in grid order. Cells are
 * allocated over this full list, so icons never overlap and never move
 * when others appear or vanish.
 */
export const desktopIconOrder = [
  ...appNames.slice(0, DESKTOP_APPS),
  ...lateDesktopIcons,
];
export const desktopIconCells = allocateIcons(desktopIconOrder);

/** The desktop surface: brand mark, app icons and the sticky note. */
export default function Desktop({ open }: { open: OpenApp }) {
  const g = useGame(),
    [selected, setSelected] = useState<string | null>(null);
  const shown = [
    ...visibleDesktopApps(g.wipeSeconds),
    ...(g.gate("listenerOnDesktop") ? lateDesktopIcons : []),
  ];
  const launch = (name: string, el: Element | null) =>
    open(name, name, name, centerOf(el));
  return (
    <>
      <div className="desktop-brand">
        <span>bramble</span> OS 3.1 <small>make yourself at home.</small>
      </div>
      <div
        className="desktop-icons"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
      >
        {shown.map((name) => {
          const cell = desktopIconCells[name],
            file = lateIconFile[name] ? contentById[lateIconFile[name]] : null;
          return (
            <button
              key={name}
              data-icon={name}
              className={`desktop-icon ${lateDesktopIcons.includes(name) ? "listener-icon" : ""} ${selected === name ? "selected" : ""}`}
              style={{ left: cell.x, top: cell.y }}
              onClick={() => setSelected(name)}
              onDoubleClick={(e) => launch(name, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === "Enter") launch(name, e.currentTarget);
              }}
              onContextMenu={(e) => {
                setSelected(name);
                const target = e.currentTarget;
                if (file)
                  openContext(e, file, () => launch(name, target));
                else openAppContext(e, name, () => launch(name, target));
              }}
            >
              <Icon name={name} size={32} />
              <span>{name}</span>
            </button>
          );
        })}
      </div>
      <aside className="sticky">
        ep 9 — DON'T let T<br />
        talk you out of it.<small>— w.</small>
      </aside>
    </>
  );
}
