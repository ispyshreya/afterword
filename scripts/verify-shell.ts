// Live check of the game shell in the built Electron app: navigation lock,
// external file drops, shortcuts outside the desktop, Esc while typing,
// Ctrl+F, Chapter Select confirmation and save isolation, gallery replay,
// the New assignment confirmation, the error log and About & credits. Run after `npm run build`:
//   npm run test:shell
// Prints only component names and pass/fail lines.
import {
  _electron as electron,
  ElectronApplication,
  Page,
} from "@playwright/test";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { initialData, pickData } from "../src/engine/state/store";
import { passBoot } from "./boot";

let app: ElectronApplication | undefined;
let page: Page;
const failures: string[] = [];
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures.push(name);
}

/** How late the first Postbox window's code arrives (see the Ctrl+F check). */
const SLOW_APP_MS = 2500;

/** Where keyboard focus is and which window is in front, for a failure. */
const focusReport = () =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const describe = el
      ? `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).trim().split(/\s+/).join(".") : ""}${el.getAttribute("aria-label") ? ` "${el.getAttribute("aria-label")}"` : ""}`
      : "none";
    const actives = [...document.querySelectorAll(".os-window.active")].map(
      (w) => w.getAttribute("data-window-id"),
    );
    return `focus on ${describe}; active window ${actives.join(", ") || "none"}; ${document.querySelector(".os-window.active .app-loading") ? "app still loading" : "app loaded"}`;
  });

