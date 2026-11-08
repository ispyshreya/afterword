// The offline check's logic (roadmap 4.4): schedule, parsing, address and
// socket classification, and every way a sampler failure must fail the check.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  classifyAddress,
  nextSlot,
  parseLine,
  samplerScript,
  socketVerdict,
  summarize,
} from "../scripts/offline-log";

const T = (s: number) => new Date(Date.UTC(2026, 10, 8, 0, 0, s)).toISOString();
const sample = (slot: number, processes = 3, at = slot) =>
  `${T(at)} SAMPLE slot=${slot} processes=${processes} costMs=200`;
const run = (extra: string[] = [], active = 5) => [
  `${T(0)} SAMPLER START interval=1000`,
  sample(0, 0),
  ...Array.from({ length: active }, (_, i) => sample(i + 1, 3)),
  ...extra,
  `${T(active + 2)} SAMPLER END samples=${active + 1}`,
];
const limits = { minActiveSamples: 5, maxIntervalMs: 15000, samplerExitCode: 0 };

describe("sample schedule", () => {
  const simulate = (cost: number, seconds: number) => {
    let slot = 0,
      now = 0;
    const taken: number[] = [];
    while (slot * 1000 < seconds * 1000) {
      now = Math.max(now, slot * 1000);
      taken.push(slot);
      now += cost;
      slot = nextSlot(slot, now);
    }
    return taken;
  };
  test("the cost of a sample does not push later samples back", () => {
    expect(simulate(230, 600)).toHaveLength(600);
    expect(simulate(900, 600)).toHaveLength(600);
  });
  test("an overrun skips the slots it covered and never doubles up", () => {
    const taken = simulate(2500, 60);
    expect(new Set(taken).size).toBe(taken.length);
    expect(taken.length).toBeLessThanOrEqual(24);
    expect(nextSlot(10, 13200)).toBe(14);
    expect(nextSlot(10, 10300)).toBe(11);
    expect(nextSlot(0, 0)).toBe(1);
  });
  test("the sampler text stops on the stop file and marks its end", () => {
    const script = samplerScript("C:\\a'b\\log", "C:\\a'b\\stop", 900);
    expect(script).toContain("C:\\a''b\\log");
    expect(script).toContain("Test-Path -LiteralPath 'C:\\a''b\\stop'");
    expect(script).toContain("SAMPLER END");
    expect(script).toContain("SAMPLER ERROR");
    expect(script).not.toContain("Add-Content");
    expect(script).not.toContain("Start-Sleep -Milliseconds 1000");
  });
});

describe("address classification", () => {
  test.each([
    ["127.0.0.1", "loopback"],
    ["127.255.3.9", "loopback"],
    ["::1", "loopback"],
    ["0:0:0:0:0:0:0:1", "loopback"],
    ["::ffff:127.0.0.1", "loopback"],
    ["::ffff:7f00:1", "loopback"],
    ["0.0.0.0", "wildcard"],
    ["::", "wildcard"],
    ["::ffff:0.0.0.0", "wildcard"],
    ["8.8.8.8", "remote"],
    ["128.0.0.1", "remote"],
    ["192.168.1.5", "remote"],
    ["::ffff:8.8.8.8", "remote"],
    ["::ffff:808:808", "remote"],
    ["2001:4860:4860::8888", "remote"],
    ["fe80::1%12", "remote"],
    ["::2", "remote"],
    ["127.evil.example", "invalid"],
    ["127.0.0.1.example.com", "invalid"],
    ["localhost", "invalid"],
    ["localhost.example.com", "invalid"],
    ["1270.0.0.1", "invalid"],
    ["999.0.0.1", "invalid"],
    ["::1::2", "invalid"],
    ["", "invalid"],
  ])("%s is %s", (address, expected) => {
    expect(classifyAddress(address)).toBe(expected);
  });
});

