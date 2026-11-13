// Every deduction solved through real pin gestures (round 14, A1/A2/A6).
//
// For chapters 1 to 6, from a fresh temporary profile at the chapter's start
// with none of its cards pinned, the script pins each card blank's card the
// way a player would and solves every page in the Notebook:
//   pass 1: the canonical card for each blank, in page order;
//   pass 2: an alternative accepted card wherever the blank has one, pinned
//           in reverse order across the whole chapter before any solving
//           (page by page, in reverse, where a tool arrives between pages).
// Pin gestures rotate between right-click > Pin, drag onto the Notebook tab,
// the keyboard (Shift+F10, arrows, Enter) and the Properties dialog's Pin
// button; surfaces rotate between list rows and open readers. Blanks are
// filled by dragging from the card tray or with the keyboard picker. Each
// planned card must reach the tray under its expected id, and each page must
// show as solved.
//
// After the last page of a chapter with a hidden must-do item still missing
// (a supervisor line not yet triggered), the chapter must stay put with a
// handwritten pointer line in the Notebook, then end by itself once the
// player reads (pass 1) or listens to (pass 2) the recording. Reading leaves
// only a timer: the chapter settles with a status and moving pen dots and
// ends within seconds, not the line's full delay.
//
// Two focused checks run on the way:
//   - Recycle Bin: before Restore All the deleted batch is listed as its
//     folders (no loose batch files) with its summary row, in both the Icons
//     and Details views; after Restore All the summary row is still on
//     screen in both views and pins; restored files pin from Properties.
//   - Postbox: a message and its received-headers card pin in both orders
//     from the list row, the open message and Properties, and always land as
//     two different cards.
// Prints chapters, pass numbers, gestures and ids only, never game text.
import {
  _electron as electron,
  ElectronApplication,
  Locator,
  Page,
} from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contentById } from "../src/content";
import {
  acceptedCards,
  deductions,
  slotAccepts,
} from "../src/content/deductions";
import { chatDeliveries, detailCards, tallyRowItem } from "../src/content/pins";
import { mustDoFor } from "../src/content/chapters";
import { deletedBatch, deletedFolders } from "../src/content/recycle";
import { ContentItem, Deduction, DeductionSlot } from "../src/content/types";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { GameData, initialData, pickData } from "../src/engine/state/store";
import { passBoot } from "./boot";
import { watchedItems } from "../src/content/chapters/stealth";
import { captureDir } from "./capture-dirs";
import {
  CONTACTS_DRAFT,
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
} from "../src/content/recovered";
import { VERSIONS_SOLVED } from "../src/content/chapters/ch5";
import { fileNameOf, HOME } from "../src/content/filesystem";

/** The Desktop folder in My Files, and the Chapter 5 document in it. */
const DESKTOP_FOLDER = `${HOME}\\Desktop`;
const CONTACTS_PATH = `${DESKTOP_FOLDER}\\${fileNameOf(contentById[CONTACTS_FILE])}`;

type Gesture = "menu" | "drag" | "keys" | "properties";
type Surface = "reader" | "row";
const GESTURES: Gesture[] = ["menu", "drag", "keys", "properties"];
const NOTEBOOK_TAB = ".taskbar .pin-drop";
/** The deleted batch as the bin lists it: one row per top-level folder. */
const BATCH_FOLDER_IDS = deletedFolders(deletedBatch).map((d) => d.id);
const BATCH_FILE_IDS = new Set(deletedBatch.map((f) => f.id));
/** The batch file restored and pinned from My Files in the second pass. */
const BATCH_FILE = deletedBatch.find(
  (f) => f.contentRef === f.id && f.name.endsWith("_transcript.txt"),
)!;

let page: Page;
const errors: string[] = [];
const log = (...parts: unknown[]) => console.log(...parts);

async function profile(state: GameData) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-pins-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({
      state: pickData(state),
      version: 1,
      savedAt: "2026-11-09T00:00:00Z",
    }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({
      bootSeen: true,
      reduceMotion: true,
      reduceFlashing: true,
    }),
  );
  return dir;
}