async function savedChapter(profile: string, slot: string) {
  try {
    const data = JSON.parse(
      await readFile(join(profile, "saves", slot + ".json"), "utf8"),
    );
    return data.state.chapter as number;
  } catch {
    return null;
  }
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-shell-"));
  // A main assignment in progress at chapter 2 that has seen one ending.
  const main = {
    ...pickData({ ...initialData(), started: true }),
    chapter: 2,
    corruption: 1,
    endingsSeen: ["A"],
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({
      state: main,
      version: 1,
      savedAt: "2026-11-06T00:00:00Z",
    }),
  );
  app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  page = await app.firstWindow();
  // Postbox's code arrives late, as on a busy machine: its first window is
  // on screen for a moment with only its loading note inside, which is when
  // Ctrl+F is pressed below.
  await app.evaluate(({ protocol, net }, slowMs) => {
    protocol.handle("file", async (request) => {
      if (/\/Postbox-[^/]*\.js$/.test(request.url))
        await new Promise((done) => setTimeout(done, slowMs));
      return net.fetch(request, { bypassCustomProtocolHandlers: true });
    });
  }, SLOW_APP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page
    .getByRole("button", { name: "New assignment", exact: true })
    .waitFor();
  const home = page.url();
  await page.waitForTimeout(500);
  check(
    "saved run is restored at launch",
    await page
      .getByRole("button", { name: "Continue assignment →", exact: true })
      .isEnabled(),
  );

  // External file drop.
  const dropBlocked = await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["x"], "photo.png", { type: "image/png" }));
    const over = new DragEvent("dragover", {
      dataTransfer: dt,
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(over);
    return over.defaultPrevented && dt.dropEffect === "none";
  });
  check("external file drops are refused", dropBlocked);

  // Nothing opens over the portal.
  await page.keyboard.press("Control+N");
  await page.waitForTimeout(300);
  check(
    "Ctrl+N does nothing on the portal",
    (await page.locator(".os-window").count()) === 0,
  );
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  check(
    "portal Settings is a page, not a window",
    (await page.locator(".settings-page").count()) === 1 &&
      (await page.locator(".os-window").count()) === 0,
  );
  // Local-only error log: an entry lands in userData/logs and Copy log
  // puts it on the clipboard.
  await page.evaluate(() =>
    window.afterword!.logError({
      source: "shell check",
      message: "deliberate test entry",
    }),
  );
  await page.getByRole("button", { name: "Copy log", exact: true }).click();
  await page.getByText("Copied the error log to the clipboard.").waitFor();
  const clip = await app.evaluate(({ clipboard }) => clipboard.readText());
  const logged = await readFile(join(profile, "logs", "afterword.log"), "utf8")
    .catch(() => "");
  check(
    "error log is written under userData/logs and copied by Copy log",
    logged.includes("deliberate test entry") &&
      clip.includes("deliberate test entry"),
  );
  await app.evaluate(({ clipboard }) => clipboard.clear());
  await page
    .getByRole("button", { name: "← Contractor portal", exact: true })
    .click();

  // About & credits shows the release version.
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  check(
    "portal footer shows the release version",
    (await page.getByText(`v${pkg.version}`, { exact: false }).count()) > 0,
  );
  await page.getByRole("button", { name: "About & credits", exact: true }).click();
  check(
    "About & credits shows the release version",
    (await page.getByText(`Version ${pkg.version}`, { exact: false }).count()) ===
      1,
  );
  await page
    .getByRole("button", { name: "← Contractor portal", exact: true })
    .click();

  // New assignment asks first; keeping it changes nothing.
  await page
    .getByRole("button", { name: "New assignment", exact: true })
    .click();
  const askNew = page.getByRole("dialog", { name: "New assignment" });
  await askNew.waitFor();
  check("New assignment asks before replacing a run", await askNew.isVisible());
  await page.keyboard.press("Escape");
  check("Esc closes the confirmation", (await askNew.count()) === 0);

  // Gallery replay is isolated.
  await page.getByRole("button", { name: /^Endings/ }).click();
  await page.getByRole("button", { name: "Remember", exact: true }).click();
  await page.waitForTimeout(300);
  for (let i = 0; i < 40; i++) {
    const back = page.getByRole("button", {
      name: "Back to the gallery",
      exact: true,
    });
    if (await back.count()) {
      await back.click();
      break;
    }
    const next = page.getByRole("button", { name: "Continue →", exact: true });
    if (await next.count()) await next.click();
    else await page.waitForTimeout(500);
  }
  check(
    "replay returns to the gallery",
    (await page
      .getByRole("heading", { name: "What we leave behind." })
      .count()) === 1,
  );
  const live = await page.evaluate(async () => {
    const saves = await window.afterword!.load();
    return (saves.autosave as { state: { chapter: number; ending: unknown } })
      .state;
  });
  check(
    "replay leaves the saved run alone",
    live.chapter === 2 && live.ending === null,
  );
  await page
    .getByRole("button", { name: "← Contractor portal", exact: true })
    .click();

  // Chapter Select confirms and writes its own slot.
  await page
    .getByRole("button", { name: "Chapter Select", exact: true })
    .click();
  await page.getByRole("button", { name: /^3 · / }).click();
  const askChapter = page.getByRole("dialog", { name: "Start chapter" });
  check("Chapter Select asks first", await askChapter.isVisible());
  await askChapter
    .getByRole("button", { name: "Start chapter", exact: true })
    .click();
  // The laptop boots on the way in; the very first boot can't be skipped.
  await page.locator(".boot-sequence").waitFor();
  check(
    "the first boot plays without a skip button",
    (await page
      .getByRole("button", { name: "Skip boot sequence", exact: true })
      .count()) === 0,
  );
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(800);
  check(
    "player's autosave is untouched",
    (await savedChapter(profile, "autosave")) === 2,
  );
  check(
    "Chapter Select run has its own save",
    (await savedChapter(profile, "select")) === 3,
  );

  // Esc while typing keeps the window; Ctrl+F finds the app's own search.
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu")
    .getByRole("button", { name: "Postbox", exact: true })
    .click();
  const postbox = page.locator(".os-window").filter({
    has: page.locator(".titlebar span", { hasText: /^Postbox$/ }),
  });
  await postbox.waitFor();
  // Pressed while the window's code is still arriving: the search box takes
  // focus as soon as it appears, and what is typed meanwhile goes into it.
  const stillOpening = await page.evaluate(
    () => !!document.querySelector(".os-window.active .app-loading"),
  );
  await page.keyboard.press("Control+F");
  await page.keyboard.type("hello");
  const searched = await page
    .waitForFunction(
      () => {
        const el = document.activeElement as HTMLInputElement | null;
        return (
          el?.getAttribute("aria-label") === "Search Postbox" &&
          el.value === "hello"
        );
      },
      undefined,
      { timeout: SLOW_APP_MS + 4000 },
    )
    .then(() => true)
    .catch(() => false);
  const searchCheck = "Ctrl+F focuses the active app's search";
  check(searchCheck, searched);
  if (!searched) console.log(`  ${searchCheck}: ${await focusReport()}`);
  check(
    "Ctrl+F while an app is still opening waits for its search box and keeps what was typed",
    stillOpening && searched,
  );
  await page.keyboard.press("Escape");
  check(
    "Esc while typing keeps the window open",
    (await postbox.count()) === 1,
  );
  await page.locator(".os-window.active .titlebar").click();
  await page.keyboard.press("Escape");
  await postbox.waitFor({ state: "detached", timeout: 4000 }).catch(() => {});
  check(
    "Esc outside a text field closes the window",
    (await postbox.count()) === 0,
  );

  // A window animating out is never active and cannot keep focus. With
  // the chat in front of Postbox and holding focus, minimize the chat and,
  // while it is still animating out, look at the frames and press Ctrl+F.
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu")
    .getByRole("button", { name: "Postbox", exact: true })
    .click();
  await postbox.waitFor();
  const chatFrame = page.locator('.os-window[data-window-id="Chat"]');
  if (!(await chatFrame.count())) {
    await page.locator(".taskbar .task-chat").click();
    await chatFrame.waitFor();
  }
  await page.locator(".taskbar .task-chat").click(); // to the front
  await page.waitForFunction(() =>
    document
      .querySelector('.os-window[data-window-id="Chat"]')
      ?.classList.contains("active"),
  );
  await page.waitForTimeout(400);
  const race = await page.evaluate(async () => {
    const chat = document.querySelector<HTMLElement>(
      '.os-window[data-window-id="Chat"]',
    )!;
    chat.focus();
    (document.querySelector(".taskbar .task-chat") as HTMLElement).click();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const exiting = document.querySelector(
      '.os-window.exiting[data-window-id="Chat"]',
    );
    const actives = [...document.querySelectorAll(".os-window.active")].map(
      (e) => e.getAttribute("data-window-id"),
    );
    const focusIn =
      document.activeElement?.closest(".os-window")?.getAttribute("data-window-id") ??
      "";
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true }),
    );
    return {
      midExit: !!exiting,
      inert: !!exiting?.hasAttribute("inert"),
      actives,
      focusIn,
      search: document.activeElement?.getAttribute("aria-label") ?? "",
    };
  });
  check(
    "a window animating out is not active, takes no focus, and Ctrl+F finds the window in front",
    race.midExit &&
      race.inert &&
      race.actives.length === 1 &&
      race.actives[0] === "Postbox" &&
      race.focusIn === "Postbox" &&
      race.search === "Search Postbox",
  );
  if (!race.midExit || race.actives.length !== 1)
    console.log("window race:", JSON.stringify(race));
  await page.locator(".taskbar .task-chat").click(); // restore the chat
  await chatFrame.waitFor();
  await page.keyboard.press("Escape");
  await postbox
    .locator('.window-controls button[title="Close"]')
    .click()
    .catch(() => {});
  await postbox.waitFor({ state: "detached", timeout: 4000 }).catch(() => {});

  // Back to the portal and in again: the boot plays again, now skippable.
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu")
    .getByRole("button", { name: "Contractor portal", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Continue assignment →", exact: true })
    .click();
  await page.locator(".boot-sequence").waitFor();
  check(
    "every later boot can be skipped",
    (await page
      .getByRole("button", { name: "Skip boot sequence", exact: true })
      .count()) === 1,
  );
  await passBoot(page);
  check(
    "skipping the boot reaches the desktop",
    (await page.locator(".taskbar").count()) === 1,
  );

  // Navigation lock (last: a refused navigation leaves the test driver waiting).
  await page.evaluate(
    (href) => {
      window.location.href = href;
    },
    pathToFileURL(join(process.cwd(), "README.md")).href,
  );
  await page.waitForTimeout(800);
  check("navigation to another file is refused", page.url() === home);
  await page.evaluate(() => {
    window.location.href = "https://example.com/";
  });
  await page.waitForTimeout(800);
  check("navigation to the web is refused", page.url() === home);
  const popup = await page.evaluate(() => window.open("about:blank") === null);
  check("new windows are refused", popup);

  check("no renderer errors", errors.length === 0);
  await app.evaluate(({ app }) => app.exit());
  if (failures.length) {
    console.log("FAILED:", failures.join("; "));
    process.exitCode = 1;
  } else console.log("ALL SHELL CHECKS PASSED");
}

run().catch(async (error) => {
  console.error(error);
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
