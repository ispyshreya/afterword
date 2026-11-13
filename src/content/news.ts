import { content } from "./index";
import { ContentItem } from "./types";
import {
  appItems,
  closedNoteCards,
  postboxItems,
  PlayerView,
  viewOf,
} from "./visibility";
import { fsView, FsNode, HOME, visibleFiles } from "./filesystem";
import { CONTACTS_FILE } from "./recovered";
import { gates, toolUnlocks } from "./chapters";
import { meets, RuleState } from "./rules";
import { isToolAvailable, ToolState } from "../engine/systems/tools";

/**
 * "New" marks (red dots). A mark means one thing only: this appeared after
 * the player was already here, and has not been opened since. Nothing in
 * this file knows which items matter to the story; marks come from what the
 * player can see, before and after (tests/news.test.ts holds that line).
 *
 * A mark is a key `<place>::<id>`. The place is where the dot shows:
 *   - an app name for things inside it: mail in Postbox, messages and
 *     voicemail in Relay, folders and drives in My Files, recordings that
 *     turn up in Waveline, photos that turn up in Snapshots and notes that
 *     open or close in Notes, and
 *     `tool:<name>` for an app a newly unlocked console tool changes;
 *   - "Console" for a console tool tile;
 *   - "Desktop" for a shortcut or a file that appears on the desktop.
 */
export type NewsKey = string;
export const newsKey = (place: string, id: string): NewsKey =>
  `${place}::${id}`;
export const placeOf = (key: NewsKey) => key.slice(0, key.indexOf("::"));
export const idOf = (key: NewsKey) => key.slice(key.indexOf("::") + 2);

/** Shortcuts that appear on the desktop late in the story, in grid order. */
export const lateDesktopIcons = ["READ_ME_LISTENER.txt", "TIDEPOOL"];
/** The file behind a late desktop shortcut, when it is a document. */
export const lateIconFile: Record<string, string> = {
  "READ_ME_LISTENER.txt": "listener",
};
/** The id a desktop shortcut's mark uses: its file, or its app. */
export const desktopNewsId = (icon: string) => lateIconFile[icon] ?? icon;
/**
 * Documents shown as icons on the desktop itself while they sit in the
 * Desktop folder (My Files lists them there too), in grid order.
 */
export const desktopFileIds = [CONTACTS_FILE];
/** Where an item's own mark shows: the desktop for its documents, else its app. */
export const markPlace = (item: Pick<ContentItem, "id" | "app">) =>
  desktopFileIds.includes(item.id) ? "Desktop" : item.app;
/**
 * The desktop's file icons for a player view, worked out from those few
 * files alone (the desktop draws on every change, so it never lists the
 * whole device for this).
 */
export function desktopFiles(
  v: PlayerView,
  source: readonly ContentItem[] = content,
): FsNode[] {
  const own = source.filter((i) => desktopFileIds.includes(i.id));
  return own.length ? desktopFileNodes(visibleFiles(v, own)) : [];
}
/** The desktop's file icons for a view: the files of that list it holds now. */
export function desktopFileNodes(files: readonly FsNode[]): FsNode[] {
  return desktopFileIds.flatMap((id) =>
    files.filter((f) => f.id === id && f.parent === `${HOME}\\Desktop`),
  );
}

/**
 * The app each console tool changes, which gets a dot of its own when the
 * tool arrives. Tools that only open their own window are not listed.
 */
export const toolAffects: Record<string, readonly string[]> = {
  "Vault Hint Reader": ["Lockbox"],
  Recovery: ["Recycle Bin"],
  "Metadata Inspector": ["Postbox", "Relay"],
  "Show Hidden": ["My Files"],
  Decryptor: ["Notes"],
};
export const toolNewsId = (tool: string) => "tool:" + tool;

export type NewsState = RuleState &
  ToolState & {
    mounted: boolean;
    wipeSeconds: number | null;
    restoredFiles?: readonly string[];
  };

/**
 * Everything that can carry a mark right now: every item, folder, tile and
 * shortcut of the kinds above that the player can see. All of them, whatever
 * they hold; the list is the same whether or not an item is a clue.
 */
