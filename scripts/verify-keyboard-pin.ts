// Keyboard-only pinning in the built app (AW-051, roadmap 4.6). Runs on its
// own (npm run test:keyboard) and as part of npm run test:a11y.
//
// Everything after the portal is real key presses: Tab / Shift+Tab, arrows,
// Enter, Shift+F10, the context-menu key, Esc, Ctrl+N. The script never calls
// element.focus() and never clicks, except in the one section that checks the
// mouse path is unchanged. For each surface, starting from a closed desktop:
//   open the app from the Start menu, Tab to the surface (it must show a focus
//   ring), open its menu, arrow to Pin, Enter; the menu closes and focus
//   returns; Ctrl+N and the Evidence tab must show the new card; Esc returns
//   to the surface; a second menu offers Unpin, which removes the card; Esc
//   closes a menu without closing the window beneath it.
// Then: roving focus across thread switches, filters, removal and chat growth;
// Enter on controls inside a message; filling a deduction blank.
// Prints surface names, steps and counts only, never any game text.
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { content } from "../src/content";
import { deductions } from "../src/content/deductions";
import { isVoiceMessage } from "../src/content/media";
import { appItems, viewOf } from "../src/content/visibility";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { GameData, initialData, pickData } from "../src/engine/state/store";
import { climaxStage, stageRank } from "../src/engine/vfx/climax";
import { passBoot } from "./boot";

const CHAPTER = 5;
type MenuOpenKey = "Enter" | "Shift+F10" | "ContextMenu";

/** Each surface that opens a context menu or starts a pin drag. */
type Surface = {
  name: string;
  /** Program to open from the Start menu; omit for the desktop itself. */
  app?: string;
  /** Console tool to open instead of a program. */
  tool?: string;
  /** Start-menu search text that lists a file to open instead of a program. */
  file?: string;
  /** Tab to a button with this text and press Enter first (a view or tab). */
  view?: string;
  /** The same, for a control found by selector. */
  viewSelector?: string;
  /** Enter folders by key until a file shows. */
  drill?: boolean;
  /** What Tab must reach. */
  target: string;
  /** Enter activates the target, and this appears. */
  opens?: string;
  /** Tab on to this after opening, and pin it rather than the target. */
  pinFrom?: string;
  menuKey: MenuOpenKey;
  /** Only opens (a folder, an app icon): the menu has no Pin. */
  menuOnly?: boolean;
};

const SURFACES: Surface[] = [
  // The audit's finding: message bubbles with no tab stop.
  { name: "Relay message", app: "Relay", target: ".relay-message", menuKey: "Enter" },
  { name: "Chat bubble", app: "Chat", target: ".chat-bubble", menuKey: "Enter" },
  { name: "Chat avatar", app: "Chat", target: ".chat-contact .avatar", menuKey: "Enter" },
  { name: "Postbox row", app: "Postbox", target: ".item-list .item", menuKey: "Shift+F10" },
  { name: "Postbox reader", app: "Postbox", target: ".item-list .item", opens: ".reader", pinFrom: ".reader", menuKey: "Enter" },
  { name: "Notes row", app: "Notes", target: '.notes-sidebar > button[draggable="true"]', menuKey: "ContextMenu" },
  { name: "Notes reader", app: "Notes", target: '.notes-sidebar > button[draggable="true"]', opens: ".reader", pinFrom: ".reader", menuKey: "Shift+F10" },
  { name: "Snapshots grid photo", app: "Snapshots", target: ".photo-grid .photo-open", menuKey: "Shift+F10" },
  { name: "Snapshots large photo", app: "Snapshots", target: ".photo-grid .photo-open", opens: ".polaroid.large", pinFrom: ".polaroid.large", menuKey: "Enter" },
  { name: "Waveline row", app: "Waveline", target: '.audio-sidebar > button[draggable="true"]', menuKey: "ContextMenu" },
  { name: "Waveline reader", app: "Waveline", target: '.audio-sidebar > button[draggable="true"]', opens: ".reader", pinFrom: ".reader", menuKey: "Shift+F10" },
  { name: "Driftwood page row", app: "Driftwood", target: '.browser-sidebar > button[draggable="true"]', menuKey: "Shift+F10" },
  { name: "Driftwood reader", app: "Driftwood", target: '.browser-sidebar > button[draggable="true"]', opens: ".reader", pinFrom: ".reader", menuKey: "ContextMenu" },
  { name: "Calendar month event", app: "Calendar", target: '.os-window.active button[draggable="true"]', menuKey: "ContextMenu" },
  { name: "Calendar week event", app: "Calendar", view: "Week", target: '.os-window.active button[draggable="true"]', menuKey: "Shift+F10" },
  { name: "My Files folder", app: "My Files", target: ".tree-row .tree-label", menuKey: "Shift+F10", menuOnly: true },
  { name: "My Files folder icon", app: "My Files", target: '.file-pane button[draggable="false"]', menuKey: "ContextMenu", menuOnly: true },
  { name: "My Files file", app: "My Files", drill: true, target: '.file-pane button[draggable="true"]', menuKey: "Shift+F10" },
  { name: "Recycle Bin row", app: "Recycle Bin", target: ".bin-row, .bin-group .file-icon", menuKey: "Shift+F10" },
  { name: "Recycle Bin batch record", app: "Recycle Bin", view: "Details", target: ".bin-batch", menuKey: "ContextMenu" },
  { name: "Corkboard card", app: "Corkboard", target: ".cork-card", menuKey: "ContextMenu" },
  { name: "Corkboard reader", app: "Corkboard", target: ".cork-card", opens: ".reader", pinFrom: ".reader", menuKey: "Enter" },
  { name: "Recycle Bin reader", app: "Recycle Bin", target: ".bin-row, .bin-group .file-icon", opens: ".reader", pinFrom: ".reader", menuKey: "Enter" },
  { name: "Processes row", tool: "Process & Log Viewer", target: ".process-row", menuKey: "Shift+F10" },
  { name: "Network row", tool: "Process & Log Viewer", view: "Network", target: ".process-row", menuKey: "ContextMenu" },
  { name: "Hearth Home log entry", app: "Hearth Home", viewSelector: '[data-device="Front Door"]', target: ".log-entry", menuKey: "Shift+F10" },
  { name: "Hearth Home saved frame", app: "Hearth Home", viewSelector: '[data-device="Doorbell Cam"]', target: ".saved-frame", menuKey: "ContextMenu" },
  { name: "Pulse reader", app: "Pulse", target: ".reader", menuKey: "Enter" },
  { name: "Tally reader", app: "Tally", target: ".reader", menuKey: "Shift+F10" },
  { name: "MedDrop reader", app: "MedDrop", view: "View order details", target: ".reader", menuKey: "ContextMenu" },
  { name: "Reel video frame", file: ".mp4", target: ".reel-screen", menuKey: "Shift+F10" },
  { name: "File viewer reader", file: ".txt", target: ".reader", menuKey: "Enter" },
  { name: "Desktop icon", target: ".desktop-icon", menuKey: "Shift+F10", menuOnly: true },
];

