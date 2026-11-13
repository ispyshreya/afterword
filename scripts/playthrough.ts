import {
  _electron as electron,
  Page,
  ElectronApplication,
} from "@playwright/test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deductions } from "../src/content/deductions";
import { evidenceById } from "../src/content/evidence";
import { contentById, keyRecordingId } from "../src/content";
import { fileNameOf } from "../src/content/filesystem";
import {
  BACKMASK_FILE,
  BACKMASK_WORDS,
  CONTACTS_DRAFT,
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
  CONTACTS_FIRST_SAVE,
  DARK_PHOTO,
  DARK_WORDS,
  MISNAMED_FILE,
  MISNAMED_RECORDING,
} from "../src/content/recovered";
import { nightOrder } from "../src/content/corkboard";
import { ADJUST_STEP, READ_SETTINGS } from "../src/engine/procedural/darkPhoto";
import { RESET_ACCOUNT, securityQuestions } from "../src/content/accounts";
import { passBoot } from "./boot";
import { endingCutscenes } from "../src/content/cutscenes";
import { shotsFor } from "../src/engine/vfx/cutscene";
import { captureDir } from "./capture-dirs";
import { GHOST_NAME } from "../src/engine/systems/ghost";
import { GHOST_NOTE } from "../src/content/chapters/ch6";
import { CAUGHT_NOTE, watchedItems } from "../src/content/chapters/stealth";
let page: Page, app: ElectronApplication;
// Route screenshots show story content: scratch folder by default, the
// spoiler folder only on the tracked opt-in (see capture-dirs.ts).
const shots = captureDir("routes") + "/";
const errors: string[] = [];
const target = process.env.AFTERWORD_ENDING || "C";
// AFTERWORD_APP_EXE plays a packaged Afterword.exe instead of the built
// sources; AFTERWORD_ROUTE_MINUTES stops cleanly after that much play
// (used for the install check: "play the first five minutes").
const appExe = process.env.AFTERWORD_APP_EXE;
const routeMinutes = Number(process.env.AFTERWORD_ROUTE_MINUTES || 0);
/**
 * Close every window. A window that was just closed stays in the page for
 * its exit animation (class "exiting"); it is never active and can't be
 * closed again, so only windows still open are counted. (Frames still
 * fading out don't matter to the steps that follow: they are never active.)
 */
// A window melting away in the wipe's climax is already leaving.
const OPEN_WINDOW = ".os-window:not(.exiting):not(.melting)";
async function closeAll() {
  while (await page.locator(OPEN_WINDOW).count()) {
    const active = page.locator(
      `${OPEN_WINDOW}.active .window-controls button[title="Close"]`,
    );
    const count = await page.locator(OPEN_WINDOW).count();
    await active.last().click();
    await page.waitForFunction(
      ([sel, n]) => document.querySelectorAll(sel as string).length < (n as number),
      [OPEN_WINDOW, count] as const,
    );
  }
}
async function openApp(name: string) {
  await closeAll();
  if (
    [
      "Processes",
      "Catalog",
      "Close Account",
      "Decryptor",
      "Incident Report",
    ].includes(name)
  ) {
    await page
      .locator(".executor .tools-grid")
      .getByRole("button", {
        name: name === "Processes" ? "Process & Log Viewer" : name,
        exact: true,
      })
      .click();
  } else if (name === "Console Settings") {
    await page.getByTitle("Console settings", { exact: true }).click();
  } else {
    await page.locator(".taskbar .start").click();
    await page
      .locator(".start-menu")
      .getByRole("button", { name, exact: true })
      .click();
  }
  await page.locator(".os-window.active").waitFor();
}
/** Open a program from the Start menu, leaving the open windows open. */
async function openAlso(name: string) {
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu")
    .getByRole("button", { name, exact: true })
    .click();
  await page
    .locator(`.os-window[data-app="${name}"]`)
    .waitFor({ state: "attached" });
}
/** Press a debug-menu button (dev runs only). */
async function debugButton(name: string) {
  const panel = page.locator(".debug-panel");
  if (!(await panel.count())) await page.keyboard.press("Control+Shift+D");
  await panel.getByRole("button", { name, exact: true }).click();
  await panel.getByRole("button", { name: "Close", exact: true }).click();
  await panel.waitFor({ state: "detached" });
}
/**
 * Count what the wipe's climax does on screen from here on: windows that
 * start melting and times the fake crash appears.
 */
