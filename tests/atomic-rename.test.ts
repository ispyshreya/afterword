// Atomic saves survive Windows briefly locking the target file.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { renameWithRetry, RENAME_BACKOFF_MS } from "../electron/atomicRename";

const fail = (code: string) => Object.assign(new Error(code), { code });
const noWait = async () => {};

describe("atomic save rename", () => {
  test("retries a transient lock and then succeeds", async () => {
    let calls = 0;
    await renameWithRetry(
      "a.tmp",
      "a",
      async () => {
        calls++;
        if (calls < 3) throw fail(calls === 1 ? "EPERM" : "EBUSY");
      },
      noWait,
    );
    expect(calls).toBe(3);
  });

  test("gives up after the backoff and reports the error", async () => {
    let calls = 0;
    await expect(
      renameWithRetry("a.tmp", "a", async () => {
        calls++;
        throw fail("EACCES");
      }, noWait),
    ).rejects.toThrow("EACCES");
    expect(calls).toBe(RENAME_BACKOFF_MS.length + 1);
  });

  test("does not retry other errors", async () => {
    let calls = 0;
    await expect(
      renameWithRetry("a.tmp", "a", async () => {
        calls++;
        throw fail("ENOENT");
      }, noWait),
    ).rejects.toThrow("ENOENT");
    expect(calls).toBe(1);
  });

  test("waits about two and a half seconds at most, and saves use it", () => {
    const total = RENAME_BACKOFF_MS.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(2000);
    expect(total).toBeLessThanOrEqual(3000);
    const main = readFileSync("electron/main.ts", "utf8");
    expect(main).toContain('await renameWithRetry(path + ".tmp", path);');
    expect(main).not.toMatch(/await rename\(/);
  });
});