async function launch(chapter: number): Promise<ElectronApplication> {
  const start = chapterStartState(chapter, initialData());
  // The chapter's desktop puzzle (not a supervisor line) counts as done:
  // the route script plays it; this check is about the pages.
  // The previous-versions puzzle is played here through the real UI.
  const puzzleFlags = mustDoFor(chapter).flatMap((m) =>
    !m.line && "flag" in m.done && m.done.flag !== VERSIONS_SOLVED
      ? [m.done.flag]
      : [],
  );
  const state: GameData = {
    ...start,
    flags: [...new Set([...start.flags, ...puzzleFlags])],
    started: true,
  };
  carried = new Set(state.evidence);
  const app = await electron.launch({
    args: ["."],
    env: {
      ...process.env,
      AFTERWORD_TEST_PROFILE: await profile(state),
    } as Record<string, string>,
  });
  page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Autofocus"))
      errors.push(m.text());
  });
  await page
    .getByRole("button", { name: "Continue assignment →", exact: true })
    .click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(600);
  return app;
}

async function closeAll() {
  for (let i = 0; i < 30; i++) {
    const count = await page.locator(".os-window").count();
    if (!count) return;
    await page
      .locator('.os-window.active .window-controls button[title="Close"]')
      .last()
      .click();
    await page.waitForFunction(
      (n) => document.querySelectorAll(".os-window").length < n,
      count,
    );
  }
}
const CONSOLE_TOOLS: Record<string, string> = {
  Processes: "Process & Log Viewer",
  Decryptor: "Decryptor",
  Recovery: "Recovery",
};
async function openApp(name: string) {
  await closeAll();
  if (CONSOLE_TOOLS[name])
    await page
      .locator(".executor .tools-grid")
      .getByRole("button", { name: CONSOLE_TOOLS[name], exact: true })
      .click();
  else if (name === "Console Settings")
    await page.getByTitle("Console settings", { exact: true }).click();
  else {
    await page.locator(".taskbar .start").click();
    await page
      .locator(".start-menu")
      .getByRole("button", { name, exact: true })
      .click();
  }
  await page.locator(".os-window.active").waitFor();
  return page.locator(".os-window.active");
}

/** Open the item's app and bring the item on screen: its row and its reader. */
async function reveal(
  id: string,
): Promise<{ row: Locator | null; reader: Locator | null }> {
  if (id.startsWith("tally:day:")) {
    const w = await openApp("Tally");
    const day = Number(id.split(":")[2]);
    return {
      row: w.locator("tr", {
        has: page.locator("td").nth(1).getByText(String(day), { exact: true }),
      }),
      reader: null,
    };
  }
  if (id === contentById[BATCH_FILE.contentRef]?.id) {
    const w = await openApp("My Files");
    await w
      .getByRole("textbox", { name: "Search files" })
      .fill(BATCH_FILE.name);
    return {
      row: w
        .locator(".file-icon,.file-row")
        .filter({
          has: page.locator("span").getByText(BATCH_FILE.name, { exact: true }),
        })
        .first(),
      reader: null,
    };
  }
  const item = contentById[id];
  const w = await openApp(item.app === "Recycle Bin" ? "Recovery" : item.app);
  const titled = (sel: string) =>
    w.locator(sel).filter({
      has: page.locator("strong").getByText(item.title, { exact: true }),
    });
  const readerOf = () =>
    page.locator(".os-window.active .reader").filter({
      has: page.getByRole("heading", { name: item.title, exact: true }),
    });
  switch (item.app) {
    case "Chat": {
      if (id === "E_MARCUS_AVATAR")
        return { row: w.locator(".chat-contact .avatar"), reader: null };
      const bubble = w
        .locator(".chat-bubble")
        .filter({ hasText: item.body.split("\n")[0] });
      return { row: bubble, reader: null };
    }
    case "Relay": {
      await w
        .getByLabel("Tag thread", { exact: true })
        .selectOption("Personal");
      await w.getByRole("textbox", { name: "Search Relay" }).fill(item.title);
      const message = w
        .locator(".relay-message")
        .filter({ hasText: item.body.split("\n")[0] })
        .first();
      return { row: message, reader: null };
    }
    case "Recycle Bin": {
      // The batch summary row, in the Icons view (the default).
      return { row: w.locator(".bin-batch"), reader: null };
    }
    case "Postbox": {
      await w.getByRole("textbox", { name: "Search Postbox" }).fill(item.title);
      const row = titled(".item").first();
      await row.click();
      return { row, reader: readerOf() };
    }
    case "Driftwood": {
      await w
        .getByRole("textbox", { name: "Search browser history" })
        .fill(item.title);
      const row = w
        .locator(".browser-sidebar button")
        .filter({ hasText: item.title })
        .first();
      await row.click();
      return { row, reader: readerOf() };
    }
    case "Waveline": {
      const row = w
        .locator(".audio-sidebar")
        .getByRole("button", { name: item.title, exact: true });
      await row.click();
      return { row, reader: readerOf() };
    }
    case "Notes": {
      const row = w
        .locator(".notes-sidebar")
        .getByRole("button", { name: item.title, exact: true });
      await row.click();
      return { row, reader: readerOf() };
    }
    case "Snapshots": {
      await w
        .getByRole("textbox", { name: "Search photographs" })
        .fill(item.title);
      const row = w.locator(".photo-grid .photo-open").first();
      return { row, reader: null };
    }
    case "My Files": {
      const hidden = w.getByRole("checkbox");
      if ((await hidden.count()) && !(await hidden.isChecked()))
        await hidden.check();
      await w.getByRole("textbox", { name: "Search files" }).fill(item.title);
      const row = w
        .locator(".file-icon,.file-row")
        .filter({
          has: page.locator("span").getByText(item.title, { exact: true }),
        })
        .first();
      return { row, reader: null };
    }
    case "Processes": {
      if (item.folder === "Network")
        await w.getByRole("button", { name: "Network", exact: true }).click();
      const row = w
        .locator(".process-row")
        .filter({ hasText: "afterglow_svc" });
      return { row, reader: null };
    }
    case "Hearth Home": {
      if (item.folder === "Saved Frames") {
        await w
          .getByRole("button", { name: /Doorbell Cam/ })
          .first()
          .click();
        return {
          row: w.getByRole("button", { name: item.title, exact: true }),
          reader: null,
        };
      }
      const row = w
        .locator(".log-entry")
        .filter({ hasText: item.body.split("\n")[0] });
      return { row, reader: null };
    }
    case "Calendar": {
      await w.getByRole("checkbox").check();
      const row = w
        .locator(".calendar-grid")
        .getByRole("button", { name: item.title, exact: true });
      return { row, reader: null };
    }
    case "Pulse":
      await w
        .getByLabel("Health day", { exact: true })
        .fill(id === "E_SLEEP_DEC14" ? "2025-12-14" : "2026-02-07");
      return { row: null, reader: readerOf() };
    case "MedDrop":
      await w
        .getByRole("button", { name: "View order details", exact: true })
        .click();
      return { row: null, reader: readerOf() };
    case "Tally":
      return { row: null, reader: readerOf() };
    case "Console Settings": {
      const row = w.locator(".item").filter({ hasText: item.title });
      await row.click();
      return { row, reader: readerOf() };
    }
  }
  throw new Error(`no route to ${id}`);
}