const LATE_SURFACE: Surface = { name: "Desktop file icon", target: ".listener-icon", menuKey: "Shift+F10" };

async function profile(state: GameData) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-keys-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({ state: pickData(state), version: 1, savedAt: "2026-11-08T00:00:00Z" }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, reduceMotion: true, reduceFlashing: true }),
  );
  return dir;
}

/** Nothing pinned, so every surface starts from Pin. */
const startState = (): GameData => ({
  ...chapterStartState(CHAPTER, initialData()),
  started: true,
  evidence: [],
});

async function launch(state: GameData) {
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: await profile(state) } as Record<string, string>,
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  await page.getByRole("button", { name: "Continue assignment →", exact: true }).click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(1000);
  return { app, page };
}

/** Does the focused element match, in the active window (or anywhere)? */
const focusedIs = (page: Page, sel: string, anywhere = false) =>
  page.evaluate(
    ([s, any]) => {
      const el = document.activeElement;
      return !!el && el !== document.body && (!!any || !!el.closest(".os-window.active")) && el.matches(s as string);
    },
    [sel, anywhere] as const,
  );

/** Does the focused element show a ring? (Some surfaces ease theirs in.) */
const focusRing = async (page: Page) => {
  for (let i = 0; i < 8; i++) {
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      const s = getComputedStyle(el);
      return (
        el.matches(":focus-visible") &&
        s.outlineStyle !== "none" &&
        parseFloat(s.outlineWidth) >= 1 &&
        s.outlineColor !== "rgba(0, 0, 0, 0)"
      );
    });
    if (ring) return true;
    await page.waitForTimeout(50);
  }
  return false;
};

const menuState = (page: Page) =>
  page.evaluate(() => {
    const menu = document.querySelector(".context-menu");
    const el = document.activeElement as HTMLElement | null;
    return {
      open: !!menu,
      focusInMenu: !!menu && !!el && menu.contains(el) && el.getAttribute("role") === "menuitem",
      label: el?.getAttribute("role") === "menuitem" ? (el.textContent || "").trim() : "",
      labels: [...(menu?.querySelectorAll('[role="menuitem"]') ?? [])].map((b) => (b.textContent || "").trim()),
    };
  });

async function tabTo(page: Page, sel: string, limit = 200, anywhere = false, back = false) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
    if (await focusedIs(page, sel, anywhere)) return true;
  }
  return false;
}

/** Tab to the button with this exact text in the active window. */
async function tabToText(page: Page, role: string, text: string, limit = 200) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(
      ([s, t]) => {
        const el = document.activeElement as HTMLElement | null;
        return !!el && !!el.closest(".os-window.active") && el.matches(s) && (el.textContent || "").trim() === t;
      },
      [role, text] as const,
    );
    if (hit) return true;
  }
  return false;
}

const windowCount = (page: Page) => page.locator(".os-window").count();

/** Close every window with Esc: Tab out of any text field first, as a player would. */
async function closeWindows(page: Page) {
  for (let i = 0; i < 40 && (await windowCount(page)); i++) {
    const editing = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    });
    await page.keyboard.press(editing ? "Tab" : "Escape");
    await page.waitForTimeout(120);
  }
  return (await windowCount(page)) === 0;
}

/** The Start menu by keys: Tab to it, Enter, type, Tab to the result, Enter. */
async function startSearch(page: Page, text: string, result: string) {
  if (!(await tabTo(page, ".taskbar .start", 220, true))) return "Tab never reached the Start button";
  await page.keyboard.press("Enter");
  await page.locator(".start-menu").waitFor();
  await page.waitForTimeout(150);
  if (!(await focusedIs(page, ".start-search", true))) return "the Start menu did not take focus";
  await page.keyboard.type(text);
  await page.waitForTimeout(150);
  if (!(await tabTo(page, result, 12, true))) return "Tab never reached the Start menu result";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  return null;
}

