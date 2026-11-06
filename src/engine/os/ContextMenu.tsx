import { useEffect, useState } from "react";
import { ContentItem } from "../../content/types";
import { useGame } from "../state/store";
export default function ContextMenu() {
  const g = useGame(),
    [menu, setMenu] = useState<{
      x: number;
      y: number;
      item: ContentItem;
    } | null>(null),
    [properties, setProperties] = useState<ContentItem | null>(null);
  useEffect(() => {
    const show = (event: Event) => setMenu((event as CustomEvent).detail);
    const hide = () => setMenu(null);
    window.addEventListener("afterword-context", show);
    window.addEventListener("pointerdown", hide);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("afterword-context", show);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);
  return (
    <>
      {menu && (
        <div
          role="menu"
          className="context-menu"
          style={{ left: Math.min(1070, menu.x), top: Math.min(400, menu.y) }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {g.evidence.includes(menu.item.evidenceId || menu.item.id) ? (
            <button
              role="menuitem"
              onClick={() => {
                g.unpin(menu.item.evidenceId || menu.item.id);
                setMenu(null);
              }}
            >
              Unpin from Notebook
            </button>
          ) : (
            <button
              role="menuitem"
              onClick={() => {
                g.pin(menu.item.id, menu.item);
                setMenu(null);
              }}
            >
              Pin to Notebook
            </button>
          )}
          <button
            role="menuitem"
            onClick={() => {
              setProperties(menu.item);
              setMenu(null);
            }}
          >
            Properties
          </button>
          <button
            role="menuitem"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(menu.item.body)
                .then(() => g.toast("Text copied."))
                .catch(() => g.toast("Select the text to copy it."));
              setMenu(null);
            }}
          >
            Copy text
          </button>
          <hr />
          <small>TAG</small>
          {[
            "Personal",
            "Financial",
            "Sensitive",
            "Keep for Family",
            "Destroy",
          ].map((tag) => (
            <button
              role="menuitem"
              key={tag}
              onClick={() => {
                g.tag(menu.item.id, tag);
                setMenu(null);
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      )}
      {properties && (
        <div className="modal-overlay">
          <section className="dialog properties-dialog">
            <h2>{properties.title}</h2>
            <dl>
              <dt>Type</dt>
              <dd>{properties.kind || "Document"}</dd>
              <dt>Location</dt>
              <dd>{properties.folder}</dd>
              <dt>Modified</dt>
              <dd>{properties.date.replace("T", " · ")}</dd>
              {g.toolAvailable("Metadata Inspector") &&
                Object.entries(properties.meta || {}).flatMap(([k, v]) => [
                  <dt key={k + "k"}>{k}</dt>,
                  <dd key={k + "v"}>{v}</dd>,
                ])}
            </dl>
            {!g.toolAvailable("Metadata Inspector") && (
              <p>More details require Metadata Inspector.</p>
            )}
            <button onClick={() => setProperties(null)}>Close</button>
          </section>
        </div>
      )}
    </>
  );
}
export function openContext(event: React.MouseEvent, item: ContentItem) {
  event.preventDefault();
  event.stopPropagation();
  const stage = document.querySelector(".stage")!.getBoundingClientRect(),
    scale = stage.width / 1280;
  window.dispatchEvent(
    new CustomEvent("afterword-context", {
      detail: {
        x: (event.clientX - stage.left) / scale,
        y: (event.clientY - stage.top) / scale,
        item,
      },
    }),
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