const menuLabel = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el?.getAttribute("role") === "menuitem"
      ? (el.textContent || "").trim()
      : "";
  });

/** Pin (or unpin) what `target` stands for, with one gesture. */
async function gesture(
  target: Locator,
  how: Gesture,
  entry = "Pin to Notebook",
) {
  await target.scrollIntoViewIfNeeded();
  if (how === "drag") {
    const handle = (await target.evaluate((el) => el.matches(".reader")))
      ? target.locator(".reader-top")
      : target;
    await handle.dragTo(page.locator(NOTEBOOK_TAB));
    return;
  }
  if (how === "keys") {
    await target.focus();
    await page.keyboard.press("Shift+F10");
    await page.locator(".context-menu").waitFor();
    for (let i = 0; i < 12 && (await menuLabel()) !== entry; i++)
      await page.keyboard.press("ArrowDown");
    if ((await menuLabel()) !== entry)
      throw new Error(`keyboard menu never reached ${entry}`);
    await page.keyboard.press("Enter");
    // The menu key's own follow-up contextmenu is ignored for half a second;
    // a real right-click that soon after would be too.
    await page.waitForTimeout(600);
    return;
  }
  // Near the top-left corner: a long reader's centre can sit below the
  // window's visible area.
  await target.click({ button: "right", position: { x: 8, y: 8 } });
  const menu = page.locator(".context-menu");
  await menu.waitFor();
  const labels = await menu.getByRole("menuitem").allInnerTexts();
  if (!labels.includes(entry) && how === "menu")
    throw new Error(`menu offers ${labels.slice(0, 3).join(" / ")}`);
  if (how === "menu") {
    await menu.getByRole("menuitem", { name: entry, exact: true }).click();
    return;
  }
  await menu.getByRole("menuitem", { name: "Properties", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Properties" });
  await dialog
    .getByRole("button", {
      name:
        entry === "Pin to Notebook" ? "Pin to Notebook" : "Unpin from Notebook",
      exact: true,
    })
    .click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
}

/**
 * Items the supervisor keeps an eye on from Chapter 5: opened while the
 * camera light is on, they lock for a minute (content/chapters/stealth.ts).
 * The script waits for the dark before opening one, as a careful player
 * does, and if the light still came on just before (another item opening
 * on the way there), it waits for the lock to lift by itself.
 */
const WATCHED = new Set(watchedItems(7));
async function waitForDark() {
  await page
    .locator(".webcam-led.watching")
    .waitFor({ state: "detached", timeout: 75000 });
}
async function waitOutLock() {
  await page.waitForTimeout(300);
  const lock = page.locator(".os-window.active [data-relocked]");
  if (!(await lock.count())) return;
  log("  waited for a lock to lift");
  await lock.waitFor({ state: "detached", timeout: 65000 });
}

let turn = 0;
/** Cards pinned in earlier chapters: a later page reuses them as they are. */
let carried = new Set<string>();
/** Pin one card with the next gesture in rotation, from a row or a reader. */
async function pinCard(id: string, offset: number) {
  if (carried.has(id)) {
    log(`  ${id} pinned in an earlier chapter`);
    return;
  }
  if (WATCHED.has(id)) await waitForDark();
  const { row, reader } = await reveal(id);
  if (WATCHED.has(id)) await waitOutLock();
  const how = GESTURES[(turn + offset) % GESTURES.length];
  const surface: Surface =
    reader && (!row || (turn + offset) % 2 === 1) ? "reader" : "row";
  const target = surface === "reader" ? reader! : row!;
  // Bubbles and photos have no Properties-with-item path in every app; the
  // shared dialog serves every item, so all four gestures apply everywhere.
  await gesture(target, how);
  turn++;
  log(`  pinned ${id} by ${how} from ${surface}`);
}

/** The pinned card ids, as the Notebook's Evidence tab lists them. */
async function notebookCards(): Promise<string[]> {
  await openApp("Notebook");
  await page
    .locator('.os-window.active [role="tab"]')
    .filter({ hasText: "Evidence" })
    .click();
  // Cards solved pages used are folded under "Solved": unfold them too.
  const fold = page.locator(
    '.os-window.active .evidence-solved .tray-solved-toggle[aria-expanded="false"]',
  );
  if (await fold.count()) await fold.click();
  const ids = await page
    .locator(".os-window.active .evidence-grid [data-card]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-card") || ""));
  await closeAll();
  return ids;
}

