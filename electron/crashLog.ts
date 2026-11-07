// Local-only crash log. Errors from the main process, the renderer and the
// interface's error boundaries are appended to userData/logs/afterword.log.
// The file rotates at MAX_LOG_BYTES, keeping LOG_FILES files in all. Nothing
// here opens a network connection; the log only leaves the computer if the
// player copies it (Settings -> Copy log) and chooses to share it.
import { appendFile, mkdir, readFile, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";

export const LOG_NAME = "afterword";
export const MAX_LOG_BYTES = 256 * 1024;
/** The current file plus this many minus one older ones. */
export const LOG_FILES = 3;
/** Longest message or stack kept per entry. */
export const MAX_FIELD = 4000;
/** Entries accepted from the renderer per launch, so a loop can't fill the disk. */
export const MAX_RENDERER_ENTRIES = 200;

export type LogLevel = "error" | "warning";
export interface LogEntry {
  level: LogLevel;
  /** Where it happened, e.g. "main", "renderer", "window: Notes". */
  source: string;
  message: string;
  stack?: string;
}

/** File name for the current log (0) and the older ones (1, 2, ...). */
export const logFileName = (index: number) =>
  index === 0 ? `${LOG_NAME}.log` : `${LOG_NAME}.${index}.log`;

const clip = (text: string, max = MAX_FIELD) =>
  text.length > max ? text.slice(0, max) + " [...]" : text;

/**
 * Replace the player's home folder with "~" so a shared log does not carry
 * their Windows user name.
 */
export function scrubPaths(text: string, home: string | undefined) {
  if (!home) return text;
  const variants = new Set([home, home.replace(/\\/g, "/"), home.replace(/\//g, "\\")]);
  let out = text;
  for (const v of variants) if (v.length > 2) out = out.split(v).join("~");
  return out;
}

/** Accept only a well-formed entry; anything else becomes null. */
export function sanitizeEntry(raw: unknown): LogEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.message !== "string" || typeof r.source !== "string")
    return null;
  return {
    level: r.level === "warning" ? "warning" : "error",
    source: clip(r.source.replace(/[\r\n]+/g, " "), 80),
    message: clip(r.message),
    stack: typeof r.stack === "string" ? clip(r.stack) : undefined,
  };
}

/** One log block: a header line, the message, the stack, a blank line. */
export function formatEntry(
  entry: LogEntry,
  context: { version: string; now?: Date; home?: string },
) {
  const when = (context.now ?? new Date()).toISOString();
  const lines = [
    `[${when}] ${entry.level.toUpperCase()} ${entry.source} (v${context.version})`,
    entry.message,
  ];
  if (entry.stack && !entry.stack.includes(entry.message))
    lines.push(entry.stack);
  else if (entry.stack) lines[1] = entry.stack;
  return scrubPaths(lines.join("\n"), context.home) + "\n\n";
}

async function sizeOf(path: string) {
  try {
    return (await stat(path)).size;
  } catch {
    return 0;
  }
}

/** Shift afterword.log -> .1 -> .2 ..., dropping the oldest. */
export async function rotate(dir: string) {
  await rm(join(dir, logFileName(LOG_FILES - 1)), { force: true });
  for (let i = LOG_FILES - 2; i >= 0; i--)
    await rename(join(dir, logFileName(i)), join(dir, logFileName(i + 1))).catch(
      () => {},
    );
}

/** Append text to the current log, rotating first if it would grow too big. */
export async function appendToLog(dir: string, text: string) {
  await mkdir(dir, { recursive: true });
  const current = join(dir, logFileName(0));
  const size = await sizeOf(current);
  if (size > 0 && size + Buffer.byteLength(text) > MAX_LOG_BYTES)
    await rotate(dir);
  await appendFile(current, text, "utf8");
}

/** Every kept log, oldest first, as one text. Empty when nothing was logged. */
export async function readLog(dir: string) {
  let text = "";
  for (let i = LOG_FILES - 1; i >= 0; i--)
    text += await readFile(join(dir, logFileName(i)), "utf8").catch(() => "");
  return text;
}

/**
 * A logger bound to one folder. Writes are queued so entries never
 * interleave, and a failing disk never throws into the game.
 */
export function createCrashLog(opts: {
  dir: () => string;
  version: string;
  home?: string;
}) {
  let queue: Promise<unknown> = Promise.resolve();
  let fromRenderer = 0;
  const write = (entry: LogEntry) => {
    const text = formatEntry(entry, { version: opts.version, home: opts.home });
    queue = queue.then(() => appendToLog(opts.dir(), text)).catch(() => {});
    return queue;
  };
  return {
    write,
    /** For entries sent over IPC: validated and rate-limited. */
    fromRenderer(raw: unknown) {
      const entry = sanitizeEntry(raw);
      if (!entry || fromRenderer >= MAX_RENDERER_ENTRIES)
        return Promise.resolve(false);
      fromRenderer++;
      return write(entry).then(() => true);
    },
    read: () => queue.then(() => readLog(opts.dir())),
  };
}