describe("log lines", () => {
  test("TCP and UDP lines with IPv4 and IPv6 addresses parse", () => {
    expect(
      parseLine(`${T(1)} TCP Established 127.0.0.1:5000 -> 127.0.0.1:6000 pid=12`),
    ).toMatchObject({ type: "tcp", state: "Established", local: "127.0.0.1", localPort: 5000, remote: "127.0.0.1", remotePort: 6000, pid: 12 });
    expect(
      parseLine(`${T(1)} TCP Established ::ffff:10.0.0.2:5000 -> 2001:db8::1:443 pid=12`),
    ).toMatchObject({ local: "::ffff:10.0.0.2", remote: "2001:db8::1", remotePort: 443 });
    expect(parseLine(`${T(1)} UDP :::5353 pid=9`)).toMatchObject({
      type: "udp",
      local: "::",
      localPort: 5353,
    });
  });
  test("anything else in the log is invalid, not ignored", () => {
    expect(parseLine(`${T(1)} TCP Established garbage pid=12`).type).toBe("invalid");
    expect(parseLine(`${T(1)} UDP 0.0.0.0 pid=x`).type).toBe("invalid");
    expect(parseLine(`${T(1)} SAMPLE processes=3`).type).toBe("invalid");
    expect(parseLine("not a log line").type).toBe("invalid");
    expect(parseLine("# a comment").type).toBe("comment");
  });
});

describe("socket verdicts", () => {
  const verdict = (line: string) => socketVerdict(parseLine(line));
  test("a loopback peer is local", () => {
    expect(verdict(`${T(1)} TCP Established 127.0.0.1:1 -> 127.0.0.1:2 pid=1`)).toBe("local");
    expect(verdict(`${T(1)} TCP Established ::1:1 -> ::1:2 pid=1`)).toBe("local");
  });
  test("a remote peer is outbound, even through a mapped address", () => {
    expect(verdict(`${T(1)} TCP Established 10.0.0.2:1 -> 8.8.8.8:443 pid=1`)).toBe("outbound");
    expect(verdict(`${T(1)} TCP SynSent 127.0.0.1:1 -> ::ffff:8.8.8.8:443 pid=1`)).toBe("outbound");
  });
  test("a socket with no peer yet is a local bind, a wildcard one is called that", () => {
    expect(verdict(`${T(1)} TCP Listen 127.0.0.1:9 -> 0.0.0.0:0 pid=1`)).toBe("local");
    expect(verdict(`${T(1)} TCP Listen 0.0.0.0:9 -> 0.0.0.0:0 pid=1`)).toBe("wildcard-bind");
    expect(verdict(`${T(1)} TCP Listen :::9 -> :::0 pid=1`)).toBe("wildcard-bind");
  });
  test("a peer of 0.0.0.0 with a real port is not waved through", () => {
    expect(verdict(`${T(1)} TCP Established 10.0.0.2:1 -> 0.0.0.0:443 pid=1`)).toBe("outbound");
  });
  test("UDP: wildcard binds are reported as binds, not as remote peers", () => {
    expect(verdict(`${T(1)} UDP 0.0.0.0:5353 pid=1`)).toBe("wildcard-bind");
    expect(verdict(`${T(1)} UDP :::5353 pid=1`)).toBe("wildcard-bind");
    expect(verdict(`${T(1)} UDP 127.0.0.1:5353 pid=1`)).toBe("local");
    expect(verdict(`${T(1)} UDP 192.168.1.5:5353 pid=1`)).toBe("outbound");
  });
  test("a lookalike address fails rather than counting as local", () => {
    expect(verdict(`${T(1)} TCP Established 127.0.0.1:1 -> 127.evil.example:443 pid=1`)).toBe("invalid");
  });
});

