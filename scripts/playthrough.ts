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
let page: Page, app: ElectronApplication;
const errors: string[] = [];
const target = process.env.AFTERWORD_ENDING || "C";
async function closeAll() {
  while (await page.locator(".os-window").count()) {
    const active = page.locator(
      '.os-window.active .window-controls button[title="Close"]',
    );
    const count = await page.locator(".os-window").count();
    await active.last().click();
    await page.waitForFunction(
      (n) => document.querySelectorAll(".os-window").length < n,
      count,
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
async function pin(id: string) {
  const item = evidenceById[id];
  console.log("  evidence", id);
  await openApp(
    item.app === "My Files"
      ? "My Files"
      : item.app === "Chat"
        ? "Chat"
        : item.app,
  );
  const window = page.locator(".os-window.active");
  if (item.app === "Tally") {
    await window
      .getByRole("button", { name: "Pin Day 749", exact: true })
      .click();
    return;
  }
  if (item.app === "Chat") {
    if (id === "E_MARCUS_AVATAR") {
      await window.getByTitle("Pin Marcus’s avatar").click();
      return;
    }
    await window
      .getByRole("button", { name: "Review pinnable messages" })
      .click();
    await window
      .locator(".chat-bubble")
      .filter({ hasText: item.body })
      .getByRole("button", { name: "Pin to Notebook", exact: true })
      .click();
    return;
  }
  if (item.app === "Waveline") {
    await window
      .locator(".audio-sidebar")
      .getByRole("button", { name: item.title, exact: true })
      .click();
  } else if (item.app === "My Files" || item.app === "Recycle Bin") {
    if (id === "E_AGEPROG" && !(await window.getByRole("checkbox").isChecked()))
      await window.getByRole("checkbox").check();
    await window
      .getByRole("textbox", { name: "Search files" })
      .fill(item.title);
    await window
      .locator(".file-icon,.file-row")
      .filter({
        has: page.locator("span").getByText(item.title, { exact: true }),
      })
      .first()
      .click();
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
  } else if (item.app === "Relay") {
    await window
      .getByLabel("Tag thread", { exact: true })
      .selectOption(target === "A" ? "Sensitive" : "Personal");
    await window
      .getByRole("textbox", { name: "Search Relay" })
      .fill(item.title);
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
    if (id === "E_AFTERGLOW_NET")
      await window
        .getByRole("button", { name: "Network", exact: true })
        .click();
    await window.locator(".suspicious-process").click();
  } else if (item.app === "Hearth Home") {
    if (id === "E_DOORBELL_109")
      await window.getByRole("button", { name: /Doorbell Cam/ }).click();
    await window
      .locator(".log-entry")
      .filter({ hasText: item.body.split("\n")[0] })
      .click();
  } else if (item.app === "Snapshots") {
    await window
      .getByRole("textbox", { name: "Search photographs" })
      .fill(item.title);
    await window.locator(".photo-open").first().click();
  } else if (item.app === "Calendar") {
    await window.getByRole("checkbox").check();
    await window
      .getByRole("button", {
        name: "Feb 7 · Tess’s rideshare receipt →",
        exact: true,
      })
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
  const reader = window.locator(".reader").filter({
    has: page.getByRole("heading", { name: item.title, exact: true }),
  });
  await reader.locator(".pin-button").click();
}
async function attach(title: string) {
  await page.getByRole("button", { name: "Attach…", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Attach files" })
    .getByLabel(title, { exact: true })
    .check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
}
async function solve(id: string) {
  const d = deductions.find((d) => d.id === id)!;
  await openApp("Notebook");
  for (let i = 0; i < d.slots.length; i++)
    await page
      .getByLabel(`${id} answer ${i + 1}`, { exact: true })
      .selectOption(d.slots[i].answer);
  await page
    .locator(".deduction-page")
    .filter({ hasText: id })
    .getByRole("button", { name: "Solve deduction", exact: true })
    .click();
  console.log("SOLVED", id);
  if (["D4.2", "D6.3"].includes(id))
    await page.locator(".story-piece").waitFor({ state: "hidden" });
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
      await page.screenshot({ path: "build/spectrogram-playtest.png" });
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
      console.log("OWN AFTERGLOW TERMINATED");
    }
    await openApp("My Files");
    await page.getByRole("textbox", { name: "Search files" }).fill("hi.mp4");
    await page.locator(".file-icon").first().click();
    await page
      .getByRole("button", { name: "Play in Reel", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Finish video", exact: true })
      .click();
    await closeAll();
    await page.locator(".wipe-bar").waitFor();
    if (target === "A")
      await page
        .getByRole("button", {
          name: "Submit recovered materials to Trust & Safety",
          exact: true,
        })
        .click();
    else if (target === "B") {
      await openApp("Driftwood");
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
    } else {
      await openApp("Postbox");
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
  await page.waitForFunction(
    () => document.querySelector(".ending-screen,.ending-finale") !== null,
  );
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
  for (let i = 0; i < 30; i++) {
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
        console.log("FALSE ENDING CHECKPOINT RESTORED");
      }
      break;
    }
    const next = page.getByRole("button", { name: "Continue →", exact: true });
    if (await next.count()) await next.click();
    else await page.waitForTimeout(1000);
  }
  console.log("EPILOGUE VERIFIED", target);
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-playtest-"));
  app = await electron.launch({
    args: ["."],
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
  await page
    .getByRole("button", { name: "Enter Bramble OS →", exact: true })
    .click();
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
  await page.waitForTimeout(1200);
  console.log("PROLOGUE COMPLETE");
  await openApp("Lockbox");
  await page.getByLabel("Lockbox password", { exact: true }).fill("01192024");
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await closeAll();
  await page
    .locator(".executor .tools-grid")
    .getByRole("button", { name: "Recovery", exact: true })
    .click();
  if (target === "D") {
    await openApp("Recycle Bin");
    await page
      .getByRole("textbox", { name: "Search files" })
      .fill("0388_scratch.txt");
    await page.locator(".file-icon").first().click();
    await page.getByRole("button", { name: "Restore", exact: true }).click();
    console.log("PRIYA SCRATCH READ");
  }
  for (const d of deductions) {
    if (target === "E0" && d.id === "D5.1") break;
    if (target === "D" && d.id === "D3.1") {
      await openApp("Tally");
      await page.getByTitle("Cell comment", { exact: true }).click();
      console.log("PRIYA CELL READ");
    }
    if (target === "D" && d.id === "D6.1") {
      await pin("E_PRIYA_NOTES");
      console.log("PRIYA INTAKE READ");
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
  await finishRoute();
  await page.screenshot({ path: "build/playthrough-" + target + ".png" });
  await mkdir("build", { recursive: true });
  await writeFile(
    "build/playthrough-report-" + target + ".json",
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
      .screenshot({ path: "build/playthrough-failure.png" })
      .catch(() => {});
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