async function openByKeys(page: Page, s: Surface): Promise<string | null> {
  if (!(await closeWindows(page))) return "Esc did not close the open windows";
  if (!s.app && !s.file && !s.tool) return null;
  if (s.tool) {
    if (!(await tabTo(page, `.executor .tools-grid button[aria-label="${s.tool}"]`, 220, true)))
      return "Tab never reached the console tool";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
  } else {
    const issue = s.app
      ? await startSearch(page, s.app, `.start-results button[aria-label="Open ${s.app}"]`)
      : await startSearch(page, s.file!, ".start-results button:not([aria-label])");
    if (issue) return issue;
  }
  if (!(await page.locator(".os-window.active").count())) return "no window opened";
  const inWindow = await page.evaluate(() => !!document.activeElement?.closest(".os-window.active"));
  if (!inWindow) return "the new window did not take focus";
  return null;
}

async function pressMenuKey(page: Page, key: MenuOpenKey) {
  await page.keyboard.press(key);
  await page.waitForTimeout(120);
  return menuState(page);
}

/** Arrow to an entry; the menu must wrap back within two passes. */
async function arrowTo(page: Page, label: string) {
  let m = await menuState(page);
  for (let i = 0; i < 30 && m.label !== label; i++) {
    await page.keyboard.press("ArrowDown");
    m = await menuState(page);
  }
  return m.label === label;
}

/** The pinned cards as the Notebook shows them, reached by keys only. */
async function notebookCards(page: Page): Promise<string[] | string> {
  await page.keyboard.press("Control+N");
  await page.locator('.os-window.active[data-app="Notebook"]').waitFor();
  await page.waitForTimeout(150);
  if (!(await tabToText(page, '[role="tab"]', "Evidence", 30))) return "Tab never reached the Evidence tab";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  // Cards that solved pages used are folded under "Solved": open it by keys.
  if (await page.locator('.os-window.active .evidence-solved [aria-expanded="false"]').count()) {
    if (!(await tabTo(page, ".os-window.active .evidence-solved .tray-solved-toggle", 80))) return "Tab never reached the Solved fold";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
  }
  const ids = await page
    .locator('.os-window.active .evidence-grid [data-card]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-card") || ""));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  if (await page.locator('.os-window[data-app="Notebook"]').count()) return "Esc did not close the Notebook";
  return ids;
}

/** One surface, from a closed desktop to a confirmed pin, by keys alone. */
async function pinByKeyboard(page: Page, s: Surface): Promise<string | null> {
  let issue = await openByKeys(page, s);
  if (issue) return issue;
  if (s.view || s.viewSelector) {
    const reached = s.view ? await tabToText(page, "button", s.view) : await tabTo(page, s.viewSelector!, 60);
    if (!reached) return "Tab never reached the view control";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(250);
  }
  for (let i = 0; s.drill && i < 6; i++) {
    if (await page.locator(`.os-window.active :is(${s.target})`).count()) break;
    if (!(await tabTo(page, ".file-pane button", 60))) return "Tab never reached a folder";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
  }
  const anywhere = !s.app && !s.file && !s.tool;
  const scope = anywhere ? "" : ".os-window.active ";
  if (!(await page.locator(`${scope}:is(${s.target})`).count())) return "no target on screen";
  // Rows that take a stop only on the current row are still reached by Tab.
  if (!(await tabTo(page, s.target, 400, anywhere))) return "Tab never reached a target";
  if (!(await focusRing(page))) return "no visible focus ring on the target";
  if (s.opens) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    if (!(await page.locator(`.os-window.active :is(${s.opens})`).count())) return "Enter did not open the item";
    if (!(await page.evaluate(() => !!document.activeElement?.closest(".os-window.active"))) && (await page.evaluate(() => document.activeElement !== document.body)))
      return "focus left the window when the item opened";
  }
  if (s.pinFrom) {
    if (!(await tabTo(page, s.pinFrom, 80))) return "Tab never reached the opened view";
    if (!(await focusRing(page))) return "no visible focus ring on the opened view";
  }
  const at = s.pinFrom ?? s.target;
  const stillFocused = () => focusedIs(page, at, anywhere);

  let m = await pressMenuKey(page, s.menuKey);
  if (!m.open) return `${s.menuKey} did not open the menu`;
  if (!m.focusInMenu) return "focus did not move into the menu";
  if (m.label !== m.labels[0]) return "the menu did not start on its first entry";

  if (s.menuOnly) {
    if (m.labels.includes("Pin to Notebook") && !s.name.startsWith("My Files")) return "an open-only surface offered Pin";
    await page.keyboard.press("End");
    if ((await menuState(page)).label !== m.labels[m.labels.length - 1]) return "End did not move to the last entry";
    await page.keyboard.press("ArrowDown");
    if ((await menuState(page)).label !== m.labels[0]) return "the arrows did not wrap";
    await page.keyboard.press("Escape");
    await page.waitForTimeout(120);
    if ((await menuState(page)).open) return "Esc did not close the menu";
    if (!(await stillFocused())) return "focus did not return after Esc";
    return null;
  }

  // Pinned already (a row and its reader share an item): Unpin first.
  const before = await (async () => {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
    if (!(await stillFocused())) return "focus did not return after Esc";
    return notebookCards(page);
  })();
  if (typeof before === "string") return before;
  if (!(await stillFocused())) return "closing the Notebook did not return focus to the surface";

  m = await pressMenuKey(page, s.menuKey);
  if (!m.open) return `${s.menuKey} did not reopen the menu`;
  if (!(await arrowTo(page, "Pin to Notebook"))) return "ArrowDown never reached Pin";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  m = await menuState(page);
  if (m.open) return "the menu stayed open after Pin";
  if (!(await stillFocused())) return "focus did not return after Pin";

  const after = await notebookCards(page);
  if (typeof after === "string") return after;
  const added = after.filter((id) => !before.includes(id));
  if (added.length !== 1) return `the Notebook gained ${added.length} cards, not 1`;
  if (!(await stillFocused())) return "closing the Notebook did not return focus after the pin";

  // The same item now offers Unpin; Esc closes the menu, not the window.
  const windows = await windowCount(page);
  m = await pressMenuKey(page, s.menuKey);
  if (!m.open || !m.labels.includes("Unpin from Notebook")) return "the menu did not offer Unpin";
  await page.keyboard.press("End");
  if ((await menuState(page)).label !== m.labels[m.labels.length - 1]) return "End did not move to the last entry";
  await page.keyboard.press("Home");
  if ((await menuState(page)).label !== m.labels[0]) return "Home did not move to the first entry";
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  if ((await menuState(page)).open) return "Esc did not close the menu";
  if ((await windowCount(page)) !== windows) return "Esc closed the window under the menu";
  if (!(await stillFocused())) return "focus did not return after Esc";

  m = await pressMenuKey(page, s.menuKey);
  if (!(await arrowTo(page, "Unpin from Notebook"))) return "ArrowDown never reached Unpin";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const gone = await notebookCards(page);
  if (typeof gone === "string") return gone;
  if (gone.length !== before.length) return "Unpin did not remove the card";
  return null;
}

