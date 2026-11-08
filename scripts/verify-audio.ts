/**
 * Renders the real audio graph offline in Electron (OfflineAudioContext)
 * and checks the mix: nothing clips with every slider at 100, voice blips
 * sit above the music, UI clicks stay subtle, every track and ambience
 * layer makes sound, and a track change cross-fades without a drop-out.
 * Run with: npm run test:audio
 */
import { _electron as electron, ElectronApplication } from "@playwright/test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

type Levels = {
  peak: number;
  peakDb: number;
  rmsDb: number;
  maxWindowDb: number;
  minWindowDb: number;
  windows: number[];
};
type Report = Record<string, Levels | Record<string, Levels>>;

const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures.push(label);
};
const f1 = (n: number) => n.toFixed(1);

async function render(): Promise<Report> {
  const [{ createServer }, { default: react }] = await Promise.all([
    import("vite"),
    import("@vitejs/plugin-react"),
  ]);
  delete process.env.ELECTRON_RUN_AS_NODE;
  const scratch = await mkdtemp(join(tmpdir(), "afterword-audio-"));
  const server = await createServer({
    configFile: false,
    plugins: [react()],
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0 },
    cacheDir: join(scratch, ".vite"),
  });
  server.middlewares.use("/__audio", (_req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end("<!doctype html><html><body></body></html>");
  });
  let app: ElectronApplication | undefined;
  try {
    await server.listen();
    const address = server.httpServer!.address();
    if (!address || typeof address === "string")
      throw new Error("No local preview port");
    const helper = join(scratch, "main.cjs");
    await writeFile(
      helper,
      `const {app,BrowserWindow}=require('electron'); app.whenReady().then(()=>{const w=new BrowserWindow({width:400,height:300,show:false,webPreferences:{backgroundThrottling:false}});w.loadURL(process.env.AFTERWORD_AUDIO_URL)});app.on('window-all-closed',()=>app.quit());`,
    );
    app = await electron.launch({
      args: [helper],
      env: {
        ...process.env,
        AFTERWORD_AUDIO_URL: `http://127.0.0.1:${address.port}/__audio`,
      } as Record<string, string>,
    });
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.waitForLoadState("domcontentloaded");
    const report = (await page.evaluate(
      async (path) => (await import(path)).runAll(),
      "/src/engine/audio/offline.ts",
    )) as Report;
    if (errors.length) throw new Error("Renderer errors: " + errors.join("; "));
    await writeFile(
      join(scratch, "audio-levels.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(`Levels written to ${join(scratch, "audio-levels.json")}`);
    return report;
  } finally {
    if (app) await app.close();
    await server.close();
  }
}

async function run() {
  const r = await render();
  const group = (k: string) => r[k] as Record<string, Levels>;
  const one = (k: string) => r[k] as Levels;

  for (const [label, l] of Object.entries(group("tracks"))) {
    console.log(
      `  ${label}: peak ${f1(l.peakDb)} dBFS, rms ${f1(l.rmsDb)} dBFS, loudest 400 ms ${f1(l.maxWindowDb)}`,
    );
    check(l.peak < 1, `${label} at full volume stays below 0 dBFS`);
    check(l.rmsDb > -60, `${label} is audible`);
  }
  const loud = Object.values(group("tracks"))
    .filter((_, i) => i !== 4)
    .map((l) => l.rmsDb);
  check(
    Math.max(...loud) - Math.min(...loud) < 9,
    `melodic tracks are level-matched within 9 dB (spread ${f1(Math.max(...loud) - Math.min(...loud))} dB)`,
  );
  for (const [label, l] of Object.entries(group("ambience"))) {
    console.log(
      `  ${label}: peak ${f1(l.peakDb)} dBFS, rms ${f1(l.rmsDb)} dBFS`,
    );
    check(l.peak < 1 && l.rmsDb > -80, `${label} plays and stays below 0 dBFS`);
    check(l.peakDb < -15, `${label} stays a quiet bed with no start-up burst`);
  }
  for (const [name, l] of Object.entries(group("sfx")))
    check(
      l.peak < 1 && l.peakDb > -70,
      `sound ${name} plays and stays below 0 dBFS (peak ${f1(l.peakDb)})`,
    );
  for (const [label, l] of Object.entries(group("stress"))) {
    console.log(`  stress with ${label}: peak ${f1(l.peakDb)} dBFS`);
    check(
      l.peak < 1,
      `everything at once at max volume with ${label} never clips`,
    );
  }
  const voice = one("voiceAlone"),
    music = one("musicAlone");
  console.log(
    `  voice at 100: peak ${f1(voice.peakDb)}, loudest ${f1(voice.maxWindowDb)}; music at 100: peak ${f1(music.peakDb)}, loudest ${f1(music.maxWindowDb)}`,
  );
  check(
    voice.maxWindowDb > music.maxWindowDb + 3,
    "voice blips sit above the music at equal sliders",
  );
  const turns = one("speakerTurns"),
    turnsStress = one("speakerTurnsStress");
  console.log(
    `  speaker-by-speaker transcript: peak ${f1(turns.peakDb)}, loudest ${f1(turns.maxWindowDb)}; with everything at 100: peak ${f1(turnsStress.peakDb)}`,
  );
  check(
    turns.peak < 1 && turns.maxWindowDb > music.maxWindowDb + 3,
    "per-speaker transcript voices play above the music and never clip",
  );
  check(
    turnsStress.peak < 1,
    "per-speaker voices with every slider at 100 never clip",
  );
  const dv = one("defaultsVoice"),
    dm = one("defaultsMusic");
  console.log(
    `  default sliders: voice loudest ${f1(dv.maxWindowDb)}, music loudest ${f1(dm.maxWindowDb)}`,
  );
  check(
    dv.maxWindowDb > dm.maxWindowDb + 6,
    "voice blips sit above the music at default sliders",
  );
  const click = one("clickAlone");
  const sfxPeaks = Object.entries(group("sfx"))
    .filter(
      ([n]) =>
        ![
          "click",
          "hover",
          "led",
          "typing",
          "beep",
          "wipe",
          "doubleClick",
        ].includes(n),
    )
    .map(([, l]) => l.peakDb);
  const median = sfxPeaks.sort((a, b) => a - b)[
    Math.floor(sfxPeaks.length / 2)
  ];
  console.log(
    `  click peak ${f1(click.peakDb)} dBFS; median effect peak ${f1(median)} dBFS`,
  );
  check(click.peakDb < median, "UI clicks are quieter than the typical effect");
  check(click.peakDb < voice.peakDb - 6, "UI clicks sit well under the voices");
  const xf = one("crossfade");
  const during = xf.windows.slice(Math.floor(4 / 0.4), Math.ceil(10 / 0.4));
  console.log(`  cross-fade: quietest window ${f1(Math.min(...during))} dB`);
  check(
    Math.min(...during) > -45,
    "a track change cross-fades without a drop-out",
  );
  if (failures.length) {
    console.error(`${failures.length} audio checks failed`);
    process.exitCode = 1;
  } else console.log("PASS all offline audio checks");
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
