const { spawn, execFileSync } = require("node:child_process");
delete process.env.ELECTRON_RUN_AS_NODE;
const child = spawn(process.execPath, ["scripts/dev.cjs"], {
  env: { ...process.env },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
child.stdout.on("data", (d) => {
  output += d.toString();
});
child.stderr.on("data", (d) => {
  output += d.toString();
});
setTimeout(() => {
  const passed =
    output.includes("127.0.0.1:5173") &&
    !output.includes("ERR_MODULE_NOT_FOUND") &&
    !output.includes("Error launching app");
  console.log(output);
  console.log(
    passed
      ? "PASS: Vite and Electron development command started."
      : "FAIL: Development command did not start.",
  );
  try {
    execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } catch {}
  process.exit(passed ? 0 : 1);
}, 8000);
