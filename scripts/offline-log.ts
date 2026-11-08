// The offline check's pure logic (roadmap 4.4): the sampling schedule, the
// PowerShell sampler text, parsing its log, classifying addresses, and the
// pass/fail decision. Used by scripts/verify-offline.ts; tested in
// tests/offline-log.test.ts. No game text passes through here.

export const SAMPLE_INTERVAL_MS = 1000;

/**
 * The next sample slot, counted from the sampler's start time. Slots are
 * absolute, so the cost of taking a sample does not push later ones back; a
 * sample that overruns skips the slots it covered rather than doubling up.
 */
export function nextSlot(
  slot: number,
  elapsedMs: number,
  intervalMs = SAMPLE_INTERVAL_MS,
): number {
  return Math.max(slot + 1, Math.ceil(elapsedMs / intervalMs));
}

/**
 * PowerShell sampler: at each absolute slot, one SAMPLE line (slot, process
 * count, what the sample cost) and one line per socket. It holds one file
 * handle open and flushes every line, so nothing depends on winning a file
 * lock and everything written survives if it dies. It stops when `stopFile`
 * appears (the driver is done), or at `maxSeconds` as a backstop, and writes
 * an END line only then: a log without END is a sampler that died. An
 * unexpected error is logged and exits non-zero. "Nothing found" from the
 * socket lists is normal and is not an error.
 */
export function samplerScript(
  out: string,
  stopFile: string,
  maxSeconds: number,
  intervalMs = SAMPLE_INTERVAL_MS,
): string {
  const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;
  return `
$ErrorActionPreference = 'Stop'
$writer = New-Object System.IO.StreamWriter(${quote(out)}, $true)
$writer.AutoFlush = $true
try {
  $start = [DateTime]::UtcNow
  $slot = 0
  $taken = 0
  $writer.WriteLine("$($start.ToString('o')) SAMPLER START interval=${intervalMs}")
  while ($true) {
    if (Test-Path -LiteralPath ${quote(stopFile)}) { break }
    $elapsed = ([DateTime]::UtcNow - $start).TotalMilliseconds
    if ($elapsed -ge ${maxSeconds * 1000}) { break }
    $wait = ($slot * ${intervalMs}) - $elapsed
    if ($wait -gt 1) { Start-Sleep -Milliseconds ([int]$wait) }
    $t0 = [DateTime]::UtcNow
    $t = $t0.ToString('o')
    $ids = @(Get-Process -Name Afterword -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
    $lines = New-Object System.Collections.ArrayList
    if ($ids.Count) {
      $errs = $null
      $tcp = @(Get-NetTCPConnection -OwningProcess $ids -ErrorAction SilentlyContinue -ErrorVariable +errs)
      $udp = @(Get-NetUDPEndpoint -OwningProcess $ids -ErrorAction SilentlyContinue -ErrorVariable +errs)
      foreach ($e in $errs) {
        if ($e.CategoryInfo.Category -ne 'ObjectNotFound') { throw $e }
      }
      foreach ($c in $tcp) {
        [void]$lines.Add("$t TCP $($c.State) $($c.LocalAddress):$($c.LocalPort) -> $($c.RemoteAddress):$($c.RemotePort) pid=$($c.OwningProcess)")
      }
      foreach ($u in $udp) {
        [void]$lines.Add("$t UDP $($u.LocalAddress):$($u.LocalPort) pid=$($u.OwningProcess)")
      }
    }
    $cost = [int]([DateTime]::UtcNow - $t0).TotalMilliseconds
    $writer.WriteLine("$t SAMPLE slot=$slot processes=$($ids.Count) costMs=$cost")
    foreach ($l in $lines) { $writer.WriteLine($l) }
    $taken++
    $elapsed = ([DateTime]::UtcNow - $start).TotalMilliseconds
    $slot = [Math]::Max($slot + 1, [Math]::Ceiling($elapsed / ${intervalMs}))
  }
  $writer.WriteLine("$([DateTime]::UtcNow.ToString('o')) SAMPLER END samples=$taken")
} catch {
  $writer.WriteLine("$([DateTime]::UtcNow.ToString('o')) SAMPLER ERROR $($_.Exception.Message -replace '[\\r\\n]+', ' ')")
  $writer.Close()
  exit 2
}
$writer.Close()
exit 0
`;
}

