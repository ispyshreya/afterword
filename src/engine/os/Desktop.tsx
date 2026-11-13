import { CSSProperties, useEffect, useState } from "react";
import { audio } from "../audio/AudioEngine";
import { Icon, appNames } from "../../art-next/PixelSprite";
import { useGame } from "../state/store";
import { WIPE_TOTAL_SECONDS } from "../systems/clock";
import { contentById } from "../../content";
import { allocateIcons } from "./iconGrid";
import { openAppContext, openContext } from "./ContextMenu";
import { centerOf, lastPressPoint, type OpenApp } from "./WindowManager";
import { Rect } from "./windowGeometry";
import { NewsDot, newsProps } from "./NewsDot";
import { appHasNews, newsKey } from "../../content/news";
import { ICON_DRIFT_COOLDOWN_MS, pickDrift } from "../vfx/schedule";
import { climaxStage, stageRank } from "../vfx/climax";
import {
  desktopFileIds,
  desktopFileNodes,
  desktopNewsId,
  lateDesktopIcons,
  lateIconFile,
} from "../../content/news";
import { fsView, nodeVanishing } from "../../content/filesystem";
import { viewOf } from "../../content/visibility";
import { nodeItem, nodeProperties, openNode } from "./openFile";
import { useFx } from "../vfx/fxStore";

/** The desktop's own sticky note (a file in the Desktop folder too). */
export const STICKY_NOTE = "sticky_note";
/** The grid key of a document's desktop icon. */
export const desktopFileKey = (id: string) => "file:" + id;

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

/** Icons the wipe takes in the coming second: they fade out now. */
export function vanishingDesktopApps(wipeSeconds: number | null): string[] {
  if (wipeSeconds === null || wipeSeconds <= 1) return [];
  const next = visibleDesktopApps(wipeSeconds - 1);
  return visibleDesktopApps(wipeSeconds).filter((n) => !next.includes(n));
}

/** How often the desktop considers letting an icon drift (level 4+). */
const DRIFT_CHECK_MS = 45000;
/** Chance per check, once the cooldown is over. */
const DRIFT_CHANCE = 0.35;

/** Shortcuts that appear on the desktop late in the story (content/news). */
export { lateDesktopIcons };

/**
 * Every icon that can ever be on the desktop, in grid order. Cells are
 * allocated over this full list, so icons never overlap and never move
 * when others appear or vanish.
 */
export const desktopIconOrder = [
  ...appNames.slice(0, DESKTOP_APPS),
  ...lateDesktopIcons,
  ...desktopFileIds.map(desktopFileKey),
];
export const desktopIconCells = allocateIcons(desktopIconOrder);