let slotDragged = false;
async function solve(d: Deduction, cards: Map<number, string>) {
  await openApp("Notebook");
  const pageEl = page.locator(`.deduction-page[data-deduction="${d.id}"]`);
  await pageEl.waitFor();
  for (let i = 0; i < d.slots.length; i++) {
    const slot = d.slots[i],
      label = `${d.id} answer ${i + 1}`;
    if (slot.type === "word") {
      await pageEl.getByLabel(label, { exact: true }).selectOption(slot.answer);
      continue;
    }
    const id = cards.get(i)!;
    const blank = pageEl.getByRole("button", { name: label, exact: true });
    // An empty blank names the kind of card it takes.
    if ((await blank.innerText()).trim() !== slot.kind)
      throw new Error(`${label} does not say it takes ${slot.kind}`);
    // A card an earlier page used is filed under Solved in the tray; the
    // filter below opens that fold, and the keyboard list has every card.
    const card = page.locator(`.card-tray [data-card="${CSS_ESCAPE(id)}"]`);
    await card.waitFor({ state: "attached" });
    slotDragged = !slotDragged;
    if (slotDragged) {
      // Both ends on screen before the drag: the tray and the page scroll
      // separately.
      // Narrow the tray with its filter, as a player with many cards would,
      // so the card and the blank are both still once the drag starts.
      const title = (await card.locator("strong").innerText()).trim();
      await page.getByLabel("Filter your cards", { exact: true }).fill(title);
      await blank.scrollIntoViewIfNeeded();
      await card.dragTo(blank);
      await page.getByLabel("Filter your cards", { exact: true }).fill("");
    } else {
      await blank.focus();
      await page.keyboard.press("Enter");
      await page
        .locator(`.slot-picker [data-card="${CSS_ESCAPE(id)}"]`)
        .click();
    }
    await pageEl.locator(`.card-slot.filled[aria-label="${label}"]`).waitFor();
  }
  await pageEl
    .getByRole("button", { name: "Solve deduction", exact: true })
    .click();
  // Solved: folded into its fact, or (the chapter's last page) the Notebook
  // has moved on to the next chapter's pages and lists it in the case
  // summary. A wrong solve leaves the page open.
  await page.waitForFunction((id) => {
    const el = document.querySelector(
      `.deduction-page[data-deduction="${id}"]`,
    );
    return el
      ? el.classList.contains("solved") && !!el.querySelector(".fact-text")
      : !!document.querySelector(`.case-fact[data-fact="${id}"]`);
  }, d.id);
  if (await page.locator(".story-piece").count())
    await page
      .locator(".story-piece")
      .waitFor({ state: "hidden", timeout: 30000 });
  await closeAll();
  log(`  solved ${d.id}`);
}
const CSS_ESCAPE = (s: string) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