export type AddressClass = "loopback" | "wildcard" | "remote" | "invalid";

function ipv4Class(address: string): AddressClass {
  const parts = address.split(".");
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p)))
    return "invalid";
  const nums = parts.map(Number);
  if (nums.some((n) => n > 255)) return "invalid";
  if (nums[0] === 127) return "loopback";
  if (nums.every((n) => n === 0)) return "wildcard";
  return "remote";
}

/** The eight 16-bit groups of an IPv6 address (dotted tail included), or null. */
function ipv6Groups(address: string): number[] | null {
  let text = address;
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    if (ipv4Class(dotted[2]) === "invalid") return null;
    const n = dotted[2].split(".").map(Number);
    text =
      dotted[1] +
      ((n[0] << 8) | n[1]).toString(16) +
      ":" +
      ((n[2] << 8) | n[3]).toString(16);
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const parse = (h: string) => (h ? h.split(":") : []);
  const head = parse(halves[0]),
    tail = halves.length === 2 ? parse(halves[1]) : [];
  if (halves.length === 1 && head.length !== 8) return null;
  if (halves.length === 2 && head.length + tail.length > 7) return null;
  const fill = 8 - head.length - tail.length;
  const groups = [...head, ...Array(fill).fill("0"), ...tail];
  if (!groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
}

/**
 * What an address from the socket tables is. Only real loopback ranges count
 * as this computer; "0.0.0.0" and "::" are "bound to no particular address",
 * not peers. IPv6-mapped IPv4 is judged by its IPv4 address. Anything that is
 * not a literal address is invalid (the tables only ever hold literals, so a
 * host name or lookalike means something is wrong), never local.
 */
export function classifyAddress(address: string): AddressClass {
  const bare = address.replace(/%[^%]*$/, "");
  if (!bare) return "invalid";
  if (!bare.includes(":")) return ipv4Class(bare);
  const groups = ipv6Groups(bare);
  if (!groups) return "invalid";
  if (groups.every((g) => g === 0)) return "wildcard";
  if (groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1)
    return "loopback";
  // ::ffff:a.b.c.d
  if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff)
    return ipv4Class(
      [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255].join("."),
    );
  return "remote";
}

export type LogLine =
  | { type: "start"; at: string }
  | { type: "end"; at: string; samples: number }
  | { type: "error"; at: string }
  | { type: "sample"; at: string; slot: number; processes: number; costMs: number }
  | { type: "stage"; at: string; chapter: number }
  | {
      type: "tcp";
      at: string;
      state: string;
      local: string;
      localPort: number;
      remote: string;
      remotePort: number;
      pid: number;
    }
  | { type: "udp"; at: string; local: string; localPort: number; pid: number }
  | { type: "comment" }
  | { type: "invalid"; text: string };

const STAMP = String.raw`\d{4}-\d{2}-\d{2}T[0-9:.]+(?:Z|[+-]\d{2}:\d{2})?`;
const patterns = {
  start: new RegExp(`^(${STAMP}) SAMPLER START\\b`),
  end: new RegExp(`^(${STAMP}) SAMPLER END samples=(\\d+)$`),
  error: new RegExp(`^(${STAMP}) SAMPLER ERROR\\b`),
  sample: new RegExp(
    `^(${STAMP}) SAMPLE slot=(\\d+) processes=(\\d+) costMs=(\\d+)$`,
  ),
  stage: new RegExp(`^(${STAMP}) STAGE chapter (\\d+) running$`),
  tcp: new RegExp(
    `^(${STAMP}) TCP (\\S+) (\\S+):(\\d+) -> (\\S+):(\\d+) pid=(\\d+)$`,
  ),
  udp: new RegExp(`^(${STAMP}) UDP (\\S+):(\\d+) pid=(\\d+)$`),
};

