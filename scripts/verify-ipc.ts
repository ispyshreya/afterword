import { _electron as electron } from "@playwright/test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initialData } from "../src/engine/state/store";
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-ipc-")),
    started = Date.now();
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  try {
    const page = await app.firstWindow();
    await page.locator("main").waitFor();
    const coldStartMs = Date.now() - started;
    console.log("Cold launch to renderer:", coldStartMs, "ms");
    const first = { state: { ...initialData(), chapter: 1 }, version: 1 },
      second = { state: { ...initialData(), chapter: 2 }, version: 1 };
    await page.evaluate(
      async ({ first, second }) => {
        await Promise.all([
          window.afterword!.save(
            JSON.stringify({ key: "autosave", value: first }),
          ),
          window.afterword!.save(
            JSON.stringify({ key: "autosave", value: second }),
          ),
        ]);
        for (let i = 1; i <= 3; i++)
          await window.afterword!.save(
            JSON.stringify({ key: "slot" + i, value: second }),
          );
      },
      { first, second },
    );
    const files = await page.evaluate(() => window.afterword!.load());
    if ((files.autosave as typeof second).state.chapter !== 2)
      throw new Error("Concurrent saves did not serialize");
    for (let i = 1; i <= 3; i++)
      if ((files["slot" + i] as typeof second).state.chapter !== 2)
        throw new Error("Slot did not round trip");
    // The opt-in playtest log round-trips through the same save channel,
    // and the channel still refuses any other name.
    const playtest = { version: 1, activeSeconds: 42, hints: { "D1.1": 2 } };
    const playtestOk = await page.evaluate(async (value) => {
      await window.afterword!.save(
        JSON.stringify({ key: "playtest", value }),
      );
      const loaded = (await window.afterword!.load()).playtest as {
        activeSeconds?: number;
      } | null;
      let refused = false;
      try {
        await window.afterword!.save(
          JSON.stringify({ key: "../outside", value }),
        );
      } catch {
        refused = true;
      }
      return loaded?.activeSeconds === 42 && refused;
    }, playtest);
    if (!playtestOk)
      throw new Error("Playtest log did not round trip, or a bad key was saved");
    await writeFile(join(profile, "saves", "autosave.json"), "{broken", "utf8");
    const recovered = await page.evaluate(() => window.afterword!.load());
    if (
      !(recovered.autosave as { recovered?: boolean })?.recovered ||
      (recovered.autosave as typeof first).state.chapter !== 1
    )
      throw new Error("Corrupt autosave did not fall back");
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].close(),
    );
    await page
      .getByRole("heading", { name: "Are you sure?", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Keep working", exact: true })
      .click();
    if (await page.locator(".modal-overlay").count())
      throw new Error("Quit cancellation failed");
    const noNetwork: string[] = [];
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) noNetwork.push(r.url());
    });
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page
      .getByRole("slider", { name: "master volume", exact: true })
      .press("Home");
    await page
      .getByRole("checkbox", { name: "Reduce motion", exact: true })
      .check();
    await page
      .getByRole("checkbox", {
        name: "Reduce flashing & glitch effects",
        exact: true,
      })
      .check();
    await page
      .getByTitle("Close", { exact: true })
      .click()
      .catch(() => {});
    if (noNetwork.length)
      throw new Error("Runtime network requests: " + noNetwork.join(","));
    console.log(
      "PASS: atomic writes, concurrent saves, 3 slots, playtest log key, corruption fallback, quit cancellation, offline renderer.",
    );
    await writeFile(
      "build/ipc-report.json",
      JSON.stringify(
        {
          coldStartMs,
          profile,
          concurrentSaves: true,
          slots: 3,
          playtestLogKey: true,
          corruptFallback: true,
          quitCancellation: true,
          networkRequests: noNetwork,
        },
        null,
        2,
      ),
    );
  } finally {
    await app.evaluate(({ app }) => app.exit());
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
