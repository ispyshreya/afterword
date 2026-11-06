import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import Wallpaper from "./engine/procedural/Wallpaper";
import { Icon, PixelSprite, appNames } from "./engine/sprites/PixelSprite";
import { useWindows, Windows } from "./engine/os/WindowManager";
import { audio, Track } from "./engine/audio/AudioEngine";
import { useGame, slotKey, GameData } from "./engine/state/store";
import { readSaves } from "./engine/state/saves";
import { chapterNames } from "./content/chapters";
import { endings, EndingId } from "./content/endings";
import { canon } from "./content/canon";
import { addSeconds, clockLabel, weekdayLabel } from "./content/dates";
import { triggers } from "./engine/systems/triggers";
import ExecutorConsole from "./console/ExecutorConsole";
import AppRouter from "./apps/AppRouter";
import Settings from "./apps/Settings/Settings";
import {
  activeSearchSelector,
  isEditable,
  shortcutFor,
} from "./engine/os/shortcuts";
import StoryEffects from "./engine/vfx/StoryEffects";
import EndingSequence from "./apps/Endings/EndingSequence";
import ContextMenu, { pinDropped } from "./engine/os/ContextMenu";
import { chatLineEvidence } from "./content/pins";
import { deductions } from "./content/deductions";
import { toolUnlocks } from "./content/chapters";
type SavedRun = { state?: Partial<GameData> } | null | undefined;
/** True when a main assignment is in progress, in memory or on disk. */
function startedSave(g: GameData, saves: Record<string, unknown>) {
  const live = (r?: Partial<GameData>) =>
    !!r && !!r.started && !r.completedWith;
  if (g.run === "main" && g.started) return live(g);
  return live((saves.autosave as SavedRun)?.state);
}
export default function App() {
  const [scale, setScale] = useState(1),
    [start, setStart] = useState(false),
    [screen, setScreen] = useState("menu"),
    [debug, setDebug] = useState(false),
    [slots, setSlots] = useState<Record<string, unknown>>({}),
    [confirmChapter, setConfirmChapter] = useState<number | null>(null),
    [confirmNew, setConfirmNew] = useState(false),
    [replay, setReplay] = useState<EndingId | null>(null);
  const g = useGame(),
    wm = useWindows();
  const open = (app: string, id = app, title = app) => {
    wm.open(
      app,
      id,
      app === "Chat"
        ? "Afterword Assist — Marcus " + (g.chapter >= 7 ? "D." : "H.")
        : title,
    );
    triggers.emit("appOpened", app);
    audio.sfx("open");
    if (app === "Case File") g.flag("consoleOpened");
  };
  useEffect(() => {
    const resize = () =>
      setScale(Math.min(innerWidth / 1280, innerHeight / 720));
    resize();
    window.addEventListener("resize", resize);
    const quit = () => g.requestQuit(true);
    window.addEventListener("afterword-quit", quit);
    void window.afterword?.getVersion().then((v) => g.setDebug(v.debug));
    void readSaves().then((s) => {
      setSlots(s);
      if ((s.autosave as { recovered?: boolean })?.recovered)
        g.toast(
          "Your last save could not be read. We restored the previous autosave.",
        );
      if (s.settings)
        useGame.setState({
          settings: { ...g.settings, ...(s.settings as object) },
        });
    });
    const timer = setInterval(() => {
      if (screen === "desktop") useGame.getState().tick();
    }, 1000);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("afterword-quit", quit);
      clearInterval(timer);
    };
  }, [screen]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const action = shortcutFor(e, {
        screen,
        ending: !!useGame.getState().ending,
        editing: isEditable(document.activeElement),
        dialog: confirmChapter !== null || confirmNew,
        startMenu: start,
        quitPrompt: g.quitRequested,
        debugAllowed: g.debug,
      });
      if (!action) return;
      e.preventDefault();
      if (action === "openNotebook") open("Notebook");
      else if (action === "toggleDebug") setDebug((v) => !v);
      else if (action === "focusSearch") {
        const box = document.querySelector(
          activeSearchSelector,
        ) as HTMLInputElement | null;
        box?.focus();
        box?.select();
      } else if (action === "closeDialog") {
        setConfirmChapter(null);
        setConfirmNew(false);
      } else if (action === "cancelQuit") g.requestQuit(false);
      else if (action === "closeStartMenu") setStart(false);
      else {
        const last = [...wm.windows]
          .filter((w) => !w.minimized)
          .sort((a, b) => b.z - a.z)[0];
        if (last) wm.close(last.id);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [
    wm.windows,
    start,
    g.debug,
    g.quitRequested,
    screen,
    confirmChapter,
    confirmNew,
  ]);
  useEffect(() => {
    const track: Track =
      g.ending === "C" || g.ending === "D"
        ? "The Lantern"
        : g.wipeSeconds !== null
          ? "Wipe"
          : g.chapter === 7
            ? "TIDEPOOL"
            : g.chapter === 6
              ? "Executor"
              : g.chapter >= 3
                ? "Undertow"
                : "Low Tide";
    audio.setTrack(
      screen === "menu" ? "Gentle Goodbye" : track,
      g.corruption / 5,
    );
  }, [g.chapter, g.wipeSeconds === null, g.ending, screen]);
  useEffect(() => {
    if (screen === "desktop" && g.chapter === 2)
      g.toast("Season 2 audio indexing complete.");
  }, [g.chapter]);
  useEffect(() => {
    audio.setVolumes({
      master: g.settings.master,
      music: g.settings.music,
      sfx: g.settings.sfx,
      ui: g.settings.sfx,
      ambience: g.settings.ambience,
      voice: g.settings.voice,
    });
  }, [g.settings]);
  const closeAllWindows = () => wm.windows.forEach((w) => wm.close(w.id));
  // Debug jumps and Chapter Select share one start path and one save slot.
  const startChapter = async (i: number) => {
    const current = useGame.getState();
    if (current.run === "main" && current.started && !current.ending)
      await current.save("autosave");
    await g.startAtChapter(i);
    closeAllWindows();
    setScreen("desktop");
    open("Chat");
  };
  useEffect(() => {
    if (g.ending !== "C" && g.ending !== "D") return;
    const timers = wm.windows.map((w, i) =>
      setTimeout(() => wm.close(w.id), i * 160),
    );
    return () => timers.forEach(clearTimeout);
  }, [g.ending]);
  const enter = () => {
    setScreen("desktop");
    open("Case File");
    open("Chat");
    g.flag("consoleOpened");
  };
  return (
    <MotionConfig reducedMotion={g.settings.reduceMotion ? "always" : "never"}>
      <main
        onPointerDown={(e) => {
          audio.start();
          if ((e.target as HTMLElement).closest("button,select,input"))
            audio.sfx("click");
        }}
        onMouseOver={(e) => {
          if ((e.target as HTMLElement).closest("button")) audio.sfx("hover");
        }}
        onContextMenu={(e) => e.preventDefault()}
        data-corruption={g.corruption}
        data-reduce-motion={g.settings.reduceMotion}
        data-reduce-flashing={g.settings.reduceFlashing}
        className={`stage text-${g.settings.textSize} ${g.settings.crt ? "crt" : ""}`}
        style={{ transform: `translate(-50%,-50%) scale(${scale})` }}
      >
        <Wallpaper
          level={g.corruption}
          paused={wm.windows.some((w) => w.maximized && !w.minimized)}
          motion={!g.settings.reduceMotion}
        />
        <div className="webcam-led" />
        {screen === "desktop" && !g.ending && (
          <>
            <div className="desktop-brand">
              <span>bramble</span> OS 3.1 <small>make yourself at home.</small>
            </div>
            <div className="desktop-icons">
              {appNames
                .slice(0, 16)
                .filter(
                  (name, i) =>
                    g.wipeSeconds === null ||
                    name === "Postbox" ||
                    i < 16 - Math.floor((300 - g.wipeSeconds) / 20),
                )
                .map((name) => (
                  <button
                    key={name}
                    className="desktop-icon"
                    onDoubleClick={() => open(name)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") open(name);
                    }}
                  >
                    <Icon name={name} size={40} />
                    <span>{name}</span>
                  </button>
                ))}
              {g.chapter === 7 &&
                g.flags.includes("listenerAppeared") &&
                ["READ_ME_LISTENER.txt", "TIDEPOOL"].map((name) => (
                  <button
                    key={name}
                    className="desktop-icon listener-icon"
                    onDoubleClick={() => open(name)}
                  >
                    <Icon name={name} size={40} />
                    <span>{name}</span>
                  </button>
                ))}
            </div>
            <aside className="sticky">
              ep 9 — DON'T let T<br />
              talk you out of it.<small>— w.</small>
            </aside>
            <ExecutorConsole open={open} />
            {g.wipeSeconds !== null && (
              <div className="wipe-bar">
                <span>REMOTE WIPE IN PROGRESS</span>
                <progress max={300} value={300 - g.wipeSeconds} />
                <strong>
                  {Math.floor(g.wipeSeconds / 60)}:
                  {String(g.wipeSeconds % 60).padStart(2, "0")}
                </strong>
                <small>
                  Local files are being removed. Drive T: remains mounted.
                </small>
              </div>
            )}
            {start && (
              <div className="start-menu">
                <h2>Wren Castellano</h2>
                <p>Bramble OS · WREN-MBP</p>
                {[
                  ...appNames.filter(
                    (n) => n !== "TIDEPOOL" || g.chapter === 7,
                  ),
                  "Chat",
                  "Case File",
                ].map((name) => (
                  <button
                    key={name}
                    onClick={() => {
                      open(name);
                      setStart(false);
                    }}
                  >
                    <Icon name={name} size={24} />
                    {name}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setScreen("menu");
                    setStart(false);
                    void g.save("autosave");
                  }}
                >
                  Contractor portal
                </button>
                <button onClick={() => g.requestQuit(true)}>
                  Save & Quit…
                </button>
              </div>
            )}
            <footer className="taskbar">
              <button className="start" onClick={() => setStart(!start)}>
                ✦ bramble
              </button>
              <button
                title="Ctrl+N"
                onDragOver={(e) => e.preventDefault()}
                onDrop={pinDropped}
                onClick={() => open("Notebook")}
              >
                <Icon name="Notebook" size={23} /> Notebook
              </button>
              <div className="task-tabs">
                {wm.windows.map((w) => (
                  <button
                    className="task-tab"
                    key={w.id}
                    onClick={() => {
                      if (w.minimized) wm.toggle(w.id, "minimized");
                      else wm.focus(w.id);
                    }}
                  >
                    <Icon name={w.app} size={21} />
                    {w.app}
                  </button>
                ))}
              </div>
              <button
                className="tray-volume"
                title="Sound settings"
                onClick={() => open("Settings")}
              >
                ◌
              </button>
              <span className="tray">
                {weekdayLabel(
                  addSeconds(canon.dates.present, g.playtimeSeconds),
                )}{" "}
                {clockLabel(addSeconds(canon.dates.present, g.playtimeSeconds))}
              </span>
            </footer>
          </>
        )}
        {screen === "menu" && (
          <div className="portal">
            <div className="portal-story">
              <div className="eyebrow">
                A DESKTOP MYSTERY ABOUT WHAT WE LEAVE BEHIND
              </div>
              <h1>
                afterword<span>.</span>
              </h1>
              <p>
                Everyone deserves
                <br />a gentle goodbye.
              </p>
              <div className="portal-bottom">
                BRAMBLE OS 3.1
                <br />
                <span>A laptop. A life. Something left unsaid.</span>
              </div>
            </div>
            <section className="portal-card">
              <PixelSprite size={80} />
              <span className="eyebrow">AFTERWORD CONTRACTOR PORTAL</span>
              <h2>
                Welcome back,
                <br />
                Executor.
              </h2>
              <p>Little things. Lasting care.</p>
              <button
                className="primary"
                disabled={!g.started || !!g.completedWith}
                onClick={() => {
                  setScreen("desktop");
                  if (!wm.windows.length) open("Case File");
                }}
              >
                Continue assignment →
              </button>
              {g.started && (
                <small className="run-status">
                  {g.completedWith
                    ? "Assignment closed. Start a new one or revisit a chapter."
                    : g.run === "select"
                      ? `Chapter Select run · ${chapterNames[g.chapter]}`
                      : `In progress · ${chapterNames[g.chapter]}`}
                </small>
              )}
              <button
                onClick={() => {
                  void readSaves().then((s) => {
                    setSlots(s);
                    if (startedSave(useGame.getState(), s)) setConfirmNew(true);
                    else setScreen("warning");
                  });
                }}
              >
                New assignment
              </button>
              <div className="portal-links">
                <button
                  onClick={() => {
                    void readSaves().then((s) => {
                      setSlots(s);
                      setScreen("load");
                    });
                  }}
                >
                  Load
                </button>
                <button onClick={() => setScreen("settings")}>Settings</button>
                <button onClick={() => setScreen("gallery")}>
                  Endings · {g.endingsSeen.length}/5
                </button>
                <button
                  disabled={!g.endingsSeen.length}
                  onClick={() => setScreen("chapters")}
                >
                  Chapter Select
                </button>
              </div>
              <small>EXEC-0419 · OFFLINE WORKSPACE · v1.0.0</small>
              <button className="bare" onClick={() => g.requestQuit(true)}>
                Quit
              </button>
            </section>
          </div>
        )}
        {screen === "warning" && (
          <div className="full-card">
            <PixelSprite size={80} />
            <h1>Before you begin.</h1>
            <p>
              Afterword contains themes of murder, addiction recovery and
              overdose.
              <br />
              No graphic violence is shown.
            </p>
            <p>
              Take your time. Your progress is saved.
              <br />
              Motion, flashing effects, text size, and audio can be changed in
              Settings.
            </p>
            <button
              className="primary"
              onClick={() => {
                g.newGame();
                closeAllWindows();
                setScreen("boot");
              }}
            >
              I’m ready →
            </button>
            <button onClick={() => setScreen("menu")}>Back</button>
          </div>
        )}
        {screen === "boot" && (
          <div className="full-card boot">
            <PixelSprite size={96} />
            <h1>afterword</h1>
            <p>Connecting to device WREN-MBP…</p>
            <div className="boot-progress" />
            <div className="onboarding-quote">
              “Everyone deserves a gentle goodbye. Even their data.”
              <small>Afterword · Executor onboarding</small>
            </div>
            <div className="login-tile">
              <span>WC</span>
              <div>
                Wren Castellano<small>Password reset by Afterword</small>
              </div>
            </div>
            <button className="primary" onClick={enter}>
              Enter Bramble OS →
            </button>
          </div>
        )}
        {screen === "settings" && (
          <div className="full-card menu-page settings-page">
            <button onClick={() => setScreen("menu")}>
              ← Contractor portal
            </button>
            <Settings />
          </div>
        )}
        {["gallery", "chapters", "load"].includes(screen) && (
          <div className="full-card menu-page">
            <button onClick={() => setScreen("menu")}>
              ← Contractor portal
            </button>
            <h1>
              {screen === "gallery"
                ? "What we leave behind."
                : screen === "chapters"
                  ? "Chapter Select"
                  : "Load assignment"}
            </h1>
            {screen === "gallery" ? (
              <div className="ending-grid">
                {Object.entries(endings).map(([id, e]) => (
                  <article
                    className={
                      g.endingsSeen.includes(id as EndingId) ? "unlocked" : ""
                    }
                    key={id}
                  >
                    <PixelSprite size={48} corrupt={id === "A"} />
                    <small>
                      {g.endingsSeen.includes(id as EndingId)
                        ? "DISCOVERED"
                        : "UNDISCOVERED"}
                    </small>
                    <h2>
                      {g.endingsSeen.includes(id as EndingId)
                        ? e.title
                        : "????"}
                    </h2>
                    <p>{e.hint}</p>
                    {g.flags.includes("endingNoHints_" + id) && (
                      <small>Without Professor</small>
                    )}
                    {g.endingsSeen.includes(id as EndingId) && (
                      <button onClick={() => setReplay(id as EndingId)}>
                        Remember
                      </button>
                    )}
                  </article>
                ))}
              </div>
            ) : screen === "chapters" ? (
              <div className="chapter-list">
                <p>
                  Each chapter starts a separate run with everything a normal
                  playthrough would have found by then. Your assignment save is
                  never changed.
                </p>
                {chapterNames.map((name, i) => (
                  <button key={name} onClick={() => setConfirmChapter(i)}>
                    {i} · {name}
                  </button>
                ))}
              </div>
            ) : (
              [1, 2, 3].map((i) => {
                const slot = slots["slot" + i] as {
                  state?: {
                    chapter: number;
                    playtimeSeconds: number;
                    corruption: number;
                  };
                  savedAt?: string;
                } | null;
                return (
                  <article className="save-slot" key={i}>
                    <div className="save-preview">
                      <Wallpaper
                        level={slot?.state?.corruption || 0}
                        motion={false}
                      />
                    </div>
                    <h2>Slot {i}</h2>
                    <p>
                      {slot?.state
                        ? `${chapterNames[slot.state.chapter]} · ${Math.floor(slot.state.playtimeSeconds / 60)} min · ${slot.savedAt ? new Date(slot.savedAt).toLocaleString() : ""}`
                        : "Empty slot"}
                    </p>
                    <button
                      disabled={!slot}
                      onClick={() => {
                        if (g.load(slot)) {
                          closeAllWindows();
                          if (useGame.getState().completedWith)
                            g.toast("That assignment is already closed.");
                          else setScreen("desktop");
                        }
                      }}
                    >
                      Load
                    </button>
                  </article>
                );
              })
            )}
          </div>
        )}
        {screen === "desktop" &&
          (!g.ending || g.ending === "C" || g.ending === "D") && (
            <Windows wm={wm}>
              {(w) => <AppRouter app={w.app} id={w.id} open={open} />}
            </Windows>
          )}
        {g.ending && !replay && (
          <EndingSequence
            id={g.ending}
            onDone={() => {
              // The run is finished: back to the portal, never into the run.
              const run = useGame.getState().run;
              useGame.setState({ ending: null });
              void useGame.getState().save("autosave");
              closeAllWindows();
              setScreen(run === "select" ? "chapters" : "menu");
            }}
            onReturn={() => {
              const run = useGame.getState().run;
              void readSaves().then((s) => {
                const checkpoint = s[slotKey("chapter5", run)];
                if (!checkpoint || !g.load(checkpoint)) {
                  useGame.setState({ ending: null, completedWith: null });
                  g.advance(5);
                }
                useGame.setState({ run });
                setScreen("desktop");
              });
            }}
          />
        )}
        {replay && (
          <EndingSequence
            id={replay}
            replay
            onDone={() => setReplay(null)}
            onReturn={() => setReplay(null)}
          />
        )}
        {confirmChapter !== null && (
          <div className="modal-overlay">
            <section
              className="dialog"
              role="dialog"
              aria-label="Start chapter"
            >
              <PixelSprite size={64} />
              <h2>
                Start Chapter {confirmChapter} · {chapterNames[confirmChapter]}?
              </h2>
              <p>
                This starts a separate run. Your assignment save stays as it is.
              </p>
              <button onClick={() => setConfirmChapter(null)}>Cancel</button>
              <button
                className="primary"
                onClick={() => {
                  const i = confirmChapter;
                  setConfirmChapter(null);
                  void startChapter(i);
                }}
              >
                Start chapter
              </button>
            </section>
          </div>
        )}
        {confirmNew && (
          <div className="modal-overlay">
            <section
              className="dialog"
              role="dialog"
              aria-label="New assignment"
            >
              <PixelSprite size={64} />
              <h2>Start a new assignment?</h2>
              <p>
                Your assignment in progress will be replaced. Endings you have
                found stay in the gallery.
              </p>
              <button onClick={() => setConfirmNew(false)}>Keep it</button>
              <button
                className="primary"
                onClick={() => {
                  setConfirmNew(false);
                  setScreen("warning");
                }}
              >
                Start over
              </button>
            </section>
          </div>
        )}
        {screen === "desktop" && !g.ending && (
          <>
            <StoryEffects />
            <ContextMenu />
          </>
        )}
        {g.toastText && (
          <div className="toast">
            <PixelSprite size={30} />
            <span>{g.toastText}</span>
          </div>
        )}
        {g.quitRequested && (
          <div className="modal-overlay">
            <section className="dialog">
              <PixelSprite size={64} />
              <h2>Are you sure?</h2>
              <p>Progress is saved.</p>
              <button onClick={() => g.requestQuit(false)}>Keep working</button>
              <button
                className="primary"
                onClick={() => {
                  void g.save("autosave").then(() => window.afterword?.quit());
                }}
              >
                Save & Quit
              </button>
            </section>
          </div>
        )}
        {debug && g.debug && (
          <div className="debug-panel">
            <h2>Executor debug</h2>
            <button onClick={() => setDebug(false)}>Close</button>
            {chapterNames.map((n, i) => (
              <button
                key={n}
                onClick={() => {
                  void startChapter(i);
                }}
              >
                {i} {n}
              </button>
            ))}
            <button
              onClick={() => {
                const d = deductions.find(
                  (d) =>
                    d.chapter === g.chapter &&
                    !g.deductionsSolved.includes(d.id),
                );
                if (d) {
                  d.slots
                    .filter((s) => s.type === "card")
                    .forEach((s) => {
                      if (chatLineEvidence.has(s.answer))
                        g.sayEvidence(s.answer);
                      g.pin(s.answer);
                    });
                  g.solve(
                    d.id,
                    d.slots.map((s) => s.answer),
                  );
                }
              }}
            >
              Solve current deduction
            </button>
            <button
              onClick={() =>
                useGame.setState({ toolsUnlocked: Object.keys(toolUnlocks) })
              }
            >
              Unlock all tools
            </button>
            <label>
              Corruption
              <input
                type="range"
                min="0"
                max="5"
                value={g.corruption}
                onChange={(e) =>
                  useGame.setState({ corruption: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Toggle flag
              <input
                aria-label="Debug toggle flag"
                placeholder="flag name + Enter"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const value = e.currentTarget.value;
                    useGame.setState((s) => ({
                      flags: s.flags.includes(value)
                        ? s.flags.filter((f) => f !== value)
                        : [...s.flags, value],
                    }));
                    e.currentTarget.value = "";
                  }
                }}
              />
            </label>
            <button
              onClick={() =>
                useGame.setState({
                  chapterSeconds: 21,
                  mountSeconds: 181,
                  playtimeSeconds: g.playtimeSeconds + 900,
                  wipeSeconds: g.wipeSeconds !== null ? 1 : null,
                })
              }
            >
              Skip timers
            </button>
            <button onClick={() => g.mount()}>Mount T:</button>
            <button onClick={() => g.startWipe()}>Wipe</button>
            {Object.keys(endings).map((id) => (
              <button key={id} onClick={() => g.setEnding(id as EndingId)}>
                Ending {id}
              </button>
            ))}
            <pre>
              {triggers.log
                .slice(-8)
                .map((e) => `${e.type}: ${e.id || ""}`)
                .join("\n")}
            </pre>
          </div>
        )}
      </main>
    </MotionConfig>
  );
}