/** One log line. Anything unrecognised is "invalid", which fails the check. */
export function parseLine(raw: string): LogLine {
  // PowerShell writes CRLF; a stray carriage return must not change what a line means.
  const text = raw.trimEnd();
  if (!text.trim() || text.startsWith("#")) return { type: "comment" };
  let m: RegExpExecArray | null;
  if ((m = patterns.sample.exec(text)))
    return {
      type: "sample",
      at: m[1],
      slot: Number(m[2]),
      processes: Number(m[3]),
      costMs: Number(m[4]),
    };
  if ((m = patterns.tcp.exec(text)))
    return {
      type: "tcp",
      at: m[1],
      state: m[2],
      local: m[3],
      localPort: Number(m[4]),
      remote: m[5],
      remotePort: Number(m[6]),
      pid: Number(m[7]),
    };
  if ((m = patterns.udp.exec(text)))
    return {
      type: "udp",
      at: m[1],
      local: m[2],
      localPort: Number(m[3]),
      pid: Number(m[4]),
    };
  if ((m = patterns.stage.exec(text)))
    return { type: "stage", at: m[1], chapter: Number(m[2]) };
  if ((m = patterns.start.exec(text))) return { type: "start", at: m[1] };
  if ((m = patterns.end.exec(text)))
    return { type: "end", at: m[1], samples: Number(m[2]) };
  if ((m = patterns.error.exec(text))) return { type: "error", at: m[1] };
  return { type: "invalid", text };
}

export type SocketVerdict = "local" | "wildcard-bind" | "outbound" | "invalid";

/**
 * A socket's verdict. A TCP socket with a peer is judged by the peer; one with
 * no peer yet (Listen, Bound: peer 0.0.0.0:0 or [::]:0) is a local bind. UDP
 * endpoints have no peer in the table at all: loopback is local, a wildcard
 * bind is reported as such, and a bind to any other address counts as outbound
 * because it can only be for talking off this computer.
 */
export function socketVerdict(line: LogLine): SocketVerdict {
  if (line.type === "tcp") {
    const peer = classifyAddress(line.remote);
    if (peer === "invalid" || classifyAddress(line.local) === "invalid")
      return "invalid";
    if (peer === "loopback") return "local";
    if (peer === "wildcard" && line.remotePort === 0)
      return classifyAddress(line.local) === "wildcard"
        ? "wildcard-bind"
        : "local";
    return "outbound";
  }
  if (line.type === "udp") {
    const bind = classifyAddress(line.local);
    if (bind === "invalid") return "invalid";
    if (bind === "loopback") return "local";
    return bind === "wildcard" ? "wildcard-bind" : "outbound";
  }
  return "invalid";
}

export type OfflineSummary = {
  samplesTaken: number;
  activeSamples: number;
  idleSamples: number;
  socketLines: number;
  localSockets: number;
  wildcardBinds: number;
  outbound: number;
  outboundLines: string[];
  invalidLines: number;
  cost: { mean: number; p95: number; max: number };
  /** Mean time from one sample to the next. */
  meanIntervalMs: number;
  /** Largest time between samples. */
  maxIntervalMs: number;
  /** Runs of samples with no game process: each relaunch, and the start. */
  idleGaps: { count: number; longestSeconds: number; totalSeconds: number };
  samplerStarted: boolean;
  samplerEnded: boolean;
  samplerErrors: number;
  failures: string[];
};

export type OfflineLimits = {
  minActiveSamples: number;
  /** A longer silence between samples means the sampler stalled. */
  maxIntervalMs: number;
  samplerExitCode: number | null;
};

const ms = (at: string) => Date.parse(at);
const percentile = (sorted: number[], p: number) =>
  sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0;