/** One-time actions a chapter needs before its cards are on screen. */
async function prepare(chapter: number) {
  if (chapter === 1) {
    await openApp("Lockbox");
    await page.getByLabel("Lockbox password", { exact: true }).fill("01192024");
    await page.getByRole("button", { name: "Unlock", exact: true }).click();
  }
  await closeAll();
}

/** Steps a page's own cards need first (a tool earned mid-chapter). */
async function beforePage(d: Deduction) {
  if (d.id === "D5.2") {
    await openApp("Decryptor");
    await page
      .getByLabel("Decryptor password", { exact: true })
      .fill("WharfRow2009");
    await page.getByRole("button", { name: "Unlock", exact: true }).click();
    await closeAll();
  }
}
/**
 * The Chapter 5 previous-versions puzzle through the real UI, a different
 * way on each pass. Pass 1: the desktop icon's Properties, the evening
 * save opened read-only and its reading pinned from the tab. Pass 2: the
 * file's row in My Files > Desktop, Properties by keyboard, the evening
 * save restored in place; the file then opens at that save.
 */
async function previousVersions(pass: number) {
  await closeAll();
  const dialog = page.getByRole("dialog", { name: "Properties" });
  if (pass === 0) {
    const icon = page.locator(`[data-desktop-file="${CONTACTS_FILE}"]`);
    await icon.dblclick();
    await page.locator(".os-window.active .reader").waitFor();
    await closeAll();
    await icon.click({ button: "right" });
    await page
      .locator(".context-menu")
      .getByRole("menuitem", { name: "Properties", exact: true })
      .click();
    await dialog
      .getByRole("tab", { name: "Previous versions", exact: true })
      .click();
    await dialog.locator(`[data-version="${CONTACTS_DRAFT_SAVE}"]`).click();
    await dialog.getByRole("button", { name: "Open", exact: true }).click();
    await dialog.locator(".version-text").waitFor();
    await dialog
      .getByRole("button", { name: "Pin this version", exact: true })
      .click();
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    if (!(await notebookCards()).includes(CONTACTS_DRAFT))
      throw new Error("the opened version did not pin from the tab");
    log("  previous versions: opened from the desktop, pinned from the tab");
  } else {
    const w = await openApp("My Files");
    await w
      .getByRole("textbox", { name: "Folder address" })
      .fill(DESKTOP_FOLDER);
    await page.keyboard.press("Enter");
    const row = w.locator(`[data-path="${CSS_ESCAPE(CONTACTS_PATH)}"]`);
    await row.dblclick();
    await page.locator(".os-window.active .reader").waitFor();
    const files = await openApp("My Files");
    await files
      .getByRole("textbox", { name: "Folder address" })
      .fill(DESKTOP_FOLDER);
    await page.keyboard.press("Enter");
    await files.locator(`[data-path="${CSS_ESCAPE(CONTACTS_PATH)}"]`).focus();
    await page.keyboard.press("Shift+F10");
    await page.locator(".context-menu").waitFor();
    for (let i = 0; i < 12 && (await menuLabel()) !== "Properties"; i++)
      await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await dialog
      .getByRole("tab", { name: "Previous versions", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await dialog.locator(`[data-version="${CONTACTS_DRAFT_SAVE}"]`).focus();
    await page.keyboard.press("Enter");
    await dialog.getByRole("button", { name: "Restore", exact: true }).focus();
    await page.keyboard.press("Enter");
    await dialog.locator('[data-version="latest"]').waitFor();
    await page.keyboard.press("Escape");
    await files
      .locator(`[data-path="${CSS_ESCAPE(CONTACTS_PATH)}"]`)
      .dblclick();
    await page
      .locator(".os-window.active .reader")
      .filter({ hasText: contentById[CONTACTS_DRAFT].body.split("\n").at(-1)! })
      .waitFor();
    log("  previous versions: restored by keyboard from My Files");
  }
  await openApp("Notebook");
  await page
    .locator(
      '[data-puzzle="ch5.previousVersions"][data-puzzle-state="answered"]',
    )
    .waitFor();
  await closeAll();
}
/** Chapters where a tool arrives between pages: pins cannot all come first. */
const MID_CHAPTER_TOOL = new Set([5]);

/** The bin's view: "Icons" (the default) or "Details". */
async function binView(w: Locator, view: "Icons" | "Details") {
  await w
    .getByRole("group", { name: "View" })
    .getByRole("button", { name: view, exact: true })
    .click();
}

/** The batch summary row is on screen with its deletion time. */
async function expectBatchRow(w: Locator, view: string, when: string) {
  const row = w.locator(".bin-batch");
  if (!(await row.isVisible()))
    throw new Error(`batch summary row missing ${when} (${view} view)`);
  if (!/1:47 AM/.test(await row.innerText()))
    throw new Error(
      `batch summary row lost its deletion time ${when} (${view} view)`,
    );
}

/** Ids of the bin rows on screen (inside `scope`). */
const binRowIds = (scope: Locator) =>
  scope
    .locator("[data-bin-id]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-bin-id")!));