// ------------------------------------------------------------ focused checks

const stops = (page: Page, list: string) =>
  page.evaluate((l) => {
    const items = [...document.querySelectorAll(`.os-window.active ${l} [data-roving]`)];
    return {
      count: items.length,
      stops: items.filter((i) => i.getAttribute("tabindex") === "0").length,
      stopIndex: items.findIndex((i) => i.getAttribute("tabindex") === "0"),
      focusIndex: items.indexOf(document.activeElement as Element),
    };
  }, list);

/** The Relay list: arrows, one stop, thread switch, filter. */
async function relayRoving(page: Page): Promise<string | null> {
  const opened = await openByKeys(page, { name: "", app: "Relay", target: "", menuKey: "Enter" });
  if (opened) return opened;
  const LIST = ".relay-thread";
  if (!(await tabTo(page, ".relay-message"))) return "Tab never reached a message";
  let s = await stops(page, LIST);
  if (s.count < 3) return "too few messages to test";
  if (s.stops !== 1) return `${s.stops} tab stops in the thread`;
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  s = await stops(page, LIST);
  if (s.focusIndex !== 2) return "ArrowDown did not move to the next message";
  if (s.stops !== 1 || s.stopIndex !== 2) return "the tab stop did not follow the arrows";
  await page.keyboard.press("ArrowUp");
  if ((await stops(page, LIST)).focusIndex !== 1) return "ArrowUp did not move back";
  await page.keyboard.press("End");
  if ((await stops(page, LIST)).focusIndex !== s.count - 1) return "End did not reach the last message";
  await page.keyboard.press("Home");
  if ((await stops(page, LIST)).focusIndex !== 0) return "Home did not reach the first message";
  await page.keyboard.press("ArrowDown");
  // Shift+Tab leaves the list; Tab comes back to the same message.
  await page.keyboard.press("Shift+Tab");
  if (await focusedIs(page, ".relay-message")) return "every message is its own tab stop";
  await page.keyboard.press("Tab");
  if ((await stops(page, LIST)).focusIndex !== 1) return "Tab did not return to the last message focused";

  // A thread switch: exactly one stop, at the start of the new list.
  if (!(await tabTo(page, ".app-sidebar button", 40, false, true))) return "Shift+Tab never reached the thread list";
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  s = await stops(page, LIST);
  if (s.count && (s.stops !== 1 || s.stopIndex !== 0)) return "the thread switch lost or misplaced the tab stop";

  // Filtering: a stop for any result, none lost when the results come back.
  await page.keyboard.press("Control+F");
  await page.keyboard.type("e");
  await page.waitForTimeout(150);
  s = await stops(page, LIST);
  if (!s.count) return "the filter found nothing to test";
  if (s.stops !== 1) return `${s.stops} tab stops while filtered`;
  await page.keyboard.type("qqqqqq");
  await page.waitForTimeout(150);
  s = await stops(page, LIST);
  if (s.count || s.stops) return "the empty filter kept a tab stop";
  for (let i = 0; i < 7; i++) await page.keyboard.press("Backspace");
  await page.waitForTimeout(150);
  s = await stops(page, LIST);
  if (s.count && s.stops !== 1) return "clearing the filter lost the tab stop";
  return null;
}

