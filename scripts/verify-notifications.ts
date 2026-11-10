// Live check of notifications and "new" marks in the built Electron app
// (round 14, A4, A5, N1, N2), from temporary profiles:
//   - the chat reopens from the taskbar, the tray ghost, the Start menu and
//     the console, and the taskbar button minimizes and restores it;
//   - Postbox Send is disabled with a plain-words note before the end;
//   - a supervisor line that arrives with the chat closed shows a toast and
//     an unread count on the taskbar and tray; clicking the toast opens the
//     chat with that line focused, and the count clears;
//   - a tool unlock marks its console tile and the apps it changes, and the
//     marks clear when each is opened;
//   - a folder that appears in My Files is marked until it is opened, while
//     the app's own icon dot clears as soon as the app is opened;
//   - under Reduce Motion the toast has no entrance animation;
//   - when the work queue empties with a Notebook page still open, the
//     supervisor says so in the chat (a chat toast and an unread count, no
//     system toast) and the Notebook shows its handwritten answer.
// Run after `npm run build` (also part of npm run test:shell). Prints
// component names and pass/fail lines only.
import {
  _electron as electron,
  ElectronApplication,
  Page,
} from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { initialData, pickData } from "../src/engine/state/store";
import { SEND_NOTES } from "../src/content/sending";
import { toolAffects } from "../src/content/news";
import {
  chapterTasks,
  QUEUE_CLEAR_NOTE,
  queueClearBeat,
} from "../src/content/chapters";
import { beatById, lineText } from "../src/content/chat";
import { passBoot } from "./boot";

let app: ElectronApplication | undefined;
let page: Page;
const failures: string[] = [];
const errors: string[] = [];
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures.push(name);
}

async function launch(chapter: number, extra: object = {}) {
  const profile = await mkdtemp(join(tmpdir(), "afterword-notify-"));
  const state = {
    ...pickData({
      ...chapterStartState(chapter, initialData()),
      started: true,
    }),
    run: "main",
    ...extra,
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-09T00:00:00Z" }),
  );
  await writeFile(
    join(profile, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, reduceMotion: true }),
  );
  app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page
    .getByRole("button", { name: "Continue assignment →", exact: true })
    .click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(800);
  await closeAll();
}