/**
 * Before restoring, the batch is listed as its folders, not as files, in
 * both views; in Details they sit under the batch's own summary row.
 */
async function expectBatchFolders(w: Locator, view: "Icons" | "Details") {
  const scope =
    view === "Details"
      ? w.locator(".bin-group", { has: page.locator(".bin-batch") })
      : w;
  const ids = await binRowIds(scope);
  const folders = ids.filter((id) => BATCH_FOLDER_IDS.includes(id));
  if (folders.length !== BATCH_FOLDER_IDS.length)
    throw new Error(
      `bin lists ${folders.length} of the batch's ${BATCH_FOLDER_IDS.length} folders (${view} view)`,
    );
  if (ids.some((id) => BATCH_FILE_IDS.has(id)))
    throw new Error(
      `bin lists batch files outside their folders (${view} view)`,
    );
}

/**
 * The batch shows as its folders with its summary row in both views; after
 * Restore All the summary row stays on screen in both views and says so.
 */
async function restoreAllAndCheckBin() {
  const w = await openApp("Recovery");
  for (const view of ["Icons", "Details"] as const) {
    await binView(w, view);
    await expectBatchRow(w, view, "before Restore All");
    await expectBatchFolders(w, view);
  }
  log(
    `  bin: batch listed as ${BATCH_FOLDER_IDS.length} folders under its summary row, both views`,
  );
  await binView(w, "Icons");
  await w.getByRole("button", { name: "Restore All", exact: true }).click();
  await w
    .locator(".file-summary")
    .getByText(/\b[89] restored/)
    .waitFor();
  for (const view of ["Icons", "Details"] as const) {
    await binView(w, view);
    await expectBatchRow(w, view, "after Restore All");
    if (!/all restored/.test(await w.locator(".bin-batch").innerText()))
      throw new Error(
        `batch summary row does not say all restored (${view} view)`,
      );
    const left = (await binRowIds(w)).filter((id) =>
      BATCH_FOLDER_IDS.includes(id),
    );
    if (left.length)
      throw new Error(`restored batch folders still listed (${view} view)`);
  }
  log("  bin: batch summary row kept after Restore All, both views");
  await closeAll();
}

/** A message and its headers card, in both orders, from every surface. */
async function headersMatrix() {
  const [message, headers] = Object.entries(detailCards)[0];
  const surfaces: ("row" | "reader" | "properties")[] = [
    "row",
    "reader",
    "properties",
  ];
  for (const order of [
    [headers, message],
    [message, headers],
  ])
    for (const surface of surfaces) {
      for (const id of order) {
        const { row, reader } = await reveal(id);
        if (surface === "row") await gesture(row!, "menu");
        else if (surface === "reader") await gesture(reader!, "keys");
        else await gesture(row!, "properties");
      }
      const cards = await notebookCards();
      if (!cards.includes(message) || !cards.includes(headers))
        throw new Error(
          `message/headers pinned from ${surface} in order ${order.join(">")} gave ${cards.join(",")}`,
        );
      // The headers inside the open message pin as their own card too.
      const { reader } = await reveal(message);
      const inside = reader!.locator(".mail-headers");
      await inside.waitFor();
      await gesture(inside, "menu", "Unpin from Notebook");
      if ((await notebookCards()).includes(headers))
        throw new Error("the headers section did not act on the headers card");
      if (!(await notebookCards()).includes(message))
        throw new Error("unpinning the headers removed the message");
      const again = await reveal(message);
      await gesture(again.row!, "menu", "Unpin from Notebook");
      if ((await notebookCards()).some((c) => c === message || c === headers))
        throw new Error("cards left after unpinning both");
      log(
        `  postbox: ${surface}, ${order[0] === headers ? "headers first" : "message first"}: two cards`,
      );
    }
}