export function newsSources(
  s: NewsState,
  source: readonly ContentItem[] = content,
): NewsKey[] {
  const v = viewOf(s);
  const tools = Object.keys(toolUnlocks).filter((t) => isToolAvailable(t, s));
  return [
    ...postboxItems(v, source).map((i) => newsKey("Postbox", i.id)),
    ...appItems("Relay", v, source).map((i) => newsKey("Relay", i.id)),
    // Items that only show once something on the desktop brings them out.
    ...(["Waveline", "Notes", "Snapshots"] as const).flatMap((app) =>
      appItems(app, v, source)
        .filter((i) => i.requires === "revealed")
        .map((i) => newsKey(app, i.id)),
    ),
    ...closedNoteCards(v).map((id) => newsKey("Notes", id)),
    ...fsView(v, source as ContentItem[]).folders.map((f) =>
      newsKey("My Files", f.id),
    ),
    ...desktopFiles(v, source).map((f) => newsKey("Desktop", f.id)),
    ...(meets(gates.listenerOnDesktop, s)
      ? lateDesktopIcons.map((n) => newsKey("Desktop", desktopNewsId(n)))
      : []),
    ...tools.flatMap((t) => [
      newsKey("Console", t),
      ...(toolAffects[t] ?? []).map((app) => newsKey(app, toolNewsId(t))),
    ]),
  ];
}

/**
 * The marks after the player's view changed from `before` to `now`: marks
 * whose thing is gone are dropped, and everything that just appeared is
 * marked. Order is kept, newest last.
 */
export function nextFresh(
  fresh: readonly NewsKey[],
  before: readonly NewsKey[],
  now: readonly NewsKey[],
): NewsKey[] {
  const was = new Set(before),
    present = new Set(now);
  const kept = fresh.filter((k) => present.has(k));
  const keptSet = new Set(kept);
  const appeared = now.filter((k) => !was.has(k) && !keptSet.has(k));
  return [...kept, ...new Set(appeared)];
}

/** Opening an item clears its mark wherever it shows. */
export const clearOpened = (fresh: readonly NewsKey[], id: string) =>
  fresh.filter((k) => idOf(k) !== id);

/**
 * Opening an app clears the marks that only point at the app (a tool that
 * changed it, its desktop shortcut). Marks on items inside stay until each
 * item is opened.
 */
export const clearApp = (fresh: readonly NewsKey[], app: string) =>
  fresh.filter(
    (k) =>
      !(placeOf(k) === app && idOf(k).startsWith("tool:")) &&
      k !== newsKey("Desktop", app),
  );

/** Does a place (an app, the console, the desktop) hold any mark? */
export const placeHasNews = (fresh: readonly NewsKey[], place: string) =>
  fresh.some((k) => placeOf(k) === place);

/**
 * App icon dots. An app's icon (desktop, Start menu, taskbar) is dotted when
 * something new arrived in it since the player last opened it; opening the
 * app clears the icon dot, while each new item inside keeps its own mark
 * until it is opened. `appNews` lists the places whose icon is dotted. It
 * follows the marks alone: every place that gains a mark is added, and a
 * place with no marks left drops out.
 */
export function nextAppNews(
  appNews: readonly string[],
  before: readonly NewsKey[],
  now: readonly NewsKey[],
): string[] {
  const had = new Set(before);
  const places = new Set(now.map(placeOf));
  const gained = now.filter((k) => !had.has(k)).map(placeOf);
  return [...new Set([...appNews, ...gained])].filter((p) => places.has(p));
}

/** Is this app's icon dotted: new things inside, not yet looked at? */
export const appHasNews = (
  fresh: readonly NewsKey[],
  appNews: readonly string[],
  app: string,
) => appNews.includes(app) && placeHasNews(fresh, app);

/** The icon dots a save from before they existed starts with: every marked place. */
export const appNewsFrom = (fresh: readonly NewsKey[]) => [
  ...new Set(fresh.map(placeOf)),
];
