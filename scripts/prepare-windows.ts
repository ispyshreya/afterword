import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
async function main() {
  if (process.platform !== "win32") return;
  const cacheRoot =
    process.env.ELECTRON_BUILDER_CACHE ||
    join(process.env.LOCALAPPDATA!, "electron-builder", "Cache");
  const toolRoot = join(cacheRoot, "winCodeSign", "winCodeSign-2.6.0");
  try {
    await access(join(toolRoot, "rcedit-x64.exe"));
    return;
  } catch {}
  const archive = join("build", "winCodeSign-2.6.0.7z");
  await mkdir("build", { recursive: true });
  const expected =
    "e8b408d9df413c2dd7b346684d07b5a37b4f880dbc73bf8f63af50f62fe90fc958e39a6c32d1ee2f0bf7bd1724895af7671d5c6cdc8b94147c493c0275c1f0b4";
  let bytes: Buffer;
  try {
    bytes = await readFile(archive);
  } catch {
    const response = await fetch(
      "https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z",
    );
    if (!response.ok)
      throw new Error("Could not download Windows resource editor");
    bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(archive, bytes);
  }
  if (createHash("sha512").update(bytes).digest("hex") !== expected)
    throw new Error("Windows resource editor checksum mismatch");
  await mkdir(toolRoot, { recursive: true });
  const zipRoot = dirname(require.resolve("7zip-bin/package.json"));
  execFileSync(
    join(zipRoot, "win", "x64", "7za.exe"),
    ["x", "-bd", "-y", archive, `-o${toolRoot}`, "-xr!darwin"],
    { stdio: "pipe" },
  );
  console.log("Windows resource editor prepared without macOS symlinks.");
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