/** The card a blank is filled with on a pass. */
function cardFor(slot: DeductionSlot, pass: number, chapter: number) {
  if (slot.type !== "card") return slot.answer;
  if (pass === 0) return slot.answer;
  const all = acceptedCards(slot);
  if (all.length > 50) {
    // A batch: a file restored from it, pinned from My Files.
    if (!slotAccepts(slot, BATCH_FILE.contentRef))
      throw new Error("batch file is not an accepted card");
    return BATCH_FILE.contentRef;
  }
  // The last alternative the player can already reach in this chapter (a
  // later-chapter file or a sheet an earlier chapter replaced is skipped).
  const reachable = all.filter((id) =>
    contentById[id]
      ? contentById[id].chapter <= chapter
      : id.startsWith("tally:"),
  );
  return reachable[reachable.length - 1];
}

/**
 * The chapter's hidden must-do list. A required line not yet sent holds the
 * chapter after its last page, with the item's note in the Notebook; reading
 * the recording (wait for the delay) or listening past its mark sends the
 * line, and the chapter ends by itself.
 */
/**
 * Reading sends the line after its delay, but the player has nothing left
 * to do: the chapter settles. The Notebook shows a status with pen dots
 * (moving, or held still under Reduce Motion), no pointer line, and it ends
 * by itself within a few seconds rather than the line's full delay.
 */
async function settles(chapter: number, delay: number) {
  const opened = Date.now();
  await openApp("Notebook");
  const note = page.locator(".os-window.active [data-settling]");
  await note.waitFor({ timeout: 5000 });
  if ((await note.getAttribute("role")) !== "status")
    throw new Error(`chapter ${chapter}: settling note is not a status`);
  if (await page.locator(".os-window.active [data-held-note]").count())
    throw new Error(`chapter ${chapter}: settling shows a pointer line`);
  const dots = note.locator(".pen-dots i").first();
  const still = await dots.evaluate((el) => getComputedStyle(el).animationName);
  if (still !== "none")
    throw new Error(`chapter ${chapter}: pen dots move under Reduce Motion`);
  // Without Reduce Motion the dots move, so it never looks frozen.
  const moving = await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>("[data-reduce-motion]");
    const was = root?.dataset.reduceMotion;
    if (root) root.dataset.reduceMotion = "false";
    const el = document.querySelector(".pen-dots i");
    const name = el ? getComputedStyle(el).animationName : "";
    if (root && was !== undefined) root.dataset.reduceMotion = was;
    return name;
  });
  if (moving !== "pen-dot")
    throw new Error(`chapter ${chapter}: pen dots do not move (${moving})`);
  await note.waitFor({ state: "detached", timeout: 15000 });
  const rested = (Date.now() - opened) / 1000;
  if (rested >= delay)
    throw new Error(`chapter ${chapter}: settled for the full delay`);
  log(
    `  must-do: settled ${Math.round(rested)} s (status, pen dots), then ended`,
  );
}