async function watchClimax() {
  await page.evaluate(() => {
    const log = { melts: 0, crashes: 0 };
    (window as unknown as { __climax: typeof log }).__climax = log;
    const seen = new Set<Element>();
    let crash: Element | null = null;
    new MutationObserver(() => {
      for (const w of document.querySelectorAll(".os-window.melting"))
        if (!seen.has(w)) {
          seen.add(w);
          log.melts++;
        }
      const now = document.querySelector(".crash-screen");
      if (now && now !== crash) log.crashes++;
      crash = now;
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  });
}
const climaxLog = () =>
  page.evaluate(
    () =>
      (window as unknown as { __climax: { melts: number; crashes: number } })
        .__climax,
  );
/** Pin by right-clicking the item and choosing the shared context-menu entry. */
async function pinFromMenu(target: ReturnType<Page["locator"]>) {
  await target.click({ button: "right" });
  await page
    .locator(".context-menu")
    .getByRole("menuitem", { name: "Pin to Notebook", exact: true })
    .click();
}
/** Pin by dragging the item onto the Notebook taskbar tab. */
async function pinByDrag(target: ReturnType<Page["locator"]>) {
  await target.dragTo(page.locator('.taskbar .pin-drop'));
}
/**
 * Items the supervisor keeps an eye on from Chapter 5: opened while the
 * camera light is on, they lock for a minute (content/chapters/stealth.ts).
 * The route waits for the dark first, as Wren's note says to.
 */
const WATCHED = new Set(watchedItems(7));
async function waitForDark() {
  await page
    .locator(".webcam-led.watching")
    .waitFor({ state: "detached", timeout: 75000 });
}
/**
 * The light can still come on just before a watched item opens (another
 * item opening on the way there brings it on); then the item locks as it
 * opens and frees itself a minute later. The route waits, as a player would.
 */
async function waitOutLock() {
  await page.waitForTimeout(300);
  const lock = page.locator(".os-window.active [data-relocked]");
  if (!(await lock.count())) return;
  console.log("  waited for a lock to lift");
  await lock.waitFor({ state: "detached", timeout: 65000 });
}
let dragged = false;
const pinnedIds = new Set<string>();
async function pin(id: string) {
  const item = evidenceById[id];
  if (pinnedIds.has(id)) return;
  console.log("  card", pinnedIds.size + 1);
  pinnedIds.add(id);
  if (WATCHED.has(id)) await waitForDark();
  await openApp(item.app);
  const window = page.locator(".os-window.active");
  if (item.app === "Chat") {
    if (id === "E_MARCUS_AVATAR") {
      await pinFromMenu(window.locator(".chat-contact .avatar"));
      return;
    }
    await pinFromMenu(
      window
        .locator(".chat-bubble")
        .filter({ hasText: item.body.split("\n")[0] }),
    );
    return;
  }
  if (item.app === "Relay") {
    await window
      .getByLabel("Tag thread", { exact: true })
      .selectOption(target === "A" ? "Sensitive" : "Personal");
    await window
      .getByRole("textbox", { name: "Search Relay" })
      .fill(item.title);
    await pinFromMenu(
      window
        .locator(".relay-message")
        .filter({ hasText: item.body.split("\n")[0] })
        .first(),
    );
    return;
  }
  if (item.app === "Waveline") {
    await window
      .locator(".audio-sidebar")
      .getByRole("button", { name: item.title, exact: true })
      .click();
  } else if (item.app === "Recycle Bin") {
    // The deleted batch is a group in the bin's Details view.
    await window
      .getByRole("group", { name: "View" })
      .getByRole("button", { name: "Details", exact: true })
      .click();
    await window.locator(".bin-group-header.bin-batch").click();
  } else if (item.app === "My Files") {
    if (id === "E_AGEPROG" && !(await window.getByRole("checkbox").isChecked()))
      await window.getByRole("checkbox").check();
    await window
      .getByRole("textbox", { name: "Search files" })
      .fill(item.title);
    // Double-click opens the file in its own viewer window.
    await window
      .locator(".file-icon,.file-row")
      .filter({
        has: page.locator("span").getByText(item.title, { exact: true }),
      })
      .first()
      .dblclick();
  } else if (item.app === "Postbox") {
    await window
      .getByRole("textbox", { name: "Search Postbox" })
      .fill(item.title);
    await window
      .locator(".item")
      .filter({
        has: page.locator("strong").getByText(item.title, { exact: true }),
      })
      .first()
      .click();
  } else if (item.app === "Driftwood") {
    await window
      .getByRole("textbox", { name: "Search browser history" })
      .fill(item.title);
    await window
      .locator(".browser-sidebar button")
      .filter({ hasText: item.title })
      .first()
      .click();
  } else if (item.app === "Processes") {
    // The System Log filters its lines as the player types.
    await window.getByRole("button", { name: "System Log", exact: true }).click();
    const logFilter = window.getByRole("textbox", { name: "Filter system log" });
    await logFilter.fill("boot");
    const lines = (await window.locator(".log-lines").innerText())
      .split("\n")
      .filter(Boolean);
    if (!lines.length || lines.some((l) => !l.toLowerCase().includes("boot")))
      throw new Error("System Log filter did not narrow the lines");
    await logFilter.fill("");
    await window.getByRole("button", { name: "Processes", exact: true }).click();
    if (id === "E_AFTERGLOW_NET")
      await window
        .getByRole("button", { name: "Network", exact: true })
        .click();
    await window
      .locator(".process-row")
      .filter({ hasText: "afterglow_svc" })
      .click();
  } else if (item.app === "Hearth Home") {
    if (item.folder === "Saved Frames") {
      await window
        .getByRole("button", { name: /Doorbell Cam/ })
        .first()
        .click();
      await window
        .getByRole("button", { name: item.title, exact: true })
        .click();
    } else {
      if (item.folder === "Lights")
        await window
          .getByRole("button", { name: /Living Room Lights/ })
          .click();
      await window
        .locator(".log-entry")
        .filter({ hasText: item.body.split("\n")[0] })
        .click();
    }
  } else if (item.app === "Snapshots") {
    await window
      .getByRole("textbox", { name: "Search photographs" })
      .fill(item.title);
    await window.locator(".photo-open").first().click();
  } else if (item.app === "Calendar") {
    await window.getByRole("checkbox").check();
    await window
      .locator(".calendar-grid")
      .getByRole("button", { name: item.title, exact: true })
      .click();
  } else if (item.app === "Pulse") {
    await window
      .getByLabel("Health day", { exact: true })
      .fill(id === "E_SLEEP_DEC14" ? "2025-12-14" : "2026-02-07");
  } else if (item.app === "MedDrop") {
    await window
      .getByRole("button", { name: "View order details", exact: true })
      .click();
  } else if (item.app === "Notes") {
    await window
      .locator(".notes-sidebar")
      .getByRole("button", { name: item.title, exact: true })
      .click();
  } else if (item.app === "Console Settings") {
    await window.locator(".item").filter({ hasText: item.title }).click();
  }
  if (WATCHED.has(id)) await waitOutLock();
  // A file opened from My Files is now the active window.
  const reader = page.locator(".os-window.active .reader").filter({
    has: page.getByRole("heading", { name: item.title, exact: true }),
  });
  // Exercise both pinning gestures: the first document goes by drag.
  if (!dragged) {
    dragged = true;
    await pinByDrag(reader.locator(".reader-top"));
  } else await pinFromMenu(reader);
}
/** Play an episode from a point just before its timed chat line. */
async function playEpisodeFrom(id: string, seconds: number) {
  await openApp("Waveline");
  const window = page.locator(".os-window.active");
  await window
    .locator(".audio-sidebar")
    .getByRole("button", { name: contentById[id].title, exact: true })
    .click();
  await window
    .getByLabel("Audio position", { exact: true })
    .fill(String(seconds));
  await window.getByRole("button", { name: /Play/ }).click();
  await page.waitForTimeout(1500);
  await window.getByRole("button", { name: /Pause/ }).click();
}
async function attach(title: string) {
  await page.getByRole("button", { name: "Attach…", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Attach files" })
    .getByLabel(title, { exact: true })
    .check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
}
let slotDragged = false;
async function solve(id: string) {
  const d = deductions.find((d) => d.id === id)!;
  await openApp("Notebook");
  const pageEl = page.locator(`.deduction-page[data-deduction="${id}"]`);
  await pageEl.waitFor();
  for (let i = 0; i < d.slots.length; i++) {
    const slot = d.slots[i],
      label = `${id} answer ${i + 1}`;
    if (slot.type === "word") {
      await page.getByLabel(label, { exact: true }).selectOption(slot.answer);
      continue;
    }
    const blank = page.getByRole("button", { name: label, exact: true });
    const card = page.locator(`.card-tray [data-card="${slot.answer}"]`);
    await card.waitFor({ state: "attached" });
    if (!slotDragged) {
      // Mouse path: drag the card from the tray into the blank.
      slotDragged = true;
      await card.dragTo(blank);
    } else {
      // Keyboard path: focus the blank, press Enter, choose the card.
      await blank.focus();
      await page.keyboard.press("Enter");
      await page.locator(`.slot-picker [data-card="${slot.answer}"]`).click();
    }
    await blank.filter({ hasText: evidenceById[slot.answer].title }).waitFor();
  }
  await pageEl
    .getByRole("button", { name: "Solve deduction", exact: true })
    .click();
  console.log("SOLVED", id);
  if (["D4.2", "D6.3"].includes(id))
    await page.locator(".story-piece").waitFor({ state: "hidden" });
}

/**
 * The misnamed recording (Chapter 2): find it in My Files, open it (it
 * reads as noise), rename it with an audio ending, then open it again: it
 * plays in Waveline.
 */
async function renameRecording() {
  const wrong = fileNameOf(contentById[MISNAMED_FILE]),
    right = fileNameOf(contentById[MISNAMED_RECORDING]);
  await openApp("My Files");
  const explorer = page.locator(".os-window.active .explorer");
  await explorer
    .getByRole("textbox", { name: "Search files", exact: true })
    .fill(wrong.replace(/\.[a-z0-9]+$/i, ""));
  const row = explorer.locator(".file-pane button", { hasText: wrong });
  await row.dblclick();
  await page.locator(".os-window.active .file-viewer").waitFor();
  await page.keyboard.press("Escape");
  await closeAll();
  await openApp("My Files");
  const again = page.locator(".os-window.active .explorer");
  await again
    .getByRole("textbox", { name: "Search files", exact: true })
    .fill(wrong.replace(/\.[a-z0-9]+$/i, ""));
  await again.locator(".file-pane button", { hasText: wrong }).click({
    button: "right",
  });
  await page
    .locator(".context-menu")
    .getByRole("menuitem", { name: "Rename", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Rename" });
  await dialog.getByLabel("New name", { exact: true }).fill(right);
  await dialog.getByRole("button", { name: "Rename", exact: true }).click();
  await again.locator(".file-pane button", { hasText: right }).dblclick();
  await page
    .locator(".os-window.active .audio-sidebar button.selected")
    .waitFor();
  console.log("PUZZLE renamed recording plays");
}

/**
 * The account with no saved login (Chapter 1): open its reset in Close
 * Account, answer with one answer wrong (it says which don't match), then
 * with every answer typed loosely (other case, a leading "the", a full
 * stop); the export opens and the account closes like the others.
 */
async function resetAccount() {
  await openApp("Close Account");
  const row = page.locator(`[data-account-reset="${RESET_ACCOUNT}"]`);
  await row.getByRole("button", { name: "Reset password", exact: true }).click();
  const form = page.getByRole("form", { name: `Reset ${RESET_ACCOUNT} password` });
  const loose = (a: string) => `The ${a.toUpperCase()}.`;
  for (const [i, q] of securityQuestions.entries())
    await form
      .getByLabel(q.question, { exact: true })
      .fill(i === 0 ? "nobody" : loose(q.accepts[0]));
  await form.getByRole("button", { name: "Check answers", exact: true }).click();
  await form.getByText("Doesn’t match", { exact: true }).waitFor();
  const first = securityQuestions[0];
  await form.getByLabel(first.question, { exact: true }).fill(loose(first.accepts[0]));
  await form.getByRole("button", { name: "Check answers", exact: true }).click();
  await page.locator(".reset-export .reader").waitFor();
  for (const name of [
    "Begin closure",
    "Confirm account holder",
    "Confirm family request",
  ])
    await row.getByRole("button", { name, exact: true }).click();
  await row.getByRole("button", { name: "✓ Closed", exact: true }).waitFor();
  await openApp("Notebook");
  await page
    .locator('[data-puzzle="ch1.accountReset"][data-puzzle-state="answered"]')
    .waitFor();
  console.log("PUZZLE account reset");
}

/**
 * The flipped memo (Chapter 3): it is marked new in Waveline; its
 * transcript is nonsense until Reverse and half speed are both set; then it
 * reads as words and plays as speech.
 */
async function hearFlippedMemo() {
  await openApp("Waveline");
  const waveline = page.locator(".os-window.active .audio-app");
  const entry = waveline.locator(".audio-sidebar button", {
    hasText: contentById[BACKMASK_FILE].title,
  });
  await entry.click();
  const words = contentById[BACKMASK_WORDS].title;
  await waveline.getByRole("button", { name: "Reverse", exact: true }).click();
  if (await waveline.locator(".reader h1", { hasText: words }).count())
    throw new Error("The memo read as words with Reverse alone");
  await waveline.getByRole("button", { name: "0.5×", exact: true }).click();
  await waveline.locator(".reader h1", { hasText: words }).waitFor();
  await waveline.getByRole("button", { name: "▷ Play", exact: true }).click();
  await waveline.locator('.live-transcript[data-heard="speech"]').waitFor();
  await waveline.getByRole("button", { name: "Ⅱ Pause", exact: true }).click();
  console.log("PUZZLE flipped memo heard");
}

/**
 * The night strip (Chapter 4): tie the whole string backwards with the
 * keyboard (it says how many strings run forward, never which), take it
 * down, then tie the first string by dragging and the rest with Enter.
 */
async function stringTheNight() {
  await openApp("Corkboard");
  const strip = page.locator(".os-window.active .night-strip");
  await strip.waitFor();
  const card = (id: string) => strip.locator(`[data-night="${id}"]`);
  const status = strip.locator(".night-status");
  for (const id of [...nightOrder].reverse()) {
    await card(id).focus();
    await page.keyboard.press("Enter");
  }
  await status.filter({ hasText: "strings run forward" }).waitFor();
  if (await strip.locator(".night-time").count())
    throw new Error("The cards showed their times before the night was in order");
  await strip
    .getByRole("button", { name: "Take the string down", exact: true })
    .click();
  await status.filter({ hasText: "No string tied yet." }).waitFor();
  // Drag from the first card to the second.
  await card(nightOrder[0]).scrollIntoViewIfNeeded();
  const a = (await card(nightOrder[0]).boundingBox())!;
  const b = (await card(nightOrder[1]).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await status.filter({ hasText: "2 of" }).waitFor();
  for (const id of nightOrder.slice(2)) {
    await card(id).focus();
    await page.keyboard.press("Enter");
  }
  await status.filter({ hasText: "In order." }).waitFor();
  await strip.locator(".night-time").first().waitFor();
  await openApp("Notebook");
  await page
    .locator('[data-puzzle="ch4.nightString"][data-puzzle-state="answered"]')
    .waitFor();
  console.log("PUZZLE night strung in order");
}

/**
 * The dark photo (Chapter 4): marked new in Snapshots; with the keyboard,
 * brightness alone does not make its writing readable; contrast on top
 * does, and the words appear under it.
 */
async function adjustDarkPhoto() {
  await openApp("Snapshots");
  const snaps = page.locator(".os-window.active");
  const tile = snaps.locator(".photo-open", {
    hasText: contentById[DARK_PHOTO].body,
  });
  if ((await tile.getAttribute("data-new")) !== "true")
    throw new Error("The dark photo arrived without its new-item mark");
  await tile.click();
  await snaps.getByRole("button", { name: "Adjust", exact: true }).click();
  const words = snaps.locator(".reader h1", {
    hasText: contentById[DARK_WORDS].title,
  });
  const brightness = snaps.getByRole("slider", { name: "Brightness" });
  await brightness.focus();
  for (let i = 0; i < READ_SETTINGS.brightness / ADJUST_STEP; i++)
    await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  if (await words.count())
    throw new Error("The dark photo read with brightness alone");
  const contrast = snaps.getByRole("slider", { name: "Contrast" });
  await contrast.focus();
  for (let i = 0; i < READ_SETTINGS.contrast / ADJUST_STEP; i++)
    await page.keyboard.press("ArrowRight");
  await words.waitFor();
  await page.screenshot({ path: shots + "dark-photo-" + target + ".png" });
  await openApp("Notebook");
  await page
    .locator('[data-puzzle="ch4.darkPhoto"][data-puzzle-state="answered"]')
    .waitFor();
  console.log("PUZZLE dark photo read");
}

/** Open something in an app until the camera light comes on. */
async function openUntilWatched(app: string, item: string) {
  for (let tries = 0; tries < 40; tries++) {
    await openApp(app);
    await page.locator(`.os-window.active ${item}`).first().click();
    try {
      await page
        .locator(".webcam-led.watching")
        .waitFor({ timeout: 2500 });
      await page.locator(".tray-aftie[data-watched]").waitFor();
      return;
    } catch {
      await page.waitForTimeout(1000);
    }
  }
  throw new Error(`the light never came on for ${app}`);
}

/** The watched desktop (Chapter 3): two looks, a rest between. */
async function beWatched() {
  await openUntilWatched("Snapshots", ".photo-grid .photo-open");
  await page
    .locator(".webcam-led.watching")
    .waitFor({ state: "detached", timeout: 30000 });
  await page.locator(".tray-aftie:not([data-watched])").waitFor();
  await openUntilWatched("Notes", ".notes-sidebar > button");
  await openApp("Notebook");
  await page.locator('.professor-hint[data-hint="ch3.watch"]').waitFor({
    state: "detached",
  });
  console.log("PUZZLE watched twice, noticed");
}

/**
 * Being seen (Chapter 5, E0 route): bring the camera light on, then open a
 * page the supervisor keeps an eye on. It locks with a countdown, he asks a
 * question, the Notebook writes a line; a minute later it opens by itself.
 */
async function beSeen() {
  const title = contentById.web_team.title;
  await openUntilWatched("Snapshots", ".photo-grid .photo-open");
  await page.waitForTimeout(2500);
  await openApp("Driftwood");
  const window = page.locator(".os-window.active");
  await window
    .getByRole("textbox", { name: "Search browser history" })
    .fill(title);
  await window
    .locator(".browser-sidebar button")
    .filter({ hasText: title })
    .first()
    .click();
  await window.locator("[data-relocked]").waitFor();
  console.log("STEALTH seen: item locked");
  await page.screenshot({ path: shots + "relocked-" + target + ".png" });
  await window.locator("[data-relocked]").waitFor({
    state: "detached",
    timeout: 65000,
  });
  await window
    .locator(".reader")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    .waitFor();
  console.log("STEALTH lock lifted");
  await openApp("Notebook");
  await page.locator(".notebook").getByText(CAUGHT_NOTE).waitFor();
}

/** The closed note (Chapter 5): set the laptop clock back, then open it. */
async function openClosedNote() {
  await openApp("Notes");
  await page.locator(".os-window.active .closed-note").click();
  await page.locator("[data-closed-note]").waitFor();
  await closeAll();
  await page.locator(".tray-clock").click();
  const panel = page.getByRole("dialog", { name: "Date and time" });
  await panel
    .getByRole("checkbox", { name: "Set time automatically", exact: true })
    .uncheck();
  await panel.getByLabel("Date", { exact: true }).fill("2026-01-15");
  await panel.getByRole("button", { name: "Apply", exact: true }).click();
  await panel.getByRole("button", { name: "Close", exact: true }).click();
  await openApp("Notes");
  await page.locator(".os-window.active .closed-note").click();
  await page
    .locator(".os-window.active .closed-note")
    .waitFor({ state: "detached" });
  await page.locator(".os-window.active .reading-pane .reader").waitFor();
  // Back to the automatic clock: the note stays open.
  await closeAll();
  await page.locator(".tray-clock").click();
  await panel
    .getByRole("checkbox", { name: "Set time automatically", exact: true })
    .check();
  await panel.getByRole("button", { name: "Close", exact: true }).click();
  console.log("PUZZLE closed note opened");
}

/** The desktop's icon for the Chapter 5 document. */
const contactsIcon = () => page.locator(`[data-desktop-file="${CONTACTS_FILE}"]`);
/** Open the document's Properties from its desktop icon, on a tab. */
async function contactsProperties(tab: "General" | "Previous versions") {
  await closeAll();
  await contactsIcon().click({ button: "right" });
  await page
    .locator(".context-menu")
    .getByRole("menuitem", { name: "Properties", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Properties" });
  await dialog.getByRole("tab", { name: tab, exact: true }).click();
  return dialog;
}

/**
 * The previous-versions puzzle (Chapter 5): the document arrives on the
 * desktop marked new; opening it meets the puzzle. Its Properties list
 * two earlier saves; the older one opens read-only and changes nothing;
 * the evening save opens, answers the Notebook question and pins from the
 * tab.
 */
async function previousVersions() {
  await closeAll();
  if ((await contactsIcon().getAttribute("data-new")) !== "true")
    throw new Error("The desktop document arrived without its new-item mark");
  await contactsIcon().dblclick();
  await page.locator(".os-window.active .reader").waitFor();
  await openApp("Notebook");
  await page
    .locator('[data-puzzle="ch5.previousVersions"][data-puzzle-state="open"]')
    .waitFor();
  const dialog = await contactsProperties("Previous versions");
  const row = (id: string) => dialog.locator(`[data-version="${id}"]`);
  await row(CONTACTS_FIRST_SAVE).click();
  await dialog.getByRole("button", { name: "Open", exact: true }).click();
  await dialog.locator(".version-text").waitFor();
  await dialog.getByRole("button", { name: "Back to versions", exact: true }).click();
  // The draft opens with the keyboard: select, then Enter.
  await row(CONTACTS_DRAFT_SAVE).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await dialog
    .locator(".version-text")
    .filter({
      hasText: contentById[CONTACTS_DRAFT].body.split("\n").at(-1)!,
    })
    .waitFor();
  await dialog.getByRole("button", { name: "Pin this version", exact: true }).click();
  await dialog.getByRole("button", { name: "Unpin this version", exact: true }).waitFor();
  await page.screenshot({ path: shots + "previous-versions-" + target + ".png" });
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await openApp("Notebook");
  await page
    .locator('[data-puzzle="ch5.previousVersions"][data-puzzle-state="answered"]')
    .waitFor();
  console.log("PUZZLE previous version opened");
}

/**
 * The ghost cursor (Chapter 6): some time after the lockdown a second
 * cursor renames the desktop document and drags it into the bin while the
 * player watches. The route waits for it to finish, then brings the file
 * back from the Recycle Bin (the console's Recovery tool is locked by
 * then) and its name back from Previous versions.
 */
async function ghostAndRecover() {
  await closeAll();
  await page.locator(".ghost-cursor").waitFor({ timeout: 90000 });
  console.log("SET PIECE ghost cursor");
  await page.locator(".ghost-layer").waitFor({ state: "detached", timeout: 30000 });
  if (await contactsIcon().count())
    throw new Error("The ghost cursor left the document on the desktop");
  await openApp("Notebook");
  await page.locator(".notebook").getByText(GHOST_NOTE).waitFor();
  await openApp("Recycle Bin");
  const bin = page.locator(".os-window.active .recycle-bin");
  await bin.locator(`[data-bin-id="${CONTACTS_FILE}"]`).click();
  await bin.getByRole("button", { name: "Restore", exact: true }).click();
  await closeAll();
  await contactsIcon().filter({ hasText: GHOST_NAME }).waitFor();
  const dialog = await contactsProperties("Previous versions");
  await dialog.locator('[data-version="rename"]').click();
  await dialog.getByRole("button", { name: "Restore", exact: true }).click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await contactsIcon()
    .filter({ hasText: fileNameOf(contentById[CONTACTS_FILE]) })
    .waitFor();
  console.log("SET PIECE ghost cursor recovered");
}

async function finishRoute() {
  if (process.env.AFTERWORD_STOP_CHAPTER) return;
  if (target === "E0") {
    await openApp("Incident Report");
    await page
      .getByLabel("Person of interest", { exact: true })
      .selectOption("Tess Albright");
    await page.locator(".report-evidence input").first().check();
    await page
      .getByRole("button", { name: "Submit report", exact: true })
      .click();
  } else {
    if (target === "C") {
      await openApp("Waveline");
      await page
        .locator(".audio-sidebar")
        .getByRole("button", { name: "lowtide_outro.wav", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Spectrogram", exact: true })
        .click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: shots + "spectrogram-playtest.png" });
      // Hearth Home: one fast drag across the whole timeline.
      await openApp("Hearth Home");
      await page
        .getByLabel("Smart home timeline", { exact: true })
        .fill("2000");
      await page.screenshot({ path: shots + "hearth-scrubbed.png" });
      // Pulse: the final night replays, then the title bar greys.
      await openApp("Pulse");
      await page
        .getByRole("button", { name: "Replay last ten minutes · 60×" })
        .click();
      await page.waitForTimeout(5000);
      await page.screenshot({ path: shots + "pulse-replaying.png" });
      await page.locator(".os-window.title-grey").waitFor({ timeout: 15000 });
      await page.screenshot({ path: shots + "pulse-grey.png" });
    }
    await openApp("TIDEPOOL");
    await page
      .getByLabel("TIDEPOOL password", { exact: true })
      .fill("REYES17LANTERN749");
    await page
      .getByRole("button", { name: "Mount volume", exact: true })
      .click();
    if (target === "D") {
      await closeAll();
      for (let i = 0; i < 5; i++) await page.locator(".mascot-button").click();
      await page
        .getByRole("button", {
          name: "End Process · afterglow_svc.exe",
          exact: true,
        })
        .click();
      console.log("SIDE STEP 4");
    }
    await openApp("My Files");
    await page.getByRole("textbox", { name: "Search files" }).fill("hi.mp4");
    // Double-clicking the video plays it in Reel.
    await page
      .locator(".file-icon")
      .filter({ has: page.locator("span").getByText("hi.mp4", { exact: true }) })
      .dblclick();
    await page
      .getByRole("button", { name: "Finish video", exact: true })
      .click();
    await closeAll();
    await page.locator(".wipe-bar").waitFor();
    // The wipe's climax (dev runs, where the debug menu forwards time): each
    // route acts while a window of a wiped app melts away behind the one it
    // works in. Ending A lets the timer run out into the crash and reboot;
    // the tip route's wipe also completes, through the same crash.
    const climax = !appExe;
    if (climax) {
      await watchClimax();
      for (let i = 0; i < (target === "A" ? 3 : 2); i++)
        await debugButton("+90 s");
      await page
        .locator('.stage[data-climax="melt"], .stage[data-climax="collapse"]')
        .waitFor();
    }
    // The route's window, then (climax) a wiped app's window on top of it,
    // which melts away and hands focus back while the route acts.
    const actIn = async (name: string) => {
      await openApp(name);
      if (!climax) return;
      await openAlso("Notes");
      // It melts within a tick of opening; focus comes back to the route's
      // window, which the route then uses.
      await page
        .locator('.os-window[data-app="Notes"]')
        .waitFor({ state: "detached" });
      await page.locator(`.os-window.active[data-app="${name}"]`).waitFor();
    };
    if (target === "A") {
      const handover = page.getByRole("button", {
        name: "Submit recovered materials to Trust & Safety",
        exact: true,
      });
      if (climax) {
        await openApp("Notes");
        await page
          .locator('.os-window[data-app="Notes"]')
          .waitFor({ state: "detached" });
        // The hand-over is still there to press in the last stage.
        if (!(await handover.isEnabled()))
          throw new Error("The hand-over button is not usable in the climax");
        await debugButton("Skip timers");
        await page.locator(".crash-screen").waitFor();
        console.log("CLIMAX CRASH");
      } else await handover.click();
    } else if (target === "B") {
      await actIn("Driftwood");
      await page
        .getByRole("textbox", { name: "Cached website address" })
        .fill("portlandtribune.com/tips");
      await page
        .getByRole("textbox", { name: "Cached website address" })
        .press("Enter");
      await attach(contentById.dossier.title);
      await page
        .getByRole("button", { name: "Submit to the newsroom →", exact: true })
        .click();
      if (climax) {
        await page.locator(".crash-screen").waitFor();
        console.log("CLIMAX CRASH");
      }
    } else {
      await actIn("Postbox");
      await page
        .locator(".app-toolbar")
        .getByRole("button", { name: "Drafts", exact: true })
        .click();
      await page
        .locator(".item")
        .filter({
          has: page
            .locator("strong")
            .getByText(evidenceById.E_OWEN_DRAFT.title, { exact: true }),
        })
        .click();
      await page.getByRole("button", { name: "Send", exact: true }).click();
      await page
        .getByText("he needs to hear her. attach the recording.", {
          exact: true,
        })
        .waitFor();
      await attach(contentById[keyRecordingId].title);
      await page.getByRole("button", { name: "Send", exact: true }).click();
    }
  }
  await page.waitForFunction(async (id) => {
    const saves = await window.afterword!.load();
    return (
      (saves.autosave as { state?: { ending?: string } })?.state?.ending === id
    );
  }, target);
  console.log("ENDING REACHED", target);
  // Record every cutscene shot, episode line and closing light the epilogue
  // shows (as a string, so the bundler adds no helpers the page lacks).
  await page.evaluate(`(() => {
    const log = (window.__cutscene = { shots: [], lines: [], finalLight: false, captionsMissing: 0 });
    const look = () => {
      const fig = document.querySelector(".cutscene");
      const shot = fig && fig.getAttribute("data-shot");
      if (shot && log.shots[log.shots.length - 1] !== shot) {
        log.shots.push(shot);
        const cap = document.querySelector(".cutscene-screen .cutscene-caption");
        if (!cap || !cap.textContent.trim()) log.captionsMissing++;
      }
      const stage = document.querySelector(".episode-stage");
      const line = stage && stage.getAttribute("data-line");
      if (line !== null && line !== undefined && log.lines[log.lines.length - 1] !== line) {
        log.lines.push(line);
        if (!stage.querySelector(".cutscene-canvas") || !stage.querySelector(".cutscene-caption b")) log.captionsMissing++;
      }
      if (document.querySelector('[data-step="done"]') && document.querySelector(".webcam-led.on.held[data-final]"))
        log.finalLight = true;
    };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-shot", "data-line", "data-step"] });
    look();
  })()`);
  const runFlags = await page.evaluate(async () => {
    const saves = await window.afterword!.load();
    return (saves.autosave as { state?: { flags?: string[] } })?.state?.flags ?? [];
  });
  if (!appExe && target !== "E0") {
    // The climax ran around the route's actions, and nothing of it is left
    // behind (the crash count is checked once the epilogue is up).
    const log = await climaxLog();
    if (log.melts < 1) throw new Error("No window melted in the climax");
    if (
      await page
        .locator(".os-window.melting, .climax-tint, .climax-flights")
        .count()
    )
      throw new Error("Climax layers were left on screen after the ending");
  }
  await page.waitForFunction(
    () => document.querySelector(".ending-screen,.ending-finale") !== null,
  );
  if (!appExe && target !== "E0") {
    // A completed wipe crashes exactly once before its epilogue; a stopped
    // one never does. Nothing of the crash is left on the epilogue.
    const log = await climaxLog();
    const crashes = target === "A" || target === "B" ? 1 : 0;
    if (log.crashes !== crashes)
      throw new Error(`The crash screen showed ${log.crashes} times`);
    if (await page.locator(".crash-screen").count())
      throw new Error("The crash screen was left over the epilogue");
    console.log("CLIMAX VERIFIED", target, log.melts, log.crashes);
  }
  const expected = {
    E0: "Closed",
    A: "Gentle Goodbye",
    B: "Dead Air",
    C: "Low Tide",
    D: "Afterword",
  }[target];
  if (target === "C" || target === "D")
    await page
      .getByRole("button", { name: "Continue to epilogue →", exact: true })
      .click();
  if (target === "A") await page.waitForTimeout(1100);
  await page
    .locator(".ending-screen h1")
    .filter({ hasText: expected! })
    .waitFor();
  // The epilogue advances on its own clock while this loop clicks through it.
  // "Continue →" is rebuilt on every step and is absent on wordless steps
  // (blackout, dawn, title card), so a click aimed at the button that existed
  // a moment ago must not wait for it to come back: each attempt is short and
  // the loop re-checks the screen instead.
  let finished = false;
  for (let i = 0; i < 60 && !finished; i++) {
    const done = page.getByRole("button", {
      name:
        target === "E0" ? "Return to Chapter 5" : "Return to contractor portal",
      exact: true,
    });
    if (await done.count()) {
      if (target === "E0") {
        await done.click();
        await openApp("Notebook");
        await page
          .getByRole("heading", { name: "Too late", exact: true })
          .waitFor();
        console.log("CHECKPOINT RESTORED");
      }
      finished = true;
      break;
    }
    const next = page.getByRole("button", { name: "Continue →", exact: true });
    if (await next.count())
      await next.click({ timeout: 1500 }).catch(() => undefined);
    else await page.waitForTimeout(1000);
  }
  if (!finished) throw new Error("The epilogue never reached its last screen");
  // The cutscene played every shot this run earned, in order, captioned.
  const log = (await page.evaluate("window.__cutscene")) as {
    shots: string[];
    lines: string[];
    finalLight: boolean;
    captionsMissing: number;
  };
  const expectedShots = shotsFor(endingCutscenes[target as keyof typeof endingCutscenes], runFlags).map((s) => s.id);
  if (log.shots.join() !== expectedShots.join())
    throw new Error(`Cutscene shots ${log.shots.join()} != ${expectedShots.join()}`);
  if (log.captionsMissing) throw new Error(`${log.captionsMissing} cutscene beats without a caption`);
  if ((target === "C" || target === "D") && !log.lines.length)
    throw new Error("The episode's speaker never appeared");
  if (target === "A" && !log.finalLight)
    throw new Error("The ending did not close on the camera light");
  console.log("CUTSCENE VERIFIED", target, log.shots.length, log.lines.length);
  console.log("EPILOGUE VERIFIED", target);
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  await mkdir(shots, { recursive: true });
  const profile = await mkdtemp(join(tmpdir(), "afterword-playtest-"));
  const started = Date.now();
  app = await electron.launch({
    ...(appExe ? { executablePath: appExe, args: [] } : { args: ["."] }),
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  page = await app.firstWindow();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Autofocus"))
      errors.push(m.text());
  });
  await page
    .getByRole("button", { name: "New assignment", exact: true })
    .click();
  await page.getByRole("button", { name: "I’m ready →", exact: true }).click();
  await passBoot(page);
  await openApp("Settings");
  await page
    .getByRole("checkbox", { name: "Reduce motion", exact: true })
    .check();
  await page
    .getByRole("checkbox", {
      name: "Reduce flashing & glitch effects",
      exact: true,
    })
    .check();
  await openApp("Catalog");
  await page
    .locator(".catalog-row")
    .filter({ hasText: "Desktop" })
    .getByRole("button", { name: "Mark Reviewed", exact: true })
    .click();
  await openApp("Close Account");
  const row = page.locator(".catalog-row").filter({ hasText: "Streamly" });
  for (const name of [
    "Begin closure",
    "Confirm account holder",
    "Confirm family request",
  ])
    await row.getByRole("button", { name, exact: true }).click();
  await openApp("Snapshots");
  for (let i = 0; i < 5; i++)
    await page.locator(".photo-grid .polaroid footer button").nth(i).click();
  // Keeping the fifth photograph also brings Marcus's aside, which the
  // prologue needs before it can end.
  await page.waitForTimeout(1200);
  console.log("PROLOGUE COMPLETE");
  await openApp("Lockbox");
  await page.getByLabel("Lockbox password", { exact: true }).fill("01192024");
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await closeAll();
  // The Recovery tile opens the Recycle Bin with restore enabled.
  await page
    .locator(".executor .tools-grid")
    .getByRole("button", { name: "Recovery", exact: true })
    .click();
  const bin = page.locator(".os-window.active .recycle-bin");
  await bin.waitFor();
  if (target === "D") {
    await bin
      .getByRole("textbox", { name: "Search files" })
      .fill("0388_scratch.txt");
    await bin.locator(".file-icon").first().click();
    await bin.getByRole("button", { name: "Restore", exact: true }).click();
    await bin.getByRole("textbox", { name: "Search files" }).fill("");
    console.log("SIDE STEP 1");
  }
  await bin.getByRole("button", { name: "Restore All", exact: true }).click();
  await bin.locator(".file-summary").getByText(/\b[89] restored/).waitFor();
  let timeUp = false;
  for (const d of deductions) {
    if (routeMinutes && Date.now() - started > routeMinutes * 60000) {
      timeUp = true;
      break;
    }
    // Each chapter's desktop puzzle comes before its first page.
    if (deductions.find((x) => x.chapter === d.chapter) === d) {
      if (d.chapter === 1) await resetAccount();
      if (d.chapter === 2) await renameRecording();
      if (d.chapter === 3) {
        await beWatched();
        await hearFlippedMemo();
      }
      if (d.chapter === 4) await stringTheNight();
      if (d.chapter === 5) {
        await previousVersions();
        await openClosedNote();
        if (target === "E0") await beSeen();
      }
    }
    // The second Chapter 4 puzzle comes mid-chapter, before its last page.
    if (d.id === "D4.2") await adjustDarkPhoto();
    if (target === "E0" && d.id === "D5.1") break;
    if (d.id === "D2.1") await playEpisodeFrom("episode2", 74);
    // The lockdown came with the first page's cards; the second cursor
    // comes before the second page.
    if (d.id === "D6.2") await ghostAndRecover();
    if (target === "D" && d.id === "D3.1") {
      await openApp("Tally");
      await page.getByTitle("Cell comment", { exact: true }).click();
      console.log("SIDE STEP 2");
    }
    if (target === "D" && d.id === "D6.1") {
      await pin("E_PRIYA_NOTES");
      console.log("SIDE STEP 3");
    }
    if (
      process.env.AFTERWORD_STOP_CHAPTER &&
      d.chapter > Number(process.env.AFTERWORD_STOP_CHAPTER)
    )
      break;
    if (d.id === "D5.2") {
      await openApp("Decryptor");
      await page
        .getByLabel("Decryptor password", { exact: true })
        .fill("WharfRow2009");
      await page.getByRole("button", { name: "Unlock", exact: true }).click();
    }
    for (const slot of d.slots)
      if (slot.type === "card") await pin(slot.answer);
    await solve(d.id);
  }
  if (timeUp)
    console.log(
      `TIME LIMIT: played ${((Date.now() - started) / 60000).toFixed(1)} minutes`,
    );
  else await finishRoute();
  await page.screenshot({ path: shots + "playthrough-" + target + ".png" });
  const reports = captureDir("build");
  await mkdir(reports, { recursive: true });
  await writeFile(
    join(reports, "playthrough-report-" + target + ".json"),
    JSON.stringify({ ending: target, profile, errors }, null, 2),
  );
  console.log("Renderer errors:", errors);
  await app.evaluate(({ app }) => app.exit());
  if (errors.length) process.exitCode = 1;
}
run().catch(async (error) => {
  console.error(error);
  if (page)
    await page
      .screenshot({ path: shots + "playthrough-failure.png" })
      .catch(() => {});
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