/** Enter on a control inside a message belongs to that control. */
async function controlsInsideMessages(page: Page): Promise<string | null> {
  const thread = content.find((c) => c.app === "Relay" && isVoiceMessage(c) && c.chapter <= CHAPTER)?.folder;
  if (!thread) return "no voice message to test";
  const opened = await openByKeys(page, { name: "", app: "Relay", target: "", menuKey: "Enter" });
  if (opened) return opened;
  if (!(await tabToText(page, ".app-sidebar button", thread))) return "Tab never reached the thread";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  if (!(await tabTo(page, ".voice-play", 300))) return "Tab never reached a play button";
  const label = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "");
  const before = await label();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  if ((await menuState(page)).open) return "Enter on a play button opened the message menu";
  if ((await label()) === before) return "Enter on a play button did not reach the button";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  // The arrow keys stay with an inner control rather than moving the list.
  const focused = await page.evaluate(() => {
    const a = document.activeElement;
    a?.setAttribute("data-key-check", "1");
    return a?.className;
  });
  await page.keyboard.press("ArrowDown");
  const kept = await page.evaluate(() => document.activeElement?.getAttribute("data-key-check") === "1");
  if (!kept) return `the arrows left the inner control (${focused})`;
  // The menu key from inside still reaches the message's menu, and Esc returns.
  const m = await pressMenuKey(page, "Shift+F10");
  if (!m.open) return "Shift+F10 inside a message did not open its menu";
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  if (!(await focusedIs(page, ".voice-play"))) return "focus did not return to the inner control";
  return null;
}

/** Every menu key on a message and a bubble; Properties and back. */
async function allMenuKeys(page: Page): Promise<string | null> {
  for (const [app, target] of [
    ["Relay", ".relay-message"],
    ["Chat", ".chat-bubble"],
  ] as const) {
    const opened = await openByKeys(page, { name: "", app, target, menuKey: "Enter" });
    if (opened) return opened;
    if (!(await tabTo(page, target))) return `Tab never reached a ${app} target`;
    for (const key of ["Enter", "Shift+F10", "ContextMenu"] as const) {
      const m = await pressMenuKey(page, key);
      if (!m.open) return `${key} did not open the ${app} menu`;
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      if (!(await focusedIs(page, target))) return `focus did not return after Esc (${app}, ${key})`;
    }
    // Tab also closes the menu and returns.
    await pressMenuKey(page, "Shift+F10");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
    if ((await menuState(page)).open || !(await focusedIs(page, target))) return "Tab did not close the menu and return";
    // Properties: focus on Close, Esc back to the target, no window closed.
    await pressMenuKey(page, "Shift+F10");
    if (!(await arrowTo(page, "Properties"))) return "ArrowDown never reached Properties";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
    if (!(await focusedIs(page, ".properties-dialog button", true))) return "the Properties dialog did not take focus";
    await page.keyboard.press("Tab");
    if (!(await focusedIs(page, ".properties-dialog button", true))) return "Tab left the Properties dialog";
    // Its Pin / Unpin button is a Tab away from Close.
    const pinLabel = await page.evaluate(() => (document.activeElement?.textContent || "").trim());
    if (!/^(Pin|Unpin) /.test(pinLabel)) return "Tab did not reach the Properties dialog's Pin button";
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
    if (await page.locator(".properties-dialog").count()) return "Esc did not close Properties";
    if (!(await focusedIs(page, target))) return "focus did not return after Properties";
  }
  return null;
}

/** A row that opens in place: Open from its menu keeps focus in the window. */
async function openFromMenu(page: Page): Promise<string | null> {
  const opened = await openByKeys(page, { name: "", app: "Postbox", target: "", menuKey: "Enter" });
  if (opened) return opened;
  if (!(await tabTo(page, ".item-list .item"))) return "Tab never reached a row";
  await pressMenuKey(page, "Shift+F10");
  if (!(await arrowTo(page, "Open"))) return "the row menu has no Open";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  if (!(await page.locator(".os-window.active .reader").count())) return "Open did not open the row";
  if (!(await focusedIs(page, ".item-list .item"))) return "Open did not return focus to the row";
  return null;
}

/** New chat messages: never steal focus, scroll or a tab stop. */
async function chatGrowth(page: Page): Promise<string | null> {
  const opened = await openByKeys(page, { name: "", app: "Chat", target: "", menuKey: "Enter" });
  if (opened) return opened;
  const LIST = ".chat-messages";
  if (!(await tabTo(page, ".chat-bubble"))) return "Tab never reached a bubble";
  let s = await stops(page, LIST);
  if (s.count < 3) return "too few bubbles to test";
  if (s.stops !== 1 || s.focusIndex !== s.count - 1) return "the tab stop is not on the newest bubble";
  if ((await page.locator(".os-window.active .chat-messages").getAttribute("aria-live")) !== "polite") return "the chat log stopped being a live region";
  // A reply by keyboard: the replies vanish and focus must not fall away.
  if (!(await tabTo(page, ".chat-replies button", 20))) return "no reply to send";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  const inLog = await focusedIs(page, ".chat-bubble");
  if (!inLog) return "sending a reply dropped focus";
  s = await stops(page, LIST);
  const countAtReply = s.count;
  // Move up to an older bubble and hold it while messages arrive.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  const held = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement & { dataKeep?: boolean };
    el.dataKeep = true;
    const box = el.closest(".chat-messages") as HTMLElement;
    return { chat: el.getAttribute("data-chat"), top: box.scrollTop };
  });
  await page
    .waitForFunction((n) => document.querySelectorAll(".os-window.active .chat-bubble").length > n, countAtReply, { timeout: 60000 })
    .catch(() => {});
  s = await stops(page, LIST);
  if (s.count <= countAtReply) return "no new message arrived to test with";
  const after = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement & { dataKeep?: boolean };
    const box = document.querySelector(".os-window.active .chat-messages") as HTMLElement;
    return { same: !!el.dataKeep, chat: el.getAttribute("data-chat"), top: box.scrollTop };
  });
  if (!after.same || after.chat !== held.chat) return "a new message moved focus or rebuilt the bubble";
  if (after.top !== held.top) return "a new message scrolled the log away from the focused bubble";
  if (s.stops !== 1) return `${s.stops} tab stops after new messages`;
  return null;
}