async function finishChapter(chapter: number, pass: number) {
  const timed = mustDoFor(chapter).flatMap((m) => {
    const d = chatDeliveries.find((x) => x.evidenceId === m.line);
    return d && !d.reply && d.playback ? [{ m, d }] : [];
  });
  if (!timed.length) return;
  const pages = deductions
    .filter((d) => d.chapter === chapter)
    .map((d) => d.id);
  await openApp("Notebook");
  const held = page.locator(".os-window.active [data-held-note]");
  if (!(await held.count())) {
    await closeAll();
    log("  must-do: already done on the way");
    return;
  }
  const notes = await held.allTextContents();
  for (const { m } of timed)
    if (!notes.includes(m.note))
      throw new Error(`chapter ${chapter}: held without its note`);
  for (const { d } of timed) {
    const file = d.playback!.file;
    const w = await openApp("Waveline");
    await w
      .locator(".audio-sidebar")
      .getByRole("button", { name: contentById[file].title, exact: true })
      .click();
    if (pass === 0) await settles(chapter, d.delay ?? 0);
    else {
      await w
        .getByLabel("Audio position", { exact: true })
        .fill(String(d.playback!.at - 1));
      await w.getByRole("button", { name: /Play/ }).click();
      await page.waitForTimeout(2500);
      await w.getByRole("button", { name: /Pause/ }).click();
    }
  }
  await openApp("Notebook");
  await page.waitForFunction(
    (ids) =>
      !document.querySelector("[data-held-note]") &&
      ids.every(
        (id) =>
          !document.querySelector(`.deduction-page[data-deduction="${id}"]`),
      ),
    pages,
  );
  await closeAll();
  log(
    `  must-do: held with its note, ended by ${pass === 0 ? "reading" : "listening"}`,
  );
}

async function runChapter(chapter: number, pass: number) {
  const app = await launch(chapter);
  const started = Date.now();
  try {
    log(`chapter ${chapter} pass ${pass + 1}`);
    await prepare(chapter);
    const pages = deductions.filter((d) => d.chapter === chapter);
    const plan = pages.map((d) => ({
      d,
      cards: new Map(
        d.slots.flatMap((s, i) =>
          s.type === "card" ? [[i, cardFor(s, pass, chapter)] as const] : [],
        ),
      ),
    }));
    if (chapter === 1) {
      if (pass === 0) {
        // The bin lists the batch by folder: searching a file's name finds
        // its folder, which pins with the deletion time.
        const w = await openApp("Recovery");
        await w
          .getByRole("textbox", { name: "Search files" })
          .fill(BATCH_FILE.name);
        await gesture(w.locator(".file-icon").first(), "keys");
        const cards = await notebookCards();
        if (!cards.includes("file:" + BATCH_FILE.folder))
          throw new Error("bin folder row did not pin under its path id");
        log("  bin: folder row pinned by keys");
      }
      await restoreAllAndCheckBin();
    }
    if (chapter === 3 && pass === 0) await headersMatrix();
    if (chapter === 5) await previousVersions(pass);
    if (pass === 0 || MID_CHAPTER_TOOL.has(chapter)) {
      // Page by page; on the second pass each page's cards go in reverse.
      for (const { d, cards } of plan) {
        await beforePage(d);
        let offset = pass;
        const ids = [...cards.values()];
        if (pass === 1) ids.reverse();
        for (const id of ids) await pinCard(id, offset++);
        await solve(d, cards);
      }
    } else {
      const all = plan.flatMap(({ cards }) => [...cards.values()]).reverse();
      let offset = 1;
      for (const id of [...new Set(all)]) await pinCard(id, offset++);
      if (chapter === 1) {
        // Every other day-count card pins too (the last row, the memo).
        const extra = acceptedCards(pages[0].slots[0]).filter(
          (id) => !all.includes(id),
        );
        for (const id of extra) await pinCard(id, offset++);
        const cards = await notebookCards();
        for (const id of extra)
          if (!cards.includes(id)) throw new Error(`${id} did not pin`);
      }
      for (const { d, cards } of plan) await solve(d, cards);
    }
    await finishChapter(chapter, pass);
    log(
      `  chapter ${chapter} pass ${pass + 1}: ${pages.length} pages solved in ${((Date.now() - started) / 1000).toFixed(0)} s`,
    );
  } catch (error) {
    // The failure capture shows game content: scratch folder by default.
    const dir = captureDir("deductions");
    await mkdir(dir, { recursive: true });
    await page
      .screenshot({ path: join(dir, `failure-chapter-${chapter}.png`) })
      .catch(() => undefined);
    throw error;
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => undefined);
  }
}

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const t0 = Date.now();
  const only = process.env.AFTERWORD_PIN_CHAPTER;
  for (const chapter of [1, 2, 3, 4, 5, 6]) {
    if (only && Number(only) !== chapter) continue;
    for (const pass of [0, 1]) await runChapter(chapter, pass);
  }
  log(
    `all deductions solved by real pin gestures in ${((Date.now() - t0) / 1000).toFixed(0)} s`,
  );
  log("Renderer errors:", errors.length);
  if (errors.length) {
    for (const e of errors) console.error(e.slice(0, 200));
    process.exitCode = 1;
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
