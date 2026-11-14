import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import Wallpaper from "./art-next/Wallpaper";
import { PixelSprite } from "./art-next/PixelSprite";
import {
  notePress,
  useWindows,
  Windows,
  type OpenApp,
} from "./engine/os/WindowManager";
import { startDrip } from "./engine/os/cursors";
import { audio, Track } from "./engine/audio/AudioEngine";
import { useGame, slotKey, GameData } from "./engine/state/store";
import { isWatched } from "./engine/systems/watch";
import { readSaves } from "./engine/state/saves";
import { chapterNames, CHECKPOINT_CHAPTER, musicFor } from "./content/chapters";
import { persona } from "./content/chat";
import { startChatPacer } from "./engine/systems/chatPacer";
import { startClock } from "./engine/systems/clock";
import {
  flushPlaytest,
  loadPlaytest,
  startPlaytestRecorder,
} from "./engine/systems/playtestRecorder";
import { endings, EndingId } from "./content/endings";
import ExecutorConsole from "./console/ExecutorConsole";
import AppRouter, { preloadApps } from "./apps/AppRouter";
import Settings from "./apps/Settings/Settings";
import About, { useAppVersion } from "./apps/About/About";
import { isEditable, shortcutFor } from "./engine/os/shortcuts";
import { focusActiveSearch } from "./engine/os/searchFocus";
import StoryEffects from "./engine/vfx/StoryEffects";
import ClimaxLayer, { ClimaxTint } from "./engine/vfx/ClimaxLayer";
import GhostCursor from "./engine/vfx/GhostCursor";
import CrashReboot from "./engine/vfx/CrashReboot";
import { climaxExit, climaxStage } from "./engine/vfx/climax";
import { WallpaperFlicker } from "./engine/vfx/Layers";
import ColdOpen from "./engine/os/ColdOpen";
import BootSequence, { SLIDE_UP_MS } from "./engine/os/BootSequence";
import { onboardingVideo } from "./content/media";
import EndingSequence from "./apps/Endings/EndingSequence";
import ContextMenu from "./engine/os/ContextMenu";
import Desktop from "./engine/os/Desktop";
import StartMenu from "./engine/os/StartMenu";
import Taskbar from "./engine/os/Taskbar";
import Dialog from "./engine/os/Dialog";
import DebugPanel from "./engine/os/DebugPanel";
import { nextSetPiece, trailerAllowed } from "./engine/os/trailer";
import {
  setChatVisible,
  startChatNotices,
  Toasts,
  useNotices,
  WipeBar,
} from "./engine/os/Notifications";
import { setLookingAt, startNews } from "./engine/systems/news";
import { NewsDescriptions } from "./engine/os/NewsDot";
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
    [replay, setReplay] = useState<EndingId | null>(null),
    [trailerOk, setTrailerOk] = useState(false),
    [trailer, setTrailer] = useState(false),
    [loop, setLoop] = useState(false),
    // The fake crash at the end of the wipe has played for this ending.
    [rebooted, setRebooted] = useState(false),
    // What to do once the boot sequence hands over to the desktop.
    [afterBoot, setAfterBoot] = useState<{ run: () => void } | null>(null),
    [entering, setEntering] = useState(false);
  const version = useAppVersion();
  const g = useGame(),
    wm = useWindows();
  const open: OpenApp = (app, id = app, title = app, origin) => {
    wm.open(app, id, app === "Chat" ? persona(g.chapter).title : title, origin);
    g.seenApp(app);
    g.fire({ type: "appOpened", id: app });
    audio.sfx("open");
  };
  // A stable handle on `open` for the windows' apps, so a re-render of the
  // shell (focus, drag, a new window) doesn't re-render every app body.
  const openRef = useRef(open);
  openRef.current = open;
  const stableOpen = useCallback<OpenApp>(
    (...args) => openRef.current(...args),
    [],
  );
  useEffect(() => startChatPacer(), []);
  useEffect(() => startChatNotices(), []);
  useEffect(() => startNews(), []);
  // The opt-in playtest log (Settings): counts only while the desktop is up.
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => {
    void readSaves().then((s) => loadPlaytest(s.playtest));
    return startPlaytestRecorder(() => screenRef.current === "desktop");
  }, []);
  // New things arriving in the app in front don't dot its icon.
  const wmRef = useRef(wm);
  wmRef.current = wm;
  useEffect(() => setLookingAt(() => wmRef.current.frontApp()), []);
  // Marcus's lines are read while his window is on screen; otherwise they
  // are announced (Notifications.tsx) and counted as unread.
  const chatVisible =
    screen === "desktop" &&
    !g.ending &&
    wm.windows.some((w) => w.app === "Chat" && !w.minimized);
  useEffect(() => setChatVisible(chatVisible), [chatVisible]);
  /** Open the chat with one of its lines in view (a chat toast). */
  const openChatAt = (index: number) => {
    useNotices.setState({ jumpTo: index });
    open("Chat");
  };
  // Load app code in idle time once the desktop is up, so windows open instantly.
  useEffect(() => {
    if (screen !== "desktop") return;
    const timer = setTimeout(() => void preloadApps(), 1500);
    return () => clearTimeout(timer);
  }, [screen]);
  // From corruption level 4 the arrow cursor drips (spec section 4).
  const dripping = g.corruption >= 4 && !g.settings.reduceMotion;
  useEffect(() => (dripping ? startDrip() : undefined), [dripping]);
  useEffect(() => {
    const resize = () =>
      setScale(Math.min(innerWidth / 1280, innerHeight / 720));
    resize();
    window.addEventListener("resize", resize);
    const quit = () => g.requestQuit(true);
    window.addEventListener("afterword-quit", quit);
    void window.afterword?.getVersion().then((v) => {
      g.setDebug(v.debug);
      setTrailerOk(trailerAllowed(v));
    });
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
    const stopClock = startClock(
      () => useGame.getState().tick(),
      () => screen === "desktop",
    );
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("afterword-quit", quit);
      stopClock();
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
        trailerAllowed: trailerOk,
      });
      if (!action) return;
      e.preventDefault();
      if (action === "openNotebook") open("Notebook");
      else if (action === "toggleDebug") setDebug((v) => !v);
      else if (action === "toggleTrailer") setTrailer((v) => !v);
      else if (action === "toggleLoop") setLoop((v) => !v);
      else if (action === "nextSetPiece")
        setReplay((cur) =>
          nextSetPiece(Object.keys(endings) as EndingId[], cur),
        );
      else if (action === "focusSearch") focusActiveSearch();
      else if (action === "closeDialog") {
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
    trailerOk,
    g.quitRequested,
    screen,
    confirmChapter,
    confirmNew,
  ]);
  useEffect(() => {
    const track: Track = musicFor(g);
    const portal = [
      "menu",
      "coldopen",
      "boot",
      "warning",
      "settings",
      "chapters",
    ].includes(screen);
    // The portal and boot stay sweet; on the laptop, tension follows corruption.
    audio.setTrack(
      portal ? "Gentle Goodbye" : track,
      portal ? 0 : g.corruption / 5,
    );
  }, [g.chapter, g.corruption, g.wipeSeconds === null, g.ending, screen]);
  // The fan works harder while the laptop is watched (desktop only).
  const watched = useGame(isWatched);
  useEffect(() => {
    audio.setWatched(watched && screen === "desktop" && !g.ending);
  }, [watched, screen, g.ending]);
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
  // An ending in which the wipe completes crashes and reboots into its
  // epilogue once; every other ending goes straight to its own sequence.
  const crashing =
    !!g.ending && !replay && !rebooted && climaxExit(g.ending) === "crash";
  useEffect(() => {
    if (!g.ending) setRebooted(false);
  }, [g.ending]);
  /**
   * Enter the laptop from the portal: the boot sequence (set piece 1) plays
   * every time, then `then` runs on the desktop.
   */
  const boot = (then: () => void = () => {}) => {
    setAfterBoot({ run: then });
    setScreen("boot");
  };
  /**
   * A new assignment opens with the cold open (O1), then the boot sequence.
   * Loads and Chapter Select go straight to the boot sequence.
   */
  const coldOpenThen = (then: () => void) => {
    setAfterBoot({ run: then });
    setScreen("coldopen");
  };
  const booted = () => {
    if (!g.settings.bootSeen) g.setting("bootSeen", true);
    setScreen("desktop");
    afterBoot?.run();
    setAfterBoot(null);
    // The desktop slides up as the login screen leaves.
    setEntering(true);
    setTimeout(() => setEntering(false), SLIDE_UP_MS + 200);
  };
  // Debug jumps and Chapter Select share one start path and one save slot.
  // Chapter Select comes from the portal, so it boots the laptop first.
  const startChapter = async (i: number, fromPortal = false) => {
    const current = useGame.getState();
    if (current.run === "main" && current.started && !current.ending)
      await current.save("autosave");
    await g.startAtChapter(i);
    closeAllWindows();
    if (fromPortal) boot(() => open("Chat"));
    else {
      setScreen("desktop");
      open("Chat");
    }
  };
  /** The good endings close every window, one after another. */
  const closeWindowsInSequence = (staggerMs: number) => {
    const open = [...wm.windows].sort((a, b) => b.z - a.z);
    open.forEach((w, i) => setTimeout(() => wm.close(w.id), i * staggerMs));
    return open.length;
  };
  /** A new assignment: the case, the supervisor, then onboarding in Reel. */
  const firstDesktop = () => {
    open("Case File");
    open("Chat");
    open("Reel", onboardingVideo.id, "Reel");
  };
  return (
    <MotionConfig reducedMotion={g.settings.reduceMotion ? "always" : "never"}>
      <main
        onPointerDown={(e) => {
          notePress(e.clientX, e.clientY);
          const target = e.target as HTMLElement;
          if (start && !target.closest(".start-menu, .taskbar .start"))
            setStart(false);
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
        data-watched={
          (watched && screen === "desktop" && !g.ending) || undefined
        }
        data-entering={entering || undefined}
        data-climax={
          (screen === "desktop" && !g.ending && climaxStage(g.wipeSeconds)) ||
          undefined
        }
        className={`stage text-${g.settings.textSize} ${g.settings.crt ? "crt" : ""} ${trailerOk && trailer ? "trailer-mode" : ""}`}
        style={{ transform: `translate(-50%,-50%) scale(${scale})` }}
      >
        <Wallpaper
          level={g.corruption}
          paused={wm.windows.some((w) => w.maximized && !w.minimized)}
          motion={!g.settings.reduceMotion}
        />
        {screen === "desktop" && !g.ending && <WallpaperFlicker />}
        {screen === "desktop" && !g.ending && <ClimaxTint />}
        {/* The camera notch and its light, on every screen. */}
        <div className="webcam-notch" aria-hidden="true">
          <span className="webcam-lens" />
        </div>
        <div className="webcam-led" aria-hidden="true" />
        {screen === "desktop" && !g.ending && (
          <>
            <NewsDescriptions />
            <Desktop open={open} />
            <ExecutorConsole open={open} />
            <WipeBar />
            {start && (
              <StartMenu
                open={open}
                onClose={() => setStart(false)}
                onPortal={() => {
                  setScreen("menu");
                  void g.save("autosave");
                }}
              />
            )}
            <Taskbar
              wm={wm}
              open={open}
              onToggleStart={() => setStart(!start)}
            />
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
                  const empty = !wm.windows.length;
                  boot(() => {
                    if (empty) open("Case File");
                  });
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
                <button className="wide" onClick={() => setScreen("about")}>
                  About &amp; credits
                </button>
              </div>
              <small>EXEC-0419 · OFFLINE WORKSPACE · v{version}</small>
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
                coldOpenThen(firstDesktop);
              }}
            >
              I’m ready →
            </button>
            <button onClick={() => setScreen("menu")}>Back</button>
          </div>
        )}
        {screen === "coldopen" && (
          <ColdOpen
            reduceMotion={g.settings.reduceMotion}
            onDone={() => setScreen("boot")}
          />
        )}
        {screen === "boot" && (
          <BootSequence
            skippable={g.settings.bootSeen}
            reduceMotion={g.settings.reduceMotion}
            onDone={booted}
          />
        )}
        {screen === "settings" && (
          <div className="full-card menu-page settings-page">
            <button onClick={() => setScreen("menu")}>
              ← Contractor portal
            </button>
            <Settings />
          </div>
        )}
        {screen === "about" && (
          <div className="full-card menu-page about-page">
            <button onClick={() => setScreen("menu")}>
              ← Contractor portal
            </button>
            <About version={version} />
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
                    {g.noHintEndings.includes(id as EndingId) && (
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
                          else boot();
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
              {(w) => <AppRouter app={w.app} id={w.id} open={stableOpen} />}
            </Windows>
          )}
        {crashing && (
          <CrashReboot
            reduceMotion={g.settings.reduceMotion}
            reduceFlashing={g.settings.reduceFlashing}
            onDone={() => setRebooted(true)}
          />
        )}
        {g.ending && !replay && !crashing && (
          <EndingSequence
            id={g.ending}
            onCloseWindows={closeWindowsInSequence}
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
                  g.advance(CHECKPOINT_CHAPTER);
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
            onDone={() => {
              // Trailer loop: the same set piece plays again.
              const again = trailerOk && trailer && loop ? replay : null;
              setReplay(null);
              if (again) setTimeout(() => setReplay(again), 0);
            }}
            onReturn={() => setReplay(null)}
          />
        )}
        {confirmChapter !== null && (
          <Dialog
            label="Start chapter"
            title={`Start Chapter ${confirmChapter} · ${chapterNames[confirmChapter]}?`}
            body="This starts a separate run. Your assignment save stays as it is."
            cancel={{ label: "Cancel", onClick: () => setConfirmChapter(null) }}
            confirm={{
              label: "Start chapter",
              onClick: () => {
                const i = confirmChapter;
                setConfirmChapter(null);
                void startChapter(i, true);
              },
            }}
          />
        )}
        {confirmNew && (
          <Dialog
            label="New assignment"
            title="Start a new assignment?"
            body="Your assignment in progress will be replaced. Endings you have found stay in the gallery."
            cancel={{ label: "Keep it", onClick: () => setConfirmNew(false) }}
            confirm={{
              label: "Start over",
              onClick: () => {
                setConfirmNew(false);
                setScreen("warning");
              },
            }}
          />
        )}
        {screen === "desktop" && !g.ending && (
          <>
            <StoryEffects open={open} />
            <ClimaxLayer wm={wm} />
            <GhostCursor />
            <ContextMenu />
          </>
        )}
        <Toasts
          chat={screen === "desktop" && !g.ending}
          onOpenChat={openChatAt}
        />
        {g.quitRequested && (
          <Dialog
            title="Are you sure?"
            body="Progress is saved."
            cancel={{
              label: "Keep working",
              onClick: () => g.requestQuit(false),
            }}
            confirm={{
              label: "Save & Quit",
              onClick: () => {
                void Promise.all([g.save("autosave"), flushPlaytest()]).then(
                  () => window.afterword?.quit(),
                );
              },
            }}
          />
        )}
        {debug && g.debug && (
          <DebugPanel
            onClose={() => setDebug(false)}
            startChapter={startChapter}
          />
        )}
      </main>
    </MotionConfig>
  );
}