/** Read the merged log and decide. Every way the sampler can fail is a failure. */
export function summarize(lines: string[], limits: OfflineLimits): OfflineSummary {
  const parsed = lines.map(parseLine);
  const samples = parsed.filter((l) => l.type === "sample") as Extract<LogLine, { type: "sample" }>[];
  const active = samples.filter((s) => s.processes > 0);
  const costs = samples.map((s) => s.costMs).sort((a, b) => a - b);
  const intervals = samples
    .slice(1)
    .map((s, i) => ms(s.at) - ms(samples[i].at));
  // Each stretch with no game process between two samples that had one, or
  // before the first and after the last.
  let gaps = 0,
    longest = 0,
    total = 0,
    runStart: number | null = null;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (s.processes === 0 && runStart === null)
      runStart = i ? ms(samples[i - 1].at) : ms(s.at);
    if (s.processes > 0 && runStart !== null) {
      const seconds = (ms(s.at) - runStart) / 1000;
      gaps++;
      longest = Math.max(longest, seconds);
      total += seconds;
      runStart = null;
    }
  }
  const sockets = parsed.filter((l) => l.type === "tcp" || l.type === "udp");
  const verdicts = sockets.map(socketVerdict);
  const outboundLines = sockets
    .map((l, i) => ({ l, v: verdicts[i] }))
    .filter(({ v }) => v === "outbound")
    .map(({ l }) =>
      l.type === "tcp"
        ? `TCP ${l.state} ${l.local}:${l.localPort} -> ${l.remote}:${l.remotePort}`
        : l.type === "udp"
          ? `UDP ${l.local}:${l.localPort}`
          : "",
    );
  const invalid = parsed.filter((l) => l.type === "invalid").length + verdicts.filter((v) => v === "invalid").length;
  const ended = parsed.find((l) => l.type === "end") as Extract<LogLine, { type: "end" }> | undefined;
  const errors = parsed.filter((l) => l.type === "error").length;
  const failures: string[] = [];
  const started = parsed.some((l) => l.type === "start");
  if (!started) failures.push("the sampler never started");
  if (!samples.length) failures.push("no samples were taken");
  if (errors) failures.push(`the sampler reported ${errors} error(s)`);
  if (!ended) failures.push("the sampler did not finish (no END line): it died or was killed");
  if (ended && ended.samples !== samples.length)
    failures.push(`the sampler says ${ended.samples} samples but the log has ${samples.length}`);
  if (limits.samplerExitCode !== 0)
    failures.push(`the sampler exited with code ${limits.samplerExitCode}`);
  if (invalid) failures.push(`${invalid} log line(s) could not be parsed or classified`);
  const slots = samples.map((s) => s.slot);
  if (new Set(slots).size !== slots.length) failures.push("duplicate sample slots");
  if (samples[0]?.processes > 0)
    failures.push("the game was already running before the first launch");
  if (active.length < limits.minActiveSamples)
    failures.push(`${active.length} samples with the game running, ${limits.minActiveSamples} needed`);
  const maxInterval = intervals.length ? Math.max(...intervals) : 0;
  if (maxInterval > limits.maxIntervalMs)
    failures.push(`the sampler stalled for ${(maxInterval / 1000).toFixed(1)} s`);
  if (outboundLines.length) failures.push(`${outboundLines.length} outbound socket line(s)`);
  return {
    samplesTaken: samples.length,
    activeSamples: active.length,
    idleSamples: samples.length - active.length,
    socketLines: sockets.length,
    localSockets: verdicts.filter((v) => v === "local").length,
    wildcardBinds: verdicts.filter((v) => v === "wildcard-bind").length,
    outbound: outboundLines.length,
    outboundLines: [...new Set(outboundLines)].slice(0, 40),
    invalidLines: invalid,
    cost: {
      mean: costs.length ? Math.round(costs.reduce((a, b) => a + b, 0) / costs.length) : 0,
      p95: percentile(costs, 0.95),
      max: costs[costs.length - 1] ?? 0,
    },
    meanIntervalMs: intervals.length
      ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length)
      : 0,
    maxIntervalMs: maxInterval,
    idleGaps: { count: gaps, longestSeconds: Number(longest.toFixed(1)), totalSeconds: Number(total.toFixed(1)) },
    samplerStarted: started,
    samplerEnded: !!ended,
    samplerErrors: errors,
    failures,
  };
}
