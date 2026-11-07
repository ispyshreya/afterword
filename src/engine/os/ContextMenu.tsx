import { useEffect, useState } from "react";
import { ContentItem } from "../../content/types";
import { useGame } from "../state/store";
import { toStage } from "./WindowManager";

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
};

/** Properties shown for an item: the basics, plus metadata with the Inspector. */
export type PropertiesView = {
  title: string;
  rows: [string, string][];
  meta?: Record<string, string>;
};

/** The properties rows for a file or item. */
export function itemProperties(item: ContentItem): PropertiesView {
  const rows: [string, string][] = [
    ["Type", item.kind ? kindLabel[item.kind] : "Document"],
    ["Location", item.path ?? `${item.app} / ${item.folder}`],
    ["Modified", item.date.replace("T", " · ")],
  ];
  return { title: item.title, rows, meta: item.meta };
}
const kindLabel: Record<string, string> = {
  text: "Text document",
  image: "Image",
  audio: "Audio recording",
  video: "Video",
  pdf: "PDF document",
  sheet: "Spreadsheet",
};

export default function ContextMenu() {
  const g = useGame(),
    [menu, setMenu] = useState<Menu | null>(null),
    [properties, setProperties] = useState<PropertiesView | null>(null);
  useEffect(() => {
    const show = (event: Event) => setMenu((event as CustomEvent).detail);
    const showProps = (event: Event) =>
      setProperties((event as CustomEvent).detail);
    const hide = () => setMenu(null);
    window.addEventListener("afterword-context", show);
    window.addEventListener("afterword-properties", showProps);
    window.addEventListener("pointerdown", hide);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("afterword-context", show);
      window.removeEventListener("afterword-properties", showProps);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);
  const item = menu?.item ?? null;
  const close = () => setMenu(null);
  return (
    <>
      {menu && (
        <div
          role="menu"
          className="context-menu"
          style={{
            left: Math.min(1070, menu.x),
            top: Math.min(item ? 330 : 560, menu.y),
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {menu.onOpen && (
            <button
              role="menuitem"
              className="context-default"
              onClick={() => {
                menu.onOpen!();
                close();
              }}
            >
              Open
            </button>
          )}
          {item &&
            (g.evidence.includes(item.evidenceId || item.id) ? (
              <button
                role="menuitem"
                onClick={() => {
                  g.unpin(item.evidenceId || item.id);
                  close();
                }}
              >
                Unpin from Notebook
              </button>
            ) : (
              <button
                role="menuitem"
                onClick={() => {
                  g.pin(item.id, item);
                  close();
                }}
              >
                Pin to Notebook
              </button>
            ))}
          <button
            role="menuitem"
            onClick={() => {
              setProperties(
                menu.props ?? (item ? itemProperties(item) : null),
              );
              close();
            }}
          >
            Properties
          </button>
          {item && (
            <>
              <button
                role="menuitem"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(item.body)
                    .then(() => g.toast("Text copied."))
                    .catch(() => g.toast("Select the text to copy it."));
                  close();
                }}
              >
                Copy text
              </button>
              <hr />
              <small>TAG</small>
              {TAGS.map((tag) => (
                <button
                  role="menuitem"
                  key={tag}
                  className={g.tags[item.id] === tag ? "checked" : undefined}
                  onClick={() => {
                    g.tag(item.id, tag);
                    close();
                  }}
                >
                  {tag}
                </button>
              ))}
            </>
          )}
        </div>
      )}
      {properties && (
        <div className="modal-overlay">
          <section
            className="dialog properties-dialog"
            role="dialog"
            aria-label="Properties"
          >
            <h2>{properties.title}</h2>
            <dl>
              {properties.rows.flatMap(([k, v]) => [
                <dt key={k + "k"}>{k}</dt>,
                <dd key={k + "v"}>{v}</dd>,
              ])}
              {g.toolAvailable("Metadata Inspector") &&
                Object.entries(properties.meta || {}).flatMap(([k, v]) => [
                  <dt key={k + "mk"}>{k}</dt>,
                  <dd key={k + "mv"}>{v}</dd>,
                ])}
            </dl>
            {properties.meta &&
              Object.keys(properties.meta).length > 0 &&
              !g.toolAvailable("Metadata Inspector") && (
                <p>More details require Metadata Inspector.</p>
              )}
            <button onClick={() => setProperties(null)}>Close</button>
          </section>
        </div>
      )}
    </>
  );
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
function dispatchMenu(
  event: React.MouseEvent,
  detail: Omit<Menu, "x" | "y">,
) {
  event.preventDefault();
  event.stopPropagation();
  const p = toStage(event.clientX, event.clientY);
  window.dispatchEvent(
    new CustomEvent("afterword-context", {
      detail: { x: p.x, y: p.y, ...detail },
    }),
  );
}
/** Right-click menu for a file or item: Open, Pin, Properties, Copy text, Tag. */
export function openContext(
  event: React.MouseEvent,
  item: ContentItem,
  onOpen?: () => void,
  props?: PropertiesView,
) {
  dispatchMenu(event, { item, onOpen, props });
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
