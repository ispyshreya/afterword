// Live check of the window manager and first desktop in the built Electron
// app (roadmap 2.1 and 3.4). A dragged and resized window must keep its
// geometry through minimize/restore, maximize/restore and other windows
// closing; resizing stops at 360x240; the 13th window evicts one with a
// toast; new windows never stack on another; desktop icons never overlap and
// the Case File opens clear of them; dragging with eight windows open stays
// at 55+ fps. Also saves Chapter 0 desktop screenshots
// at 1280x720 and 2560x1440. Run after `npm run build`:
//   npm run test:windows
import {
  _electron as electron,
  ElectronApplication,
  Page,
} from "@playwright/test";
import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { passBoot } from "./boot";
import { captureDir } from "./capture-dirs";

let app: ElectronApplication | undefined;
let page: Page;
const failures: string[] = [];
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok || !detail ? "" : " " + detail}`);
  if (!ok) failures.push(name);
}
type Rect = { x: number; y: number; w: number; h: number };
const same = (a: Rect | null, b: Rect | null) =>
  !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const fmt = (r: Rect | null) => JSON.stringify(r);

/** A window's logical (stage) geometry, read from its committed style. */
async function rect(id: string): Promise<Rect | null> {
  return page.evaluate((id) => {
    const el = document.querySelector<HTMLElement>(
      `.os-window[data-window-id="${id}"]`,
    );
    if (!el) return null;
    return {
      x: Math.round(parseFloat(el.style.left)),
      y: Math.round(parseFloat(el.style.top)),
      w: Math.round(parseFloat(el.style.width)),
      h: Math.round(parseFloat(el.style.height)),
    };
  }, id);
}
const win = (id: string) => page.locator(`.os-window[data-window-id="${id}"]`);
async function settle() {
  await page.waitForTimeout(450);
}
async function openFromStart(name: string) {
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu")
    .getByRole("button", { name, exact: true })
    .click();
  await win(name).waitFor();
  await settle();
}
/** Drag by a logical (stage) offset. */
async function drag(from: { x: number; y: number }, dx: number, dy: number) {
  const scale = await page.evaluate(
    () => document.querySelector(".stage")!.getBoundingClientRect().width / 1280,
  );
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++)
    await page.mouse.move(
      from.x + (dx * scale * i) / 8,
      from.y + (dy * scale * i) / 8,
    );
  await page.mouse.up();
  await settle();
}

/**
 * Frames per second while the active window is dragged around for about
 * three seconds: the page counts animation frames during the gesture.
 */
async function dragFps() {
  const title = page.locator(".os-window.active .titlebar");
  const box = (await title.boundingBox())!;
  const x0 = box.x + box.width / 2,
    y0 = box.y + box.height / 2;
  // A string, so the bundler adds no helpers the page doesn't have.
  await page.evaluate(`(() => {
    window.__frames = [];
    window.__counting = true;
    const tick = (t) => {
      window.__frames.push(t);
      if (window.__counting) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })()`);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  const started = Date.now();
  let i = 0;
  while (Date.now() - started < 3000) {
    i++;
    await page.mouse.move(
      x0 + Math.sin(i / 9) * 220,
      y0 + 120 + Math.cos(i / 13) * 90,
    );
  }
  await page.mouse.up();
  const frames = await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __counting: boolean };
    w.__counting = false;
    return w.__frames;
  });
  await settle();
  return ((frames.length - 1) * 1000) / (frames[frames.length - 1] - frames[0]);
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-windows-"));
  app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  page = await app.firstWindow();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page
    .getByRole("button", { name: "New assignment", exact: true })
    .click();
  await page.getByRole("button", { name: "I’m ready →", exact: true }).click();
  await passBoot(page);
  await win("Case File").waitFor();
  await page.waitForTimeout(1200);

  // The first desktop, at both display sizes (Chapter 0, nothing spoiled).
  const shots = captureDir("desktop");
  await mkdir(shots, { recursive: true });
  for (const [width, height] of [
    [1280, 720],
    [2560, 1440],
  ]) {
    await app.evaluate(
      ({ BrowserWindow }, { width, height }) =>
        BrowserWindow.getAllWindows()[0].setContentSize(width, height),
      { width, height },
    );
    await page.waitForTimeout(600);
    await page.screenshot({
      path: join(shots, `desktop-ch0-${width}x${height}.png`),
      scale: "css",
    });
  }
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1600, 900),
  );
  await page.waitForTimeout(500);

  // Desktop icons never overlap; the Case File opens clear of them.
  // Logical boxes of the icons and of the Case File (last entry).
  const boxes = await page.evaluate(() => {
    const stage = document.querySelector(".stage")!.getBoundingClientRect();
    const scale = stage.width / 1280;
    return [
      ...document.querySelectorAll(
        '.desktop-icon, .os-window[data-window-id="Case File"]',
      ),
    ].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: (r.left - stage.left) / scale,
        y: (r.top - stage.top) / scale,
        w: r.width / scale,
        h: r.height / scale,
        icon: el.classList.contains("desktop-icon"),
      };
    });
  });
  const layout = {
    icons: boxes.filter((b) => b.icon),
    caseFile: boxes.find((b) => !b.icon)!,
  };
  const hit = (a: Rect, b: Rect) =>
    a.x < b.x + b.w - 0.5 &&
    b.x < a.x + a.w - 0.5 &&
    a.y < b.y + b.h - 0.5 &&
    b.y < a.y + a.h - 0.5;
  check(
    "desktop icons never overlap",
    layout.icons.every((a, i) => layout.icons.every((b, j) => i === j || !hit(a, b))),
  );
  check(
    "Case File opens clear of the desktop icons",
    layout.icons.every((i) => !hit(i, layout.caseFile)),
  );
  // The onboarding video opens on top with a new assignment; close it first.
  await page.locator('.os-window[data-app="Reel"] button[title="Close"]').click();
  await page.locator('.os-window[data-window-id="Case File"] button[title="Close"]').click();
  await page.locator('.os-window[data-window-id="Chat"] button[title="Close"]').click();
  await page.waitForFunction(() => !document.querySelector(".os-window"));

  // Open My Files from its desktop icon, then drag and resize it.
  await page.locator('.desktop-icon[data-icon="My Files"]').dblclick();
  await win("My Files").waitFor();
  await settle();
  const opened = await rect("My Files");
  const title = (await win("My Files").locator(".titlebar span").boundingBox())!;
  await drag({ x: title.x + 20, y: title.y + 8 }, 137, 61);
  const dragged = await rect("My Files");
  check(
    "drag moves the window and keeps its size",
    !!opened &&
      !!dragged &&
      dragged.x === opened.x + 137 &&
      dragged.y === opened.y + 61 &&
      dragged.w === opened.w,
    `${fmt(opened)} -> ${fmt(dragged)}`,
  );
  const corner = (await win("My Files").locator(".resize-se").boundingBox())!;
  await drag({ x: corner.x + 6, y: corner.y + 6 }, -83, -47);
  const sized = await rect("My Files");
  check(
    "corner resize changes the size only",
    !!sized &&
      !!dragged &&
      sized.x === dragged.x &&
      sized.w === dragged.w - 83 &&
      sized.h === dragged.h - 47,
    `${fmt(dragged)} -> ${fmt(sized)}`,
  );
  const left = (await win("My Files").locator(".resize-w").boundingBox())!;
  await drag({ x: left.x + 3, y: left.y + 40 }, -30, 0);
  const geometry = await rect("My Files");
  check(
    "left-edge resize moves the left edge",
    !!geometry &&
      !!sized &&
      geometry.x === sized.x - 30 &&
      geometry.w === sized.w + 30 &&
      geometry.y === sized.y,
    `${fmt(sized)} -> ${fmt(geometry)}`,
  );

  // Other windows opening, focusing and closing leave it alone.
  await openFromStart("Postbox");
  await openFromStart("Notes");
  await page.locator('.task-tab[data-window-id="My Files"]').click();
  await settle();
  check(
    "focus brings the window forward and keeps geometry",
    (await win("My Files").getAttribute("class"))!.includes("active") &&
      same(await rect("My Files"), geometry),
  );
  await win("Postbox").locator('button[title="Close"]').click();
  await win("Notes").locator('button[title="Close"]').click();
  await settle();
  check(
    "closing other windows keeps geometry",
    same(await rect("My Files"), geometry),
    fmt(await rect("My Files")),
  );

  // Minimize flies to the taskbar; restoring brings the same bounds back.
  await win("My Files").locator('button[title="Minimize"]').click();
  await win("My Files").waitFor({ state: "detached" });
  check(
    "minimized window keeps its taskbar tab",
    (await page.locator('.task-tab[data-window-id="My Files"].minimized').count()) === 1,
  );
  await page.locator('.task-tab[data-window-id="My Files"]').click();
  await win("My Files").waitFor();
  await settle();
  check(
    "minimize and restore keep geometry",
    same(await rect("My Files"), geometry),
    fmt(await rect("My Files")),
  );

  // Maximize and restore, by button and by double-clicking the title bar.
  await win("My Files").locator('button[title="Maximize or restore"]').click();
  await settle();
  const max = await rect("My Files");
  check(
    "maximize fills the desktop",
    !!max && max.w > 1200 && max.h > 600,
    fmt(max),
  );
  await win("My Files").locator('button[title="Maximize or restore"]').click();
  await settle();
  check(
    "maximize and restore keep geometry",
    same(await rect("My Files"), geometry),
    fmt(await rect("My Files")),
  );
  await win("My Files").locator(".titlebar span").dblclick();
  await settle();
  await win("My Files").locator(".titlebar span").dblclick();
  await settle();
  check(
    "title-bar double-click maximize and restore keep geometry",
    same(await rect("My Files"), geometry),
  );

  // Resizing stops at the minimum size.
  const se = (await win("My Files").locator(".resize-se").boundingBox())!;
  await drag({ x: se.x + 6, y: se.y + 6 }, -1500, -1500);
  const smallest = await rect("My Files");
  check(
    "resize stops at 360x240",
    !!smallest && smallest.w === 360 && smallest.h === 240,
    fmt(smallest),
  );

  // A window can be dragged partly off-screen, then made narrower there.
  const east = (await win("My Files").locator(".resize-e").boundingBox())!;
  await drag({ x: east.x + 3, y: east.y + 40 }, 240, 0);
  const boundaryTitle = (await win("My Files").locator(".titlebar span").boundingBox())!;
  await drag({ x: boundaryTitle.x + 20, y: boundaryTitle.y + 8 }, -2000, 0);
  const offscreen = await rect("My Files");
  check("dragging to the left boundary leaves 40px visible", !!offscreen && offscreen.x + offscreen.w === 40);
  const boundaryEdge = (await win("My Files").locator(".resize-e").boundingBox())!;
  await drag({ x: boundaryEdge.x + 3, y: boundaryEdge.y + 40 }, -120, 0);
  const boundarySized = await rect("My Files");
  check(
    "resizing at the left boundary keeps the title bar reachable",
    !!offscreen && !!boundarySized && boundarySized.w === offscreen.w - 120 && boundarySized.x + boundarySized.w >= 40,
    fmt(boundarySized),
  );
  if (!boundarySized || boundarySized.x + boundarySized.w < 40)
    throw new Error("Boundary resize made the window unreachable");
  await win("My Files").locator('button[title="Close"]').click();
  await win("My Files").waitFor({ state: "detached" });
  await openFromStart("My Files");

  // Twelve windows at most; the 13th closes the oldest unfocused one.
  for (const name of [
    "Recycle Bin",
    "Postbox",
    "Relay",
    "Snapshots",
    "Waveline",
    "Notes",
    "Driftwood",
  ])
    await openFromStart(name);
  // Drag frame rate with eight windows open (spec section 12: 55+ fps).
  const fps = await dragFps();
  console.log(`drag fps with ${await page.locator(".os-window").count()} windows: ${fps.toFixed(1)}`);
  check("dragging with eight windows open stays at 55+ fps", fps >= 55, fps.toFixed(1));
  for (const name of [
    "Hearth Home",
    "Pulse",
    "Corkboard",
    "Calendar",
  ])
    await openFromStart(name);
  const corners = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".os-window")].map(
      (el) => `${el.style.left},${el.style.top}`,
    ),
  );
  check("twelve windows are open", corners.length === 12, String(corners.length));
  check(
    "no window opens exactly on top of another",
    new Set(corners).size === corners.length,
    corners.join(" "),
  );
  await openFromStart("Tally");
  await page.waitForTimeout(400);
  check(
    "a 13th window keeps the count at twelve",
    (await page.locator(".os-window").count()) === 12,
  );
  check(
    "the oldest unfocused window was closed",
    (await win("My Files").count()) === 0,
  );
  check(
    "a toast explains the closed window",
    (await page.locator(".toast").filter({ hasText: "closed to make room" }).count()) === 1,
  );

  // The visible focused window stays protected when all newer ones minimize.
  for (const name of [
    "Postbox", "Relay", "Snapshots", "Waveline", "Notes", "Driftwood",
    "Hearth Home", "Pulse", "Corkboard", "Calendar", "Tally",
  ]) {
    const tab = page.locator(`.task-tab[data-window-id="${name}"]`);
    if (!(await tab.getAttribute("class"))!.includes("focused")) await tab.click();
    await settle();
    await win(name).locator('button[title="Minimize"]').click();
    await win(name).waitFor({ state: "detached" });
  }
  check("the oldest visible window gains focus after newer windows minimize",
    (await win("Recycle Bin").getAttribute("class"))!.includes("active"));
  await openFromStart("My Files");
  check("eviction preserves the visible focused window",
    (await win("Recycle Bin").count()) === 1);
  check("eviction closes the oldest minimized window",
    (await page.locator('.task-tab[data-window-id="Postbox"]').count()) === 0);
  check("minimized windows count toward the twelve-window limit",
    (await page.locator('.task-tab').count()) === 12);

  check("no renderer errors", errors.length === 0, errors.join(" | "));
  await app.evaluate(({ app }) => app.exit());
  if (failures.length) {
    console.log("FAILED:", failures.join("; "));
    process.exitCode = 1;
  } else console.log("ALL WINDOW CHECKS PASSED");
}

run().catch(async (error) => {
  console.error(error);
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