async function closeAll() {
  for (let i = 0; i < 20; i++) {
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

const chatWindow = () => page.locator('.os-window[data-window-id="Chat"]');
async function chatOpened(how: string) {
  const ok = await chatWindow()
    .waitFor({ timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  check(`the chat reopens from ${how}`, ok);
  await closeAll();
}
async function fromStart(name: string) {
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu .start-grid")
    .getByRole("button", { name, exact: true })
    .click();
}

async function reopenChat() {
  const pin = page.locator(".taskbar .task-chat");
  check(
    "the taskbar keeps a chat button with the chat closed",
    (await pin.count()) === 1,
  );
  await pin.click();
  await chatWindow().waitFor();
  await pin.click();
  await chatWindow().waitFor({ state: "detached" });
  check(
    "the chat's taskbar button minimizes it",
    (await pin.getAttribute("class"))!.includes("minimized"),
  );
  await pin.click();
  await chatOpened("the taskbar button");
  await page.locator(".tray-aftie").click();
  await chatOpened("the tray ghost");
  await fromStart("Chat");
  await chatOpened("the Start menu");
  await page.locator(".executor .console-chat").click();
  await chatOpened("the console");
}

async function sendNote() {
  await fromStart("Postbox");
  const w = page.locator('.os-window[data-app="Postbox"]');
  await w
    .locator(".app-toolbar")
    .getByRole("button", { name: "Drafts", exact: true })
    .click();
  await w.locator(".item-list .item").first().click();
  const send = w
    .locator(".draft-composer")
    .getByRole("button", { name: "Send", exact: true });
  check("Postbox Send is disabled before the end", await send.isDisabled());
  const note = (await w.locator(".send-note").innerText()).trim();
  check(
    "Postbox explains in plain words what Send waits for",
    note === SEND_NOTES.early,
  );
  check(
    "the Send note is the button's description",
    (await send.getAttribute("aria-describedby")) ===
      (await w.locator(".send-note").getAttribute("id")),
  );
  await closeAll();
}

/** A supervisor line with the chat closed, and the tool it hands over. */
async function toastAndMarks() {
  await fromStart("Relay");
  await page.getByLabel("Tag thread", { exact: true }).selectOption("Personal");
  await closeAll();
  const toast = page.locator(".toast-stack .chat-toast");
  const shown = await toast
    .waitFor({ timeout: 20000 })
    .then(() => true)
    .catch(() => false);
  check("a line with the chat closed shows a chat toast", shown);
  if (!shown) return;
  check(
    "the chat toast has a face, a line and an accessible name",
    (await toast.locator(".chat-toast-face canvas").count()) === 1 &&
      (await toast.innerText()).trim().length > 0 &&
      (await toast.textContent())!.includes("Open chat"),
  );
  const motion = await toast.evaluate(
    (el) => parseFloat(getComputedStyle(el).animationDuration) || 0,
  );
  check("Reduce Motion: the toast has no entrance animation", motion < 0.001);
  const pin = page.locator(".taskbar .task-chat");
  check(
    "the chat's taskbar button counts the unread line",
    /unread message/.test((await pin.getAttribute("aria-label")) ?? "") &&
      (await pin.locator(".news-badge").count()) === 1,
  );
  check(
    "the tray ghost counts the unread line",
    /unread message/.test(
      (await page.locator(".tray-aftie").getAttribute("aria-label")) ?? "",
    ),
  );
  const tile = page
    .locator(".executor .tools-grid")
    .getByRole("button", { name: "Metadata Inspector", exact: true });
  check(
    "the unlocked tool's console tile is marked new",
    (await tile.getAttribute("data-new")) === "true",
  );
  // The tool arrived while Relay (where the thread was tagged) was in
  // front, so Relay's own icon is not dotted; every other app it changes is.
  for (const appName of toolAffects["Metadata Inspector"])
    check(
      appName === "Relay"
        ? "the app in front when the tool arrived is not dotted"
        : `the app the tool changes (${appName}) is marked new`,
      (await page
        .locator(`.desktop-icon[data-icon="${appName}"]`)
        .getAttribute("data-new")) === (appName === "Relay" ? null : "true"),
    );
  check(
    "a marked control is described, not renamed",
    (await tile.getAttribute("aria-describedby")) === "news-desc" &&
      (await page.locator("#news-desc").count()) === 1,
  );
  const index = await toast.getAttribute("data-chat-index");
  await toast.click();
  await chatWindow().waitFor();
  await page.waitForTimeout(400);
  const focused = await page.evaluate(
    () => (document.activeElement as HTMLElement | null)?.dataset?.chat ?? null,
  );
  check("clicking the toast opens the chat at that line", focused === index);
  check(
    "opening the chat clears the unread count",
    !/unread/.test((await pin.getAttribute("aria-label")) ?? "") &&
      (await toast.count()) === 0,
  );
  await closeAll();
  await tile.click();
  await page.waitForTimeout(400);
  check(
    "opening the tool clears its tile's mark",
    (await tile.getAttribute("data-new")) === null,
  );
  await closeAll();
  await page.locator('.desktop-icon[data-icon="Postbox"]').dblclick();
  await page.locator('.os-window[data-app="Postbox"]').waitFor();
  check(
    "opening the app clears its mark",
    (await page
      .locator('.desktop-icon[data-icon="Postbox"]')
      .getAttribute("data-new")) === null,
  );
  await closeAll();
}

async function newFolder() {
  await page
    .locator(".executor .tools-grid")
    .getByRole("button", { name: "Show Hidden", exact: true })
    .click();
  const w = page.locator('.os-window[data-app="My Files"]');
  await w.waitFor();
  await page.waitForTimeout(400);
  const marked = w.locator('.file-pane [data-new="true"]');
  const count = await marked.count();
  check("a folder that appears in My Files is marked new", count > 0);
  if (!count) return;
  const path = (await marked.first().getAttribute("data-path"))!;
  const treeMark = `.tree-row[data-tree-path="${CSS_ESCAPE(path)}"] .tree-label[data-new="true"]`;
  check(
    "the folder tree marks it too",
    (await w.locator(treeMark).count()) === 1,
  );
  // The app is open: its icon dot is gone everywhere, while the new folder
  // inside keeps its own mark until it is opened.
  const icon = page.locator('.desktop-icon[data-icon="My Files"]');
  check(
    "opening the app clears its icon dot but not the new item's mark",
    (await icon.getAttribute("data-new")) === null &&
      (await page.locator(".taskbar .task-tab[data-new]").count()) === 0 &&
      (await marked.count()) === count,
  );
  await page.locator(".taskbar .start").click();
  check(
    "the Start menu entry is not dotted once the app was opened",
    (await page
      .locator(".start-menu .start-grid")
      .getByRole("button", { name: "My Files", exact: true })
      .getAttribute("data-new")) === null,
  );
  await page.locator(".taskbar .start").click();
  await marked.first().dblclick();
  await page.waitForTimeout(300);
  check(
    "opening the folder clears its mark",
    (await w.locator(treeMark).count()) === 0,
  );
  await closeAll();
}

/** The queue is done with the chapter's pages open: the chat says so. */
async function queueClear() {
  const toast = page.locator(".toast-stack .chat-toast");
  await toast.waitFor({ timeout: 10000 }).catch(() => {});
  const text = (await toast.count()) ? await toast.innerText() : "";
  check(
    "an emptied work queue brings a supervisor line as a chat toast",
    text.includes(lineText(beatById[queueClearBeat(3)].lines[0]).slice(0, 24)),
  );
  check(
    "it has no system toast",
    (await page.locator(".toast-stack .toast:not(.chat-toast)").count()) === 0,
  );
  check(
    "it counts as unread on the taskbar",
    (await page.locator(".taskbar .task-chat .news-badge").count()) === 1,
  );
  await page.keyboard.press("Control+N");
  const note = page.locator(".os-window.active [data-queue-note]");
  await note.waitFor({ timeout: 5000 }).catch(() => {});
  check(
    "the Notebook answers in the player's hand",
    (await note.count()) === 1 &&
      (await note.innerText()).trim() === QUEUE_CLEAR_NOTE &&
      ((await note.getAttribute("class")) ?? "").includes("handwriting"),
  );
  await closeAll();
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  await launch(2);
  check(
    "a restored save shows no new marks and no unread count",
    (await page.locator("[data-new]").count()) === 0 &&
      (await page.locator(".news-badge").count()) === 0,
  );
  await reopenChat();
  await sendNote();
  await toastAndMarks();
  await app!.evaluate(({ app }) => app.exit());
  await launch(4);
  await newFolder();
  await app!.evaluate(({ app }) => app.exit());
  await launch(3, { objectivesDone: chapterTasks(3).map((t) => t.id) });
  await queueClear();
  check("no renderer errors", errors.length === 0);
  await app!.evaluate(({ app }) => app.exit());
  if (failures.length) {
    console.log("FAILED:", failures.join("; "));
    process.exitCode = 1;
  } else console.log("ALL NOTIFICATION CHECKS PASSED");
}

run().catch(async (e) => {
  console.log("FAIL", (e as Error).message.split("\n")[0]);
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});

/** A value for a CSS attribute selector (folder paths hold backslashes). */
function CSS_ESCAPE(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
