import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { appItems, viewOf } from "../../content/visibility";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { browserHistory } from "../../content/browser";
import AttachPicker from "../../engine/os/AttachPicker";
import { keyRecordingId } from "../../content";
import { clock, pageAt, pageUrl, videoProfile } from "../../content/media";
import Scene from "../../engine/procedural/Scene";
import type { OpenApp } from "../../engine/os/WindowManager";
import { useSearchReport } from "../../engine/os/useSearchReport";
import {
  activeTab,
  canOpenTab,
  closeTab,
  current as currentVisit,
  MAX_TABS,
  neighbourTab,
  OFFLINE,
  openTab,
  startTabs,
  step as stepTab,
  switchTab,
  Tab,
  Tabs,
  visit,
  Visit,
} from "./tabs";

const HOME = "lowtidepod.com";
export default function Driftwood({
  initialPage = "web_lowtide",
  open,
}: {
  initialPage?: string;
  /** Opens other apps (a page's video plays in Reel). */
  open?: OpenApp;
}) {
  const g = useGame(),
    [query, setQuery] = useState(""),
    [mode, setMode] = useState("Bookmarks"),
    [attached, setAttached] = useState<string[]>([]),
    [tip, setTip] = useState("");
  const pages = appItems("Driftwood", viewOf(g)),
    filtered = pages.filter((i) =>
      `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
    ),
    // History, newest first. A visit to a page the player can't see yet is
    // left out; visits with no cached copy open the offline page.
    visits = browserHistory
      .filter((v) => !v.contentId || pages.some((p) => p.id === v.contentId))
      .reverse();
  // Each tab keeps its own page and Back/Forward trail ("offline" is the
  // lost-at-sea page).
  const [tabs, setTabs] = useState<Tabs>(() => {
      const first = pages.find((p) => p.id === initialPage);
      return startTabs({
        id: initialPage,
        url: first ? pageUrl(first) : HOME,
      });
    }),
    tab = activeTab(tabs),
    here = currentVisit(tab),
    selected = here.id,
    [url, setUrl] = useState(here.url);
  const current = pages.find((i) => i.id === selected),
    // A clip embedded in the page. Every page with one shows the same
    // player card, whatever the page is.
    video = current ? videoProfile(current) : null;
  useSearchReport("Driftwood", query);
  /** Switch to a new tab state and put its page's address in the bar. */
  function apply(next: Tabs) {
    setTabs(next);
    setUrl(currentVisit(activeTab(next)).url);
  }
  /** Show a page (or the offline page) in the active tab, or in a new one. */
  function show(id: string, address: string, inNewTab = false) {
    const v: Visit = { id, url: address };
    if (inNewTab && !canOpenTab(tabs)) {
      g.toast(`Driftwood keeps up to ${MAX_TABS} tabs open.`);
      return;
    }
    apply(inNewTab ? openTab(tabs, v) : visit(tabs, v));
    if (id !== OFFLINE) g.openEvidence(id);
  }
  /** The address bar loads exact cached addresses only. */
  function navigate(value: string) {
    const page = pageAt(pages, value);
    show(page?.id || OFFLINE, value);
  }
  function newTab() {
    const home = pageAt(pages, HOME);
    show(home?.id || OFFLINE, HOME, true);
  }
  /** Ctrl/Cmd-click or middle-click opens a link in a new tab. */
  const wantsNewTab = (e: React.MouseEvent) =>
    e.ctrlKey || e.metaKey || e.button === 1;
  const tabLabel = (t: Tab) => {
    const v = currentVisit(t);
    return pages.find((p) => p.id === v.id)?.title ?? "Lost at sea";
  };
  return (
    <div className="app-list-layout">
      <nav
        className="browser-tabs"
        aria-label="Open pages"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          if (!(e.target as HTMLElement).classList.contains("browser-tab"))
            return;
          e.preventDefault();
          const key = neighbourTab(tabs, e.key === "ArrowLeft" ? -1 : 1),
            nav = e.currentTarget;
          apply(switchTab(tabs, key));
          requestAnimationFrame(() =>
            nav.querySelector<HTMLElement>(`[data-tab="${key}"]`)?.focus(),
          );
        }}
      >
        {tabs.tabs.map((t) => {
          const label = tabLabel(t),
            on = t.key === tabs.active;
          return (
            <div className={`browser-tab-wrap${on ? " on" : ""}`} key={t.key}>
              <button
                type="button"
                className="browser-tab"
                data-tab={t.key}
                aria-current={on ? "page" : undefined}
                title={label}
                onClick={() => apply(switchTab(tabs, t.key))}
                onAuxClick={(e) => {
                  if (e.button === 1) apply(closeTab(tabs, t.key));
                }}
              >
                {label}
              </button>
              {tabs.tabs.length > 1 && (
                <button
                  type="button"
                  className="tab-close"
                  aria-label={`Close tab: ${label}`}
                  title="Close tab"
                  onClick={() => apply(closeTab(tabs, t.key))}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          className="tab-new"
          aria-label="New tab"
          title={canOpenTab(tabs) ? "New tab" : `Up to ${MAX_TABS} tabs`}
          disabled={!canOpenTab(tabs)}
          onClick={newTab}
        >
          +
        </button>
      </nav>
      <form
        className="app-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(url);
        }}
      >
        <button
          type="button"
          title="Back"
          aria-label="Back"
          disabled={tab.at === 0}
          onClick={() => apply(stepTab(tabs, -1))}
        >
          ←
        </button>
        <button
          type="button"
          title="Forward"
          aria-label="Forward"
          disabled={tab.at >= tab.trail.length - 1}
          onClick={() => apply(stepTab(tabs, 1))}
        >
          →
        </button>
        <span className="local-label">DRIFTWOOD</span>
        <input
          aria-label="Cached website address"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit">Go</button>
        <button
          type="button"
          onClick={() => setMode(mode === "History" ? "Bookmarks" : "History")}
        >
          {mode === "History" ? "Bookmarks" : "History"}
        </button>
      </form>
      <div className="split-app">
        <aside className="browser-sidebar">
          <h3>{mode}</h3>
          <input
            data-app-search
            aria-label="Search browser history"
            placeholder="Search cached pages…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filtered.map((page) => (
            <button
              className={selected === page.id ? "selected" : ""}
              key={page.id}
              draggable
              onDragStart={(e) => startPinDrag(e, page)}
              onContextMenu={(e) => openContext(e, page, clickTarget(e))}
              onClick={(e) => show(page.id, pageUrl(page), wantsNewTab(e))}
              onAuxClick={(e) => {
                if (e.button === 1) show(page.id, pageUrl(page), true);
              }}
            >
              {page.title}
              <small>{page.date.slice(0, 10)}</small>
            </button>
          ))}
          {mode === "History" && (
            <details className="history-visits">
              <summary>{visits.length} visits · Jun 2025–Feb 2026</summary>
              {visits
                .filter((v) =>
                  v.url.toLowerCase().includes(query.toLowerCase()),
                )
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={(e) =>
                      show(v.contentId ?? OFFLINE, v.url, wantsNewTab(e))
                    }
                    onAuxClick={(e) => {
                      if (e.button === 1)
                        show(v.contentId ?? OFFLINE, v.url, true);
                    }}
                  >
                    {v.date.slice(0, 16).replace("T", " ")} · {v.url}
                  </button>
                ))}
            </details>
          )}
        </aside>
        <div className="reading-pane cached-page">
          {current ? (
            <>
              <div className="cached-banner">
                SAVED COPY · Available offline · {current.date.slice(0, 10)}
              </div>
              {video && (
                <figure className="cached-video">
                  <button
                    type="button"
                    className="cached-video-poster"
                    aria-label={`Play video: ${current.title}`}
                    onClick={() => open?.("Reel", current.id, current.title)}
                  >
                    <Scene
                      scene={video.frames[0].scene}
                      seed={video.frames[0].seed}
                      variant={video.frames[0].variant}
                      width={240}
                    />
                    <span className="cached-video-play" aria-hidden="true">
                      ▷
                    </span>
                  </button>
                  <figcaption>
                    Video · {clock(video.duration)} · plays in Reel
                  </figcaption>
                </figure>
              )}
              <EvidenceReader item={current} />
              {current.id === "web_tips" && (
                <form
                  className="tips-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (g.gate("finalActions") && attached.length)
                      g.finish("press", attached.includes(keyRecordingId));
                    else if (!tip.trim())
                      g.toast("Tell the newsroom what you found first.");
                    else
                      g.toast(
                        "Thanks. Tips without supporting files are queued for review.",
                      );
                  }}
                >
                  <h2>Submit a tip</h2>
                  <textarea
                    aria-label="Tip details"
                    placeholder="What should the newsroom know?"
                    value={tip}
                    onChange={(e) => setTip(e.target.value)}
                  />
                  <h3>Attachments</h3>
                  <AttachPicker value={attached} onChange={setAttached} />
                  <button className="primary" type="submit">
                    Submit to the newsroom →
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="app-empty">
              <div className="bobbing-boat" aria-hidden="true">
                <i />
              </div>
              <h1>Driftwood is lost at sea.</h1>
              <p>This page isn’t in Wren’s offline cache.</p>
              <button onClick={() => navigate(HOME)}>Sail home</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