/**
 * The Earlier questions drawer by keys: the toggle opens it, a reply in it
 * is reachable by Tab and sends with Enter, and focus lands somewhere useful.
 * Runs with the chat window active (after the chat growth check).
 */
async function chatDrawer(page: Page): Promise<string | null> {
  const toggle = page.locator(".os-window.active .chat-earlier-toggle");
  if (!(await toggle.count())) return "no Earlier questions drawer at this chapter's start";
  const count = async () => Number(((await toggle.textContent()) || "").match(/\((\d+)\)/)?.[1] ?? 0);
  const before = await count();
  if (!(await tabTo(page, ".chat-earlier-toggle", 40))) return "Tab never reached the drawer toggle";
  if ((await toggle.getAttribute("aria-expanded")) !== "false") return "the drawer starts open";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  if ((await toggle.getAttribute("aria-expanded")) !== "true") return "Enter did not open the drawer";
  if (!(await tabTo(page, ".chat-earlier-reply", 20))) return "Tab never reached a reply in the drawer";
  // Marcus may still be typing an answer; replies wait until he is done.
  await page.waitForFunction(() => !(document.activeElement as HTMLButtonElement | null)?.disabled, null, { timeout: 60000 }).catch(() => {});
  const label = ((await page.evaluate(() => document.activeElement?.textContent)) || "").trim();
  const outgoing = () => page.locator(".os-window.active .chat-bubble.outgoing").count();
  const sent = await outgoing();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  if (!(await focusedIs(page, ".chat-earlier-toggle, .chat-bubble"))) return "sending a drawer reply dropped focus";
  await page.waitForFunction(([n]) => document.querySelectorAll(".os-window.active .chat-bubble.outgoing").length > n, [sent], { timeout: 30000 }).catch(() => {});
  const last = ((await page.locator(".os-window.active .chat-bubble.outgoing p").last().textContent()) || "").trim();
  if ((await outgoing()) <= sent || !last) return "the drawer reply was not sent";
  // A scripted question leaves the drawer once answered; a standing one
  // keeps its other questions.
  const after = (await toggle.count()) ? await count() : 0;
  if (after > before) return `the drawer count grew from ${before} to ${after}`;
  if (!label) return "the drawer reply had no label";
  return null;
}

/** The mouse path: same menu, no ring, no scroll jump. */
async function mouseUnchanged(page: Page): Promise<string | null> {
  if (!(await closeWindows(page))) return "could not close windows";
  await page.locator(".taskbar .start").click();
  await page.locator(".start-menu .start-grid").getByRole("button", { name: "Postbox", exact: true }).click();
  await page.waitForTimeout(600);
  const row = page.locator(".os-window.active .item-list .item").first();
  await row.click();
  await page.waitForTimeout(300);
  const box = page.locator(".os-window.active .reading-pane");
  await box.evaluate((el) => el.scrollTo(0, 60));
  const top = await box.evaluate((el) => el.scrollTop);
  const reader = page.locator(".os-window.active .reader");
  await reader.click({ button: "right", position: { x: 40, y: 120 } });
  await page.waitForTimeout(150);
  const m = await menuState(page);
  if (!m.open) return "right-click did not open the menu";
  const expect = ["Pin to Notebook", "Properties", "Copy text"];
  for (const label of expect) if (!m.labels.includes(label) && !(label === "Pin to Notebook" && m.labels.includes("Unpin from Notebook"))) return `the menu lost ${label}`;
  const ringWhileOpen = await page.evaluate(() => !!document.querySelector(".context-menu button:focus-visible"));
  if (ringWhileOpen) return "a mouse-opened menu shows a keyboard ring";
  await page.locator(".context-menu button", { hasText: /Pin to Notebook|Unpin from Notebook/ }).click();
  await page.waitForTimeout(150);
  if ((await menuState(page)).open) return "clicking an entry did not close the menu";
  if (await page.evaluate(() => !!document.querySelector(".stage :focus-visible:not(input)"))) return "mouse use left a focus ring";
  if ((await box.evaluate((el) => el.scrollTop)) !== top) return "returning focus scrolled the reader";
  // A press elsewhere closes the menu and leaves focus to the browser.
  await row.click({ button: "right" });
  await page.waitForTimeout(100);
  if (!(await menuState(page)).open) return "right-click on a row did not open the menu";
  await page.locator(".os-window.active .titlebar").click({ position: { x: 100, y: 10 } });
  await page.waitForTimeout(100);
  if ((await menuState(page)).open) return "a press elsewhere did not close the menu";
  return null;
}

