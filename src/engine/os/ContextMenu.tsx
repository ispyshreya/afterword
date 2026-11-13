import { Fragment, useEffect, useRef, useState } from "react";
import { contentById } from "../../content";
import { detailCards } from "../../content/pins";
import { ContentItem } from "../../content/types";
import { appItems, viewOf } from "../../content/visibility";
import { useGame } from "../state/store";
import { toStage } from "./WindowManager";
import { isContextKey, menuKey } from "./keyboard";
import { isEditable } from "./shortcuts";
import { VersionsTab } from "./VersionsTab";
import { currentVersion } from "../../content/versions";

/** Afterword's tag set, offered on every file and item. */
export const TAGS = [
  "Personal",
  "Financial",
  "Sensitive",
  "Keep for Family",
  "Destroy",
];

/**
 * A right-click menu: on a file or item (pinnable, taggable), or on
 * something that only opens and has properties (an app shortcut, a folder).
 */
type Menu = {
  x: number;
  y: number;
  item?: ContentItem;
  props?: PropertiesView;
  onOpen?: () => void;
  /** A file the player may rename (My Files): the menu offers Rename. */
  onRename?: () => void;
  /** What had focus, or was right-clicked: focus returns there. */
  opener?: HTMLElement | null;
};

/** Properties shown for an item: the basics, plus metadata with the Inspector. */
export type PropertiesView = {
  title: string;
  rows: [string, string][];
  meta?: Record<string, string>;
  /**
   * The file these properties belong to (content id), when it is a file:
   * the dialog then has a Previous versions tab (content/versions.ts).
   */
  fileId?: string;
};

/** Properties on screen: what they describe, and the item when it can be pinned. */
type PropertiesState = { view: PropertiesView; item?: ContentItem };

/**
 * The separate card that holds an item's technical record (a message's
 * received headers), when the player can see it right now.
 */
export function detailCardOf(item: ContentItem): ContentItem | null {
  const id = detailCards[item.id];
  if (!id) return null;
  const detail = contentById[id];
  if (!detail) return null;
  return appItems(detail.app, viewOf(useGame.getState())).some(
    (i) => i.id === detail.id,
  )
    ? detail
    : null;
}

/** The properties rows for a file or item. */
export function itemProperties(item: ContentItem): PropertiesView {
  const rows: [string, string][] = [
    ["Type", item.kind ? kindLabel[item.kind] : "Document"],
    ["Location", item.path ?? `${item.app} / ${item.folder}`],
    ["Modified", item.date.replace("T", " · ")],
  ];
  return {
    title: item.title,
    rows,
    meta: item.meta,
    ...(isFileItem(item) ? { fileId: item.id } : {}),
  };
}
/** Apps whose items are files on the device (My Files lists them). */
const FILE_APPS = ["My Files", "Notes", "Tally", "Waveline", "Snapshots"];
/** Is this item a file of its own (not a message, a page or a reading)? */
export const isFileItem = (item: ContentItem) =>
  FILE_APPS.includes(item.app) && !item.readingOf && !!contentById[item.id];
const kindLabel: Record<string, string> = {
  text: "Text document",
  image: "Image",
  audio: "Audio recording",
  video: "Video",
  pdf: "PDF document",
  sheet: "Spreadsheet",
};

/** One entry of a context menu. */
export type MenuAction =
  | { type: "open" }
  | { type: "rename" }
  | { type: "pin" }
  | { type: "unpin" }
  | { type: "properties" }
  | { type: "copy" }
  | { type: "tag"; tag: string };

/**
 * The entries of a context menu, in order. They depend only on whether the
 * thing opens and whether it is already pinned: never on whether it matters.
 */
export function menuActions(
  item: ContentItem | null,
  opens: boolean,
  pinned: string[],
  renames = false,
): { action: MenuAction; label: string }[] {
  const out: { action: MenuAction; label: string }[] = [];
  if (opens) out.push({ action: { type: "open" }, label: "Open" });
  if (renames) out.push({ action: { type: "rename" }, label: "Rename" });
  if (item)
    out.push(
      pinned.includes(item.evidenceId || item.id)
        ? { action: { type: "unpin" }, label: "Unpin from Notebook" }
        : { action: { type: "pin" }, label: "Pin to Notebook" },
    );
  out.push({ action: { type: "properties" }, label: "Properties" });
  if (item) {
    out.push({ action: { type: "copy" }, label: "Copy text" });
    for (const tag of TAGS)
      out.push({ action: { type: "tag", tag }, label: tag });
  }
  return out;
}

