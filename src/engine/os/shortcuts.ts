/**
 * Global keyboard shortcuts. The decision is pure so it can be tested; App
 * performs the action.
 */
export type ShortcutContext = {
  /** Current top-level screen: "desktop", "menu", "boot", ... */
  screen: string;
  /** An ending sequence is playing. */
  ending: boolean;
  /** Focus is in a text field, text area, select or editable element. */
  editing: boolean;
  /** A confirmation dialog is open. */
  dialog: boolean;
  startMenu: boolean;
  quitPrompt: boolean;
  debugAllowed: boolean;
  /** Debug build or --capture launch. */
  trailerAllowed?: boolean;
};
export type ShortcutAction =
  | "openNotebook"
  | "toggleDebug"
  | "toggleTrailer"
  | "toggleLoop"
  | "nextSetPiece"
  | "focusSearch"
  | "closeDialog"
  | "cancelQuit"
  | "closeStartMenu"
  | "closeTopWindow"
  | null;

export function shortcutFor(
  e: { key: string; ctrlKey: boolean; shiftKey: boolean },
  ctx: ShortcutContext,
): ShortcutAction {
  const key = e.key.toLowerCase();
  const onDesktop = ctx.screen === "desktop" && !ctx.ending;
  if (e.ctrlKey && e.shiftKey && key === "d")
    return ctx.debugAllowed ? "toggleDebug" : null;
  if (e.ctrlKey && e.shiftKey && (key === "t" || key === "l" || key === "j")) {
    if (!ctx.trailerAllowed) return null;
    if (key === "t") return "toggleTrailer";
    return key === "l" ? "toggleLoop" : "nextSetPiece";
  }
  if (e.ctrlKey && key === "n") return onDesktop ? "openNotebook" : null;
  if (e.ctrlKey && key === "f") return onDesktop ? "focusSearch" : null;
  if (key === "escape") {
    if (ctx.dialog) return "closeDialog";
    if (ctx.quitPrompt) return "cancelQuit";
    if (ctx.editing) return null;
    if (ctx.startMenu) return "closeStartMenu";
    return onDesktop ? "closeTopWindow" : null;
  }
  return null;
}

export function isEditable(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return ![
      "button",
      "checkbox",
      "radio",
      "range",
      "submit",
      "reset",
      "color",
      "file",
    ].includes(type);
  }
  return (el as HTMLElement).isContentEditable === true;
}

/** The active window's own search box, if its app has one. */
export const activeSearchSelector = ".os-window.active [data-app-search]";