/** Filling a deduction blank without a drag: pick, wrong answer, right answer. */
async function deductionBlanks(page: Page): Promise<string | null> {
  const opened = await closeWindows(page);
  if (!opened) return "could not close windows";
  const d = deductions.filter((x) => x.chapter === CHAPTER).find((x) => x.slots.some((s) => s.type === "card"));
  if (!d) return "no page with a card blank";
  await page.keyboard.press("Control+N");
  await page.locator('.os-window.active[data-app="Notebook"]').waitFor();
  await page.waitForTimeout(250);
  const ordered = await page
    .locator(`.os-window.active [data-deduction="${d.id}"] .deduction-sentence`)
    .locator(".card-slot, select")
    .evaluateAll((els) => els.map((e) => (e.tagName === "SELECT" ? "word" : "card")));
  if (ordered.length !== d.slots.length) return "the page is not showing all its blanks";
  const slotLabel = (i: number) => `[data-deduction="${d.id}"] [aria-label="${d.id} answer ${i + 1}"]`;
  // A wrong first card, to check focus survives a rejected answer.
  const cards = d.slots.filter((s) => s.type === "card").map((s) => s.answer);
  for (let i = 0; i < d.slots.length; i++) {
    const slot = d.slots[i];
    if (!(await tabTo(page, slotLabel(i), 120))) return "Tab never reached a blank";
    if (!(await focusRing(page))) return "no visible focus ring on a blank";
    if (slot.type === "card") {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
      if (!(await focusedIs(page, ".slot-picker [role=option]"))) return "Enter did not open the card list";
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      if (!(await focusedIs(page, slotLabel(i)))) return "Esc did not return to the blank";
      if (!(await windowCount(page))) return "Esc in the card list closed the window";
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
      let found = false;
      for (let k = 0; k < 70 && !found; k++) {
        found = await focusedIs(page, `.slot-picker [data-card="${slot.answer}"]`);
        if (!found) await page.keyboard.press("ArrowDown");
      }
      if (!found) return "the arrows never reached the right card";
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
      if (!(await focusedIs(page, slotLabel(i)))) return "choosing a card did not return to the blank";
      if (!(await page.locator(`${slotLabel(i)}.filled`).count())) return "the blank did not fill";
    } else {
      // Native select: the arrow keys change its value.
      const want = slot.answer;
      for (let k = 0; k < 8; k++) {
        const value = await page.evaluate(() => (document.activeElement as HTMLSelectElement).value);
        if (value === want) break;
        await page.keyboard.press("ArrowDown");
      }
      const value = await page.evaluate(() => (document.activeElement as HTMLSelectElement).value);
      if (value !== want) return "the arrows never reached the right word";
    }
  }
  if (!cards.length) return "no card blanks tested";
  if (!(await tabToText(page, "button", "Solve deduction", 40))) return "Tab never reached Solve";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  if (!(await page.locator(`[data-deduction="${d.id}"].solved`).count())) return "the page did not solve from the keyboard";
  return null;
}

/** A rejected answer: focus must not fall out of the page. */
async function wrongAnswerKeepsFocus(page: Page): Promise<string | null> {
  if (!(await closeWindows(page))) return "could not close windows";
  const d = deductions.filter((x) => x.chapter === CHAPTER).find((x) => x.slots.some((s) => s.type === "card") && x.slots.length >= 1);
  if (!d) return "no page with a card blank";
  await page.keyboard.press("Control+N");
  await page.locator('.os-window.active[data-app="Notebook"]').waitFor();
  await page.waitForTimeout(250);
  for (let i = 0; i < d.slots.length; i++) {
    const slot = d.slots[i];
    if (!(await tabTo(page, `[data-deduction="${d.id}"] [aria-label="${d.id} answer ${i + 1}"]`, 120))) return "Tab never reached a blank";
    if (slot.type === "card") {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
      let found = false;
      for (let k = 0; k < 70 && !found; k++) {
        found = await page.evaluate((a) => {
          const el = document.activeElement;
          return !!el && el.matches("[role=option]") && el.getAttribute("data-card") !== a;
        }, slot.answer);
        if (!found) await page.keyboard.press("ArrowDown");
      }
      if (!found) return "no other card to choose";
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
    } else {
      await page.keyboard.press("ArrowDown");
    }
  }
  if (!(await tabToText(page, "button", "Solve deduction", 40))) return "Tab never reached Solve";
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  if (await page.locator(`[data-deduction="${d.id}"].solved`).count()) return "the wrong answer was accepted";
  const kept = await page.evaluate(() => !!document.activeElement?.closest(".os-window.active"));
  if (!kept) return "a wrong answer dropped focus out of the window";
  return null;
}