/** Carry out a menu entry that acts on the item itself. */
export function applyMenuAction(action: MenuAction, item: ContentItem) {
  const g = useGame.getState();
  if (action.type === "pin") g.pin(item.id, item);
  else if (action.type === "unpin") g.unpin(item.evidenceId || item.id);
  else if (action.type === "tag") g.tag(item.id, action.tag);
  else if (action.type === "copy")
    void navigator.clipboard
      ?.writeText(item.body)
      .then(() => g.toast("Text copied."))
      .catch(() => g.toast("Select the text to copy it."));
}

export default function ContextMenu() {
  const g = useGame(),
    [menu, setMenu] = useState<Menu | null>(null),
    [properties, setProperties] = useState<PropertiesState | null>(null),
    [tab, setTab] = useState<"general" | "versions">("general");
  const menuRef = useRef<HTMLDivElement>(null),
    closeRef = useRef<HTMLButtonElement>(null),
    opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const show = (event: Event) => {
      const detail = (event as CustomEvent).detail as Menu;
      opener.current = detail.opener ?? null;
      setMenu(detail);
    };
    const showProps = (event: Event) => {
      setTab("general");
      setProperties({ view: (event as CustomEvent).detail });
    };
    // A press elsewhere moves focus by itself; leaving the app does not.
    // Capture: some chrome (a title bar) keeps its presses to itself.
    const hide = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".context-menu"))
        setMenu(null);
    };
    const leave = () => {
      setMenu((open) => {
        if (open) restoreFocus(opener.current);
        return null;
      });
    };
    // The context-menu key or Shift+F10 opens the focused thing's menu.
    const key = (e: KeyboardEvent) => {
      if (!isContextKey(e)) return;
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el.closest(".context-menu")) return;
      if (isEditable(el) || !el.closest(".stage")) return;
      e.preventDefault();
      openContextFromKeyboard(el);
    };
    window.addEventListener("afterword-context", show);
    window.addEventListener("afterword-properties", showProps);
    window.addEventListener("pointerdown", hide, true);
    window.addEventListener("blur", leave);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("afterword-context", show);
      window.removeEventListener("afterword-properties", showProps);
      window.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("blur", leave);
      window.removeEventListener("keydown", key);
    };
  }, []);
  // Focus moves into the menu, onto its first entry.
  useEffect(() => {
    if (menu)
      menuRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]')
        ?.focus({ preventScroll: true });
  }, [menu]);
  useEffect(() => {
    if (properties) closeRef.current?.focus({ preventScroll: true });
  }, [properties]);
  const item = menu?.item ?? null;
  // A message's headers card, offered beside the message in Properties.
  const propsDetail =
    properties?.item && g.toolAvailable("Metadata Inspector")
      ? detailCardOf(properties.item)
      : null;
  /** Close the menu; after an action that stays put, focus goes back. */
  const close = (returnFocus = true) => {
    setMenu(null);
    if (returnFocus) restoreFocus(opener.current);
  };
  const closeProperties = () => {
    setProperties(null);
    restoreFocus(opener.current);
  };
  // While a menu or dialog is up it owns these keys, wherever focus is (a
  // press on its background can drop focus): Esc never reaches the window
  // beneath it.
  const open = menu !== null,
    dialog = properties !== null;
  useEffect(() => {
    if (!open && !dialog) return;
    const keys = (e: KeyboardEvent) => {
      if (dialog) {
        if (e.key !== "Escape" && e.key !== "Tab") return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") {
          closeProperties();
          return;
        }
        // Tab cycles through the dialog's controls (tabs, versions, Pin,
        // Close, a version's scrolling text) and never leaves it.
        const buttons = [
          ...(closeRef.current
            ?.closest(".properties-dialog")
            ?.querySelectorAll<HTMLElement>(
              'button:not(:disabled), [tabindex="0"]',
            ) ?? []),
        ];
        const at = buttons.indexOf(document.activeElement as HTMLElement);
        const next =
          at < 0
            ? buttons.length - 1
            : (at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        (buttons[next] ?? closeRef.current)?.focus();
        return;
      }
      const entries = [
        ...(menuRef.current?.querySelectorAll<HTMLElement>(
          '[role="menuitem"]',
        ) ?? []),
      ];
      const action = menuKey(
        e.key,
        entries.indexOf(document.activeElement as HTMLElement),
        entries.length,
      );
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      if (action.type === "focus") entries[action.index]?.focus();
      else close(action.returnFocus);
    };
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  }, [open, dialog]);
  const run = (action: MenuAction) => {
    if (!menu) return;
    if (action.type === "open") {
      const from = opener.current;
      close(false);
      menu.onOpen?.();
      // A new window takes focus itself; a row that opens in place keeps it.
      requestAnimationFrame(() => {
        const el = document.activeElement;
        if (!el || el === document.body) restoreFocus(from);
      });
      return;
    }
    if (action.type === "rename") {
      close(false);
      menu.onRename?.();
      return;
    }
    if (action.type === "properties") {
      const view = menu.props ?? (item ? itemProperties(item) : null);
      setTab("general");
      setProperties(view ? { view, item: item ?? undefined } : null);
      close(false);
      return;
    }
    if (item) applyMenuAction(action, item);
    close();
  };
  return (
    <>
      {menu && (
        <div
          role="menu"
          ref={menuRef}
          className="context-menu"
          style={{
            left: Math.min(1070, menu.x),
            top: Math.min(item ? 330 : 560, menu.y),
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {menuActions(item, !!menu.onOpen, g.evidence, !!menu.onRename).map(
            ({ action, label }) => (
              <Fragment key={label}>
                {action.type === "tag" && action.tag === TAGS[0] && (
                  <>
                    <hr />
                    <small>TAG</small>
                  </>
                )}
                <button
                  role="menuitem"
                  className={
                    action.type === "open"
                      ? "context-default"
                      : action.type === "tag" &&
                          item &&
                          g.tags[item.id] === action.tag
                        ? "checked"
                        : undefined
                  }
                  onClick={() => run(action)}
                >
                  {label}
                </button>
              </Fragment>
            ),
          )}
        </div>
      )}
      {properties && (
        <div className="modal-overlay">
          <section
            className="dialog properties-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Properties"
          >
            <h2>{properties.view.title}</h2>
            {properties.view.fileId && (
              <div className="props-tabs" role="tablist" aria-label="Properties">
                {(
                  [
                    ["general", "General"],
                    ["versions", "Previous versions"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    id={`props-tab-${id}`}
                    aria-selected={tab === id}
                    aria-controls={`props-panel-${id}`}
                    className={tab === id ? "selected" : undefined}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {properties.view.fileId && tab === "versions" ? (
              <VersionsTab fileId={properties.view.fileId} />
            ) : (
            <div
              role={properties.view.fileId ? "tabpanel" : undefined}
              id="props-panel-general"
              aria-labelledby={
                properties.view.fileId ? "props-tab-general" : undefined
              }
            >
            <dl>
              {modifiedNow(properties.view, g).flatMap(([k, v]) => [
                <dt key={k + "k"}>{k}</dt>,
                <dd key={k + "v"}>{v}</dd>,
              ])}
              {g.toolAvailable("Metadata Inspector") &&
                Object.entries(properties.view.meta || {}).flatMap(([k, v]) => [
                  <dt key={k + "mk"}>{k}</dt>,
                  <dd key={k + "mv"}>{v}</dd>,
                ])}
              {propsDetail &&
                Object.entries(propsDetail.meta || {}).flatMap(([k, v]) => [
                  <dt key={k + "dk"}>{k}</dt>,
                  <dd key={k + "dv"}>{v}</dd>,
                ])}
            </dl>
            {properties.view.meta &&
              Object.keys(properties.view.meta).length > 0 &&
              !g.toolAvailable("Metadata Inspector") && (
                <p>More details require Metadata Inspector.</p>
              )}
            </div>
            )}
            <div className="row properties-actions">
              {[properties.item, propsDetail].map(
                (card, i) =>
                  card && (
                    <PinToggle
                      key={card.id}
                      item={card}
                      label={i === 0 ? null : card.title}
                    />
                  ),
              )}
              <button ref={closeRef} onClick={closeProperties}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
/**
 * The General rows as they stand now: a file with an earlier save restored
 * in its place was modified when that save was made.
 */
function modifiedNow(
  view: PropertiesView,
  s: Parameters<typeof currentVersion>[1],
): [string, string][] {
  const now = view.fileId ? currentVersion(view.fileId, s) : null;
  if (!view.fileId || !s.versionRestored[view.fileId] || !now)
    return view.rows;
  return view.rows.map(([k, v]) =>
    k === "Modified" ? [k, now.date.replace("T", " · ")] : [k, v],
  );
}
/**
 * Pin or unpin from the Properties dialog: the same action as the menu's
 * entry, for the item the dialog describes (or its headers card).
 */
function PinToggle({
  item,
  label,
}: {
  item: ContentItem;
  /** Names a second card in the same dialog; null for the item itself. */
  label: string | null;
}) {
  const pinned = useGame((s) =>
    s.evidence.includes(item.evidenceId || item.id),
  );
  const action: MenuAction = pinned ? { type: "unpin" } : { type: "pin" };
  const verb = pinned ? "Unpin" : "Pin";
  return (
    <button onClick={() => applyMenuAction(action, item)}>
      {label
        ? `${verb} ${label}`
        : pinned
          ? "Unpin from Notebook"
          : "Pin to Notebook"}
    </button>
  );
}
/**
 * Hand focus back: to what opened the menu, or, if that has gone, to the
 * active window. Never scrolls: a long document stays where the player was.
 */
function restoreFocus(el: HTMLElement | null) {
  const target =
    el?.isConnected && el !== document.body
      ? el
      : document.querySelector<HTMLElement>(".os-window.active");
  target?.focus({ preventScroll: true });
}
function appProperties(name: string): PropertiesView {
  return {
    title: name,
    rows: [
      ["Type", "Application shortcut"],
      ["Location", "C:\\Users\\wren\\Desktop"],
      ["Target", `C:\\Bramble\\Apps\\${name}`],
    ],
  };
}
/** When a menu was last opened from the keyboard. */
let keyboardOpenedAt = -Infinity;
function dispatchMenu(
  event: React.MouseEvent,
  detail: Omit<Menu, "x" | "y" | "opener">,
) {
  event.preventDefault();
  event.stopPropagation();
  // The browser may follow the menu key with its own contextmenu event; the
  // menu the game opened for that key press already stands.
  if (
    event.type === "contextmenu" &&
    event.nativeEvent.isTrusted &&
    performance.now() - keyboardOpenedAt < 500
  )
    return;
  const target = event.currentTarget as unknown;
  // Enter on a button whose click opens a menu has no pointer position.
  const at =
    event.type === "click" &&
    event.detail === 0 &&
    target instanceof HTMLElement
      ? anchorOf(target)
      : { clientX: event.clientX, clientY: event.clientY };
  const p = toStage(at.clientX, at.clientY);
  // Focus goes back to whatever had it inside the target (a play button in a
  // message), else to the target if it can hold focus, else where it was.
  const active = document.activeElement as HTMLElement | null;
  const opener =
    target instanceof HTMLElement &&
    target.tabIndex >= 0 &&
    !(active && target.contains(active))
      ? target
      : active;
  window.dispatchEvent(
    new CustomEvent("afterword-context", {
      detail: { x: p.x, y: p.y, opener, ...detail },
    }),
  );
}
/** Where a keyboard-opened menu appears: the visible top-left of the element. */
function anchorOf(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const pane = el.closest(".window-body")?.getBoundingClientRect();
  const left = Math.max(r.left, pane?.left ?? r.left),
    top = Math.max(r.top, pane?.top ?? r.top);
  return {
    clientX: left + Math.min(24, r.width / 2),
    clientY: top + Math.min(20, r.height / 2),
  };
}
/**
 * Open the context menu of a focused element from the keyboard: the same
 * menu a right-click opens.
 */
export function openContextFromKeyboard(el: HTMLElement) {
  keyboardOpenedAt = performance.now();
  el.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      ...anchorOf(el),
    }),
  );
}
/**
 * Enter on something that does not open by itself (a message bubble, a
 * reader, a photo) opens its menu, so Pin is one key away. Enter on a control
 * inside it (a play button, a link, a select) stays with that control; Space
 * keeps scrolling.
 */
export function menuOnEnter(event: React.KeyboardEvent<HTMLElement>) {
  if (event.target !== event.currentTarget) return;
  if (event.key !== "Enter") return;
  event.preventDefault();
  openContextFromKeyboard(event.currentTarget);
}
/** Right-click menu for a file or item: Open, Pin, Properties, Copy text, Tag. */
export function openContext(
  event: React.MouseEvent,
  item: ContentItem,
  onOpen?: () => void,
  props?: PropertiesView,
  onRename?: () => void,
) {
  dispatchMenu(event, { item, onOpen, props, onRename });
}
/** "Open" for a list row: does what clicking the row does. */
export function clickTarget(event: React.MouseEvent): () => void {
  const el = event.currentTarget as HTMLElement;
  return () => el.click();
}
/** Right-click menu for an app shortcut. */
export function openAppContext(
  event: React.MouseEvent,
  name: string,
  onOpen: () => void,
) {
  dispatchMenu(event, { props: appProperties(name), onOpen });
}
/** Right-click menu for something that only opens (a folder, a drive). */
export function openPlainContext(
  event: React.MouseEvent,
  props: PropertiesView,
  onOpen: () => void,
) {
  dispatchMenu(event, { props, onOpen });
}
/** Show the Properties dialog for anything (used by explorer views). */
export function showProperties(view: PropertiesView) {
  window.dispatchEvent(
    new CustomEvent("afterword-properties", { detail: view }),
  );
}
/** The item being dragged, so a drop on the Notebook tab can pin it. */
let dragged: ContentItem | null = null;
export function startPinDrag(event: React.DragEvent, item: ContentItem) {
  dragged = item;
  event.dataTransfer.setData("text/plain", item.id);
  event.dataTransfer.effectAllowed = "copy";
}
/** Pin whatever was dropped (from any app) onto the Notebook. */
export function pinDropped(event: React.DragEvent) {
  event.preventDefault();
  const id = event.dataTransfer.getData("text/plain");
  if (!id) return;
  useGame.getState().pin(id, dragged?.id === id ? dragged : undefined);
  dragged = null;
}