describe("the decision", () => {
  test("a clean run passes and counts only samples with the game running", () => {
    const s = summarize(run(), limits);
    expect(s.failures).toEqual([]);
    expect(s.activeSamples).toBe(5);
    expect(s.idleSamples).toBe(1);
  });
  test("samples with no game process never count as active", () => {
    const lines = [
      `${T(0)} SAMPLER START interval=1000`,
      ...Array.from({ length: 10 }, (_, i) => sample(i, 0)),
      `${T(11)} SAMPLER END samples=10`,
    ];
    const s = summarize(lines, limits);
    expect(s.activeSamples).toBe(0);
    expect(s.failures.join()).toContain("0 samples with the game running");
  });
  test("a CRLF line with no game process is still not active", () => {
    const lines = [
      `${T(0)} SAMPLER START interval=1000\r`,
      `${sample(0, 0)}\r`,
      `${sample(1, 0)}\r`,
      `${T(3)} SAMPLER END samples=2\r`,
    ];
    const s = summarize(lines, limits);
    expect(s.invalidLines).toBe(0);
    expect(s.activeSamples).toBe(0);
    expect(s.idleSamples).toBe(2);
  });
  test("too few active samples fails", () => {
    const s = summarize(run([], 4), limits);
    expect(s.failures.join()).toContain("4 samples with the game running, 5 needed");
  });
  test("a sampler that never started, or took no samples, fails", () => {
    const s = summarize([], limits);
    expect(s.failures.join()).toContain("never started");
    expect(s.failures.join()).toContain("no samples");
  });
  test("a sampler that dies part way fails even with enough samples", () => {
    const lines = run().filter((l) => !l.includes("SAMPLER END"));
    expect(summarize(lines, { ...limits, samplerExitCode: null }).failures.join()).toContain("did not finish");
  });
  test("a non-zero exit, or a reported error, fails", () => {
    expect(summarize(run(), { ...limits, samplerExitCode: 2 }).failures.join()).toContain("code 2");
    expect(summarize(run([`${T(3)} SAMPLER ERROR boom`]), limits).failures.join()).toContain("error");
  });
  test("a line that does not parse fails", () => {
    expect(summarize(run(["not a log line"]), limits).failures.join()).toContain("could not be parsed");
    expect(summarize(run([`${T(2)} TCP Established 127.0.0.1:1 -> 127.evil.example:443 pid=1`]), limits).failures.join()).toContain("could not be parsed");
  });
  test("one outbound socket fails and is listed", () => {
    const s = summarize(run([`${T(2)} TCP Established 10.0.0.2:1 -> 8.8.8.8:443 pid=1`]), limits);
    expect(s.outbound).toBe(1);
    expect(s.outboundLines[0]).toContain("8.8.8.8:443");
    expect(s.failures.join()).toContain("outbound");
  });
  test("wildcard binds are counted separately and do not fail", () => {
    const s = summarize(run([`${T(2)} UDP 0.0.0.0:5353 pid=1`]), limits);
    expect(s.wildcardBinds).toBe(1);
    expect(s.outbound).toBe(0);
    expect(s.failures).toEqual([]);
  });
  test("a stall, duplicate slots, a miscount and a running game at the start all fail", () => {
    const stalled = [
      `${T(0)} SAMPLER START interval=1000`,
      sample(0, 0, 0),
      ...[1, 2, 3, 4].map((n) => sample(n, 3, n)),
      sample(40, 3, 40),
      `${T(41)} SAMPLER END samples=6`,
    ];
    expect(summarize(stalled, limits).failures.join()).toContain("stalled");
    expect(summarize(run([sample(1, 3)]), limits).failures.join()).toContain("duplicate");
    const miscount = run().map((l) => (l.includes("END") ? `${T(9)} SAMPLER END samples=99` : l));
    expect(summarize(miscount, limits).failures.join()).toContain("says 99");
    const running = run().map((l) => (l === sample(0, 0) ? sample(0, 3) : l));
    expect(summarize(running, limits).failures.join()).toContain("already running");
  });
  test("gaps with no game process are measured", () => {
    const lines = [
      `${T(0)} SAMPLER START interval=1000`,
      sample(0, 0, 0),
      sample(1, 3, 2),
      sample(2, 0, 4),
      sample(3, 0, 5),
      sample(4, 3, 7),
      `${T(8)} SAMPLER END samples=5`,
    ];
    const s = summarize(lines, { ...limits, minActiveSamples: 1 });
    expect(s.idleGaps.count).toBe(2);
    expect(s.idleGaps.longestSeconds).toBe(5);
    expect(s.meanIntervalMs).toBe(1750);
  });
});

describe.runIf(process.platform === "win32")("the real sampler", () => {
  test("samples on schedule, stops on the stop file, and its log passes parsing", async () => {
    const dir = mkdtempSync(join(tmpdir(), "afterword-sampler-"));
    const out = join(dir, "log"),
      stop = join(dir, "stop");
    const ps = spawn(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", samplerScript(out, stop, 60)],
      { stdio: "ignore", windowsHide: true },
    );
    const exit = new Promise<number | null>((r) => ps.on("exit", r));
    // Long enough for PowerShell to start and take a few samples.
    await new Promise((r) => setTimeout(r, 6000));
    writeFileSync(stop, "stop");
    const code = await exit;
    const lines = readFileSync(out, "utf8").split(/\r?\n/).filter(Boolean);
    expect(code).toBe(0);
    expect(lines.map(parseLine).filter((l) => l.type === "invalid")).toEqual([]);
    const s = summarize(lines, { minActiveSamples: 0, maxIntervalMs: 3000, samplerExitCode: code });
    expect(s.samplerStarted && s.samplerEnded).toBe(true);
    expect(s.samplesTaken).toBeGreaterThanOrEqual(2);
  }, 30000);
});
