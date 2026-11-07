// Windows can refuse a rename for a moment while another program (an
// antivirus scan, a search indexer, a backup tool) holds the target file
// open, failing with EPERM, EACCES or EBUSY. The atomic save writes a
// temporary file and renames it over the real one, so it retries those
// errors briefly instead of losing the save.
import { rename as fsRename } from "node:fs/promises";

const TRANSIENT = new Set(["EPERM", "EACCES", "EBUSY"]);
/** Waits between attempts, in ms (about 2.5 s in all). */
export const RENAME_BACKOFF_MS = [20, 50, 100, 200, 400, 800, 1000];

export async function renameWithRetry(
  from: string,
  to: string,
  rename: (a: string, b: string) => Promise<void> = fsRename,
  wait: (ms: number) => Promise<void> = (ms) =>
    new Promise((r) => setTimeout(r, ms)),
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await rename(from, to);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? "";
      if (!TRANSIENT.has(code) || attempt >= RENAME_BACKOFF_MS.length)
        throw error;
      await wait(RENAME_BACKOFF_MS[attempt]);
    }
  }
}