/** The focused message is removed by the wipe: focus moves to its neighbour. */
async function removalKeepsFocus(): Promise<string | null> {
  const base = chapterStartState(7, initialData());
  const model = (seconds: number) =>
    appItems("Relay", viewOf({ ...base, mounted: true, wipeSeconds: seconds }));
  // The next edge at which a thread loses some messages but not all of them,
  // early enough that the window is not melting away by then (vfx/climax.ts:
  // the messages app is one that melts), with 20 s to spare.
  let start = 0;
  let thread = "";
  let doomed = "";
  for (
    let s = 260;
    s > 12 && !start && stageRank(climaxStage(s - 20)) < stageRank("melt");
    s--
  ) {
    const now = model(s),
      next = model(s - 1);
    if (next.length >= now.length) continue;
    const kept = new Set(next.map((i) => i.id));
    for (const folder of new Set(now.map((i) => i.folder))) {
      const inThread = now.filter((i) => i.folder === folder);
      const gone = inThread.filter((i) => !kept.has(i.id));
      if (gone.length && gone.length < inThread.length) {
        start = s + 8;
        thread = folder;
        doomed = gone[0].id;
        break;
      }
    }
  }
  if (!start) return "no batch edge splits a thread";
  const { app, page } = await launch({ ...base, started: true, mounted: true, wipeSeconds: start });
  try {
    const opened = await openByKeys(page, { name: "", app: "Relay", target: "", menuKey: "Enter" });
    if (opened) return opened;
    if (!(await tabToText(page, ".app-sidebar button", thread))) return "Tab never reached the thread";
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    if (!(await tabTo(page, ".relay-message", 120))) return "Tab never reached a message";
    let found = false;
    for (let k = 0; k < 300 && !found; k++) {
      found = await focusedIs(page, `.relay-message[data-item="${doomed}"]`);
      if (!found) await page.keyboard.press("ArrowDown");
    }
    if (!found) return "the arrows never reached the message";
    await page.locator(`.os-window.active .relay-message[data-item="${doomed}"]`).waitFor({ state: "detached", timeout: 30000 });
    await page.waitForTimeout(100);
    if (!(await focusedIs(page, ".relay-message"))) return "removing the focused message lost focus";
    const s = await stops(page, ".relay-thread");
    if (s.stops !== 1 || s.stopIndex !== s.focusIndex) return "removal lost or misplaced the tab stop";
    await page.keyboard.press("ArrowUp");
    if (!(await focusedIs(page, ".relay-message"))) return "the arrows stopped working after removal";
    return null;
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

export async function verifyKeyboardPin() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const results: { name: string; issue: string | null; menuOnly?: boolean }[] = [];
  const report = (name: string, issue: string | null, ok = "passed") => {
    results.push({ name, issue });
    console.log(`KEYBOARD ${name}: ${issue ? "FAIL " + issue : ok}`);
  };
  const guard = (run: () => Promise<string | null>) =>
    run().catch((e: Error) => `error: ${e.message.split("\n")[0]}`);
  let app: ElectronApplication | undefined;
  let pinned = 0;
  try {
    const first = await launch(startState());
    app = first.app;
    const page = first.page;
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const s of SURFACES) {
      const issue = await guard(() => pinByKeyboard(page, s));
      report(s.name, issue, s.menuOnly ? "menu by keys only" : "pinned by keys only, card confirmed in the Notebook");
    }
    report("Relay roving focus", await guard(() => relayRoving(page)));
    report("controls inside a message", await guard(() => controlsInsideMessages(page)));
    report("menu keys, Tab and Properties", await guard(() => allMenuKeys(page)));
    report("Open from the menu", await guard(() => openFromMenu(page)));
    report("chat growth", await guard(() => chatGrowth(page)));
    report("Earlier questions drawer", await guard(() => chatDrawer(page)));
    report("mouse path unchanged", await guard(() => mouseUnchanged(page)));
    if (errors.length) report("renderer errors", `${errors.length} during the keyboard run`);
    await app.evaluate(({ app }) => app.exit()).catch(() => {});

    // Deduction blanks, with the answer cards already pinned.
    const d = deductions.filter((x) => x.chapter === CHAPTER).find((x) => x.slots.some((s) => s.type === "card"))!;
    const decks = startState();
    const answers = d.slots.flatMap((s) => (s.type === "card" ? [s.answer] : []));
    const others = content.filter((c) => c.chapter <= CHAPTER && c.evidenceId && !answers.includes(c.evidenceId)).slice(0, 2).map((c) => c.evidenceId!);
    const second = await launch({ ...decks, evidence: [...new Set([...decks.evidence, ...answers, ...others])] });
    app = second.app;
    report("deduction wrong answer", await guard(() => wrongAnswerKeepsFocus(second.page)));
    report("deduction blanks", await guard(() => deductionBlanks(second.page)));
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
    app = undefined;

    // A file shortcut that only reaches the desktop late in a run.
    const late = LATE_SURFACE;
    const lateRun = chapterStartState(7, initialData());
    const third = await launch({ ...lateRun, started: true, evidence: [], flags: [...new Set([...lateRun.flags, "listenerAppeared"])] });
    app = third.app;
    const lateIssue = await guard(() => pinByKeyboard(third.page, late));
    report(late.name, lateIssue, "pinned by keys only, card confirmed in the Notebook");
    pinned += lateIssue ? 0 : 1;
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
    app = undefined;

    report("removal while focused", await guard(removalKeepsFocus));
  } finally {
    if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
  const failed = results.filter((r) => r.issue);
  console.log(
    JSON.stringify({
      keyboard: {
        surfaces: SURFACES.length + 1,
        pinnedWithCardConfirmed: pinned + SURFACES.filter((s) => !s.menuOnly && !results.find((r) => r.name === s.name)?.issue).length,
        menuOnly: SURFACES.filter((s) => s.menuOnly).length,
        checks: results.length,
        failed: failed.length,
      },
    }),
  );
  if (failed.length) {
    console.log("FAIL keyboard checks");
    process.exitCode = 1;
  } else console.log("KEYBOARD CHECKS PASSED");
}

if (process.argv[1] && /verify-keyboard-pin/.test(process.argv[1]))
  verifyKeyboardPin().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