/** The desktop surface: brand mark, app icons and the sticky note. */
export default function Desktop({ open }: { open: OpenApp }) {
  const g = useGame(),
    [selected, setSelected] = useState<string | null>(null),
    // Icon drift (level 4+): one icon sits one cell away until clicked.
    [drift, setDrift] = useState<{ name: string; to: Rect } | null>(null);
  const ghostPicked = useFx((s) => s.ghostPicked),
    ghostHeld = useFx((s) => s.ghostHeld);
  // Documents that sit on the desktop itself (content/news.ts).
  const files = desktopFileNodes(fsView(viewOf(g)).files);
  const stickyHere = !g.trashed.includes(STICKY_NOTE);
  const shown = [
    ...visibleDesktopApps(g.wipeSeconds),
    ...(g.gate("listenerOnDesktop") ? lateDesktopIcons : []),
  ];
  const vanishing = vanishingDesktopApps(g.wipeSeconds);
  // From the climax's second stage, an icon the wipe takes flies into the
  // Recycle Bin instead of flickering out (Reduce Motion: the same fade).
  const flying = stageRank(climaxStage(g.wipeSeconds)) >= stageRank("unease");
  const drifting = g.corruption >= 4 && g.wipeSeconds === null;
  useEffect(() => {
    if (!drifting) {
      setDrift(null);
      return;
    }
    let last = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - last < ICON_DRIFT_COOLDOWN_MS) return;
      if (Math.random() > DRIFT_CHANCE) return;
      const icons = shown.map((name) => ({
        name,
        cell: desktopIconCells[name],
      }));
      const pick = pickDrift(icons, lastPressPoint(60000));
      if (!pick) return;
      last = Date.now();
      setDrift(pick);
    }, DRIFT_CHECK_MS);
    return () => clearInterval(timer);
  }, [drifting, shown.join("|")]);
  const late = (name: string) => lateDesktopIcons.includes(name);
  // A late shortcut is new until it is opened; an app is new while
  // something inside it is.
  const isNew = (name: string) =>
    late(name)
      ? g.fresh.includes(newsKey("Desktop", desktopNewsId(name)))
      : appHasNews(g.fresh, g.appNews, name);
  const launch = (name: string, el: Element | null) => {
    if (late(name)) g.seen(newsKey("Desktop", desktopNewsId(name)));
    open(name, name, name, centerOf(el));
  };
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
            moved = drift?.name === name ? drift.to : null,
            file = lateIconFile[name] ? contentById[lateIconFile[name]] : null;
          return (
            <button
              key={name}
              data-icon={name}
              {...newsProps(isNew(name))}
              className={`desktop-icon ${lateDesktopIcons.includes(name) ? "listener-icon" : ""} ${selected === name ? "selected" : ""} ${vanishing.includes(name) ? (flying ? "wipe-vanish wipe-fly" : "wipe-vanish") : ""} ${drift?.name === name ? "drifted" : ""}`}
              style={{
                left: cell.x,
                top: cell.y,
                ...(flying && vanishing.includes(name)
                  ? ({
                      "--bin-x": `${desktopIconCells["Recycle Bin"].x - cell.x}px`,
                      "--bin-y": `${desktopIconCells["Recycle Bin"].y - cell.y}px`,
                    } as CSSProperties)
                  : {}),
                // A transform, so the drift is a compositor-only slide.
                ...(moved
                  ? {
                      transform: `translate(${moved.x - cell.x}px, ${moved.y - cell.y}px)`,
                    }
                  : {}),
              }}
              onClick={() => {
                setSelected(name);
                // A drifted icon snaps back when the player clicks it.
                if (drift?.name === name) setDrift(null);
              }}
              onDoubleClick={(e) => {
                audio.sfx("doubleClick");
                launch(name, e.currentTarget);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") launch(name, e.currentTarget);
              }}
              onContextMenu={(e) => {
                setSelected(name);
                const target = e.currentTarget;
                if (file) openContext(e, file, () => launch(name, target));
                else openAppContext(e, name, () => launch(name, target));
              }}
            >
              <Icon name={name} size={32} />
              <span>{name}</span>
              {isNew(name) && <NewsDot corner />}
            </button>
          );
        })}
        {files.map((node) => {
          const key = desktopFileKey(node.id),
            cell = desktopIconCells[key],
            item = nodeItem(node),
            fresh = g.fresh.includes(newsKey("Desktop", node.id));
          const launchFile = () => {
            g.seen(newsKey("Desktop", node.id));
            openNode(open, node);
          };
          return (
            <button
              key={key}
              data-icon={key}
              data-desktop-file={node.id}
              {...newsProps(fresh)}
              className={`desktop-icon desktop-file ${selected === key || ghostPicked === node.id ? "selected" : ""} ${ghostHeld === node.id ? "ghost-held" : ""} ${nodeVanishing(node, g.wipeSeconds) ? "wipe-vanish" : ""}`}
              style={{ left: cell.x, top: cell.y }}
              onClick={() => setSelected(key)}
              onDoubleClick={() => {
                audio.sfx("doubleClick");
                launchFile();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") launchFile();
              }}
              onContextMenu={(e) => {
                setSelected(key);
                openContext(e, item, launchFile, nodeProperties(node));
              }}
            >
              <Icon name="Text File" size={32} />
              <span>{node.name}</span>
              {fresh && <NewsDot corner />}
            </button>
          );
        })}
      </div>
      {stickyHere && (
        <aside
          className={`sticky ${ghostHeld === STICKY_NOTE ? "ghost-held" : ""} ${ghostPicked === STICKY_NOTE ? "ghost-picked" : ""}`}
          data-desktop-file={STICKY_NOTE}
        >
          ep 9 — DON'T let T<br />
          talk you out of it.<small>— w.</small>
        </aside>
      )}
    </>
  );
}
