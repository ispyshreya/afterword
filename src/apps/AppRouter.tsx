import {
  ComponentType,
  createElement,
  lazy,
  memo,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { transcriptLines } from "../engine/audio/transcript";
import { audio } from "../engine/audio/AudioEngine";
import { useGame } from "../engine/state/store";
import { evidence, evidenceById } from "../content/evidence";
import { ContentItem } from "../content/types";
import { reportablePeople } from "../content/people";
import { pinnedCard } from "../content/pins";
import { validatePassword } from "../engine/systems/passwords";
import { ProfessorHint } from "./ProfessorHint";
import { TIDEPOOL_HINT, tidepoolHints } from "../content/chapters";
import { Icon, PixelSprite } from "../art-next/PixelSprite";
import Settings from "./Settings/Settings";
// Apps load on first open (or in idle time once the desktop is up), so the
// start-up bundle stays small (AW-045).
type AnyProps = Record<string, unknown>;
const loaders: (() => Promise<unknown>)[] = [];
function lazyApp<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
): ComponentType<P> {
  let loaded: ComponentType<P> | null = null;
  const fetch = () =>
    load().then((m) => {
      loaded = m.default;
      return m;
    });
  loaders.push(fetch);
  const Deferred = lazy(fetch);
  return function App(props: P) {
    return loaded
      ? createElement(loaded as ComponentType<AnyProps>, props as AnyProps)
      : createElement(
          Deferred as unknown as ComponentType<AnyProps>,
          props as AnyProps,
        );
  };
}
/** Load every app's code now (idle time after boot, and in tests). */
export const preloadApps = () => Promise.all(loaders.map((l) => l()));
const Notebook = lazyApp(() => import("./Notebook/Notebook"));
const Chat = lazyApp(() => import("./Chat/Chat"));
const MyFiles = lazyApp(() => import("./MyFiles/MyFiles"));
const Snapshots = lazyApp(() => import("./Snapshots/Snapshots"));
const Waveline = lazyApp(() => import("./Waveline/Waveline"));
const Postbox = lazyApp(() => import("./Postbox/Postbox"));
const Driftwood = lazyApp(() => import("./Driftwood/Driftwood"));
const HearthHome = lazyApp(() => import("./HearthHome/HearthHome"));
const Pulse = lazyApp(() => import("./Pulse/Pulse"));
const Calendar = lazyApp(() => import("./Calendar/Calendar"));
const Tally = lazyApp(() => import("./Tally/Tally"));
const Corkboard = lazyApp(() => import("./Corkboard/Corkboard"));
const Reel = lazyApp(() => import("./Reel/Reel"));
const Relay = lazyApp(() => import("./Relay/Relay"));
const Notes = lazyApp(() => import("./Notes/Notes"));
const Processes = lazyApp(() => import("./Processes/Processes"));
const MedDrop = lazyApp(() => import("./MedDrop/MedDrop"));
import { contentById, revealedFlag } from "../content";
import {
  answersQuestion,
  RESET_ACCOUNT,
  RESET_EXPORT,
  RESET_FORM,
  RESET_TOOL,
  RESET_VALUE,
  resetAccepted,
  securityQuestions,
} from "../content/accounts";
import { appItems, viewOf } from "../content/visibility";
import Scene, { Portrait } from "../engine/procedural/Scene";
import {
  clickTarget,
  detailCardOf,
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../engine/os/ContextMenu";
import { useRovingFocus } from "../engine/os/keyboard";
import PdfDocument from "./PDF/PdfDocument";
import { readerIllustration } from "../content/media";
import { useSearchReport } from "../engine/os/useSearchReport";
import { nodeForViewer } from "../engine/os/openFile";
import { currentVersion } from "../content/versions";
import { photoArt } from "../content/media";
import {
  countUnder,
  fsView,
  HOME,
  nodeSurvivesWipe,
  typeLabel,
} from "../content/filesystem";
import { formatSize } from "../content/recycle";
import type { OpenApp } from "../engine/os/WindowManager";
export function EvidenceReader({
  item,
  highlight,
}: {
  item: ContentItem;
  /** Synced transcript: show the body line by line, this line current. */
  highlight?: number | null;
}) {
  const g = useGame();
  // Opened while watched, it locks itself for a while (content/chapters/
  // stealth.ts); it opens again by itself, which counts as opening it. The
  // whole-game snapshot ignores the clock, so the countdown reads it here.
  const lockedFor = useGame((s) =>
    Math.max(0, (s.relocked[item.id] ?? 0) - s.playtimeSeconds),
  );
  const locked = lockedFor > 0;
  useEffect(() => {
    if (!locked) g.openEvidence(item.id);
  }, [item.id, locked]);
  if (locked) return <RelockedCard title={item.title} seconds={lockedFor} />;
  const picture = readerIllustration(item);
  // A message's received headers: their own card, read with the Inspector.
  const detail = g.toolAvailable("Metadata Inspector")
    ? detailCardOf(item)
    : null;
  return (
    <article
      className="reader"
      tabIndex={0}
      onContextMenu={(e) => openContext(e, item)}
      onKeyDown={menuOnEnter}
    >
      <div
        className="reader-top"
        draggable
        title="Drag onto the Notebook to pin"
        onDragStart={(e) => startPinDrag(e, item)}
      >
        <span className="eyebrow">
          {item.app} / {item.folder}
        </span>
      </div>
      <h1>{item.title}</h1>
      <div className="file-date">{item.date.replace("T", " · ")}</div>
      {picture && !item.title.endsWith(".pdf") && item.kind !== "pdf" && (
        <div className="reader-illustration">
          {/* 2x: an integer scale keeps one-pixel details (a scar, a pen
              line) crisp and visible. */}
          <Scene
            scene={picture.scene}
            seed={picture.seed}
            variant={picture.variant}
            width={320}
          />
        </div>
      )}
      {item.kind === "sheet" && item.body.includes("\t") ? (
        <SheetView
          body={item.body}
          fontSize={(13 * g.settings.textSize) / 100}
        />
      ) : item.kind === "pdf" || item.title.endsWith(".pdf") ? (
        <PdfDocument
          title={item.title}
          body={item.body}
          textSize={g.settings.textSize}
          illustration={picture}
        />
      ) : highlight !== undefined ? (
        <SyncedTranscript
          body={item.body}
          current={highlight}
          fontSize={(14 * g.settings.textSize) / 100}
        />
      ) : (
        <div
          className="document-text"
          style={{ fontSize: (14 * g.settings.textSize) / 100 }}
        >
          {item.body}
        </div>
      )}
      {detail && (
        <section
          className="metadata mail-headers"
          tabIndex={0}
          draggable
          title="Drag onto the Notebook to pin"
          onDragStart={(e) => {
            e.stopPropagation();
            startPinDrag(e, detail);
          }}
          onContextMenu={(e) => openContext(e, detail)}
          onKeyDown={menuOnEnter}
        >
          <h3>{detail.title}</h3>
          <div className="document-text">{detail.body}</div>
        </section>
      )}
      {item.meta && g.toolAvailable("Metadata Inspector") && (
        <section className="metadata">
          <h3>Metadata Inspector</h3>
          {Object.entries(item.meta).map(([k, v]) => (
            <p key={k}>
              <strong>{k}:</strong> {v}
            </p>
          ))}
        </section>
      )}
    </article>
  );
}
/** An item locked for a while because it was opened while watched. */
export function RelockedCard({
  title,
  seconds,
}: {
  title: string;
  seconds: number;
}) {
  const left = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <article className="reader relocked-card" data-relocked>
      <div className="password-app">
        <h1>Locked by the device administrator</h1>
        <p>
          <strong>{title}</strong> was locked a moment ago. You can open it
          again in <span className="relocked-time">{left}</span>.
        </p>
      </div>
    </article>
  );
}
/** A spreadsheet: title lines, then tab-separated rows as a grid. */
function SheetView({ body, fontSize }: { body: string; fontSize: number }) {
  const lines = body.split("\n");
  const rows = lines.filter((l) => l.includes("\t")).map((l) => l.split("\t"));
  const heading = lines.filter((l) => l.trim() && !l.includes("\t"));
  const [head, ...rest] = rows;
  return (
    <div className="sheet-view" style={{ fontSize }}>
      {heading.map((h, i) => (
        <p key={i} className="sheet-title">
          {h}
        </p>
      ))}
      <div className="sheet-scroll">
        <table className="sheet-table">
          <thead>
            <tr>
              <th aria-hidden="true" />
              {head.map((cell, i) => (
                <th key={i} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rest.map((row, r) => (
              <tr key={r}>
                <th scope="row">{r + 2}</th>
                {head.map((_, c) => (
                  <td key={c}>{row[c] ?? ""}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
/** A transcript shown line by line, the current line highlighted and kept in view. */
function SyncedTranscript({
  body,
  current,
  fontSize,
}: {
  body: string;
  current: number | null;
  fontSize: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (current === null) return;
    const line = box.current?.querySelector<HTMLElement>(
      `[data-line="${current}"]`,
    );
    const pane = box.current;
    if (line && pane)
      pane.scrollTop = Math.max(0, line.offsetTop - pane.offsetTop - 40);
  }, [current]);
  return (
    <div
      className="document-text synced-transcript"
      style={{ fontSize }}
      ref={box}
    >
      {transcriptLines(body).map((line, i) => (
        <p
          key={i}
          data-line={i}
          className={i === current ? "current-line" : undefined}
          aria-current={i === current ? "true" : undefined}
        >
          {line}
        </p>
      ))}
    </div>
  );
}
export function EvidenceList({ app }: { app: string }) {
  const g = useGame(),
    [query, setQuery] = useState(""),
    [folder, setFolder] = useState("All"),
    [selected, setSelected] = useState("");
  const all = appItems(app, viewOf(g));
  const items = all.filter(
    (item) =>
      (folder === "All" || item.folder === folder) &&
      `${item.title} ${item.body}`.toLowerCase().includes(query.toLowerCase()),
  );
  const current = all.find((item) => item.id === selected);
  useSearchReport(app, query);
  const roving = useRovingFocus(items.map((item) => item.id));
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <button
          onClick={() => {
            setSelected("");
            setFolder("All");
          }}
        >
          ← Back
        </button>
        <input
          data-app-search
          aria-label={`Search ${app}`}
          placeholder={`Search ${app.toLowerCase()}…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="local-label">LOCAL ONLY</span>
      </div>
      <div className="split-app">
        <aside className="app-sidebar">
          <h3>{app}</h3>
          {["All", ...new Set(all.map((e) => e.folder))].map((f) => (
            <button
              className={folder === f ? "selected" : ""}
              key={f}
              onClick={() => {
                setFolder(f);
                setSelected("");
              }}
            >
              {f}
            </button>
          ))}
          <small>{all.length} objects</small>
        </aside>
        <div className="item-list" {...roving.listProps}>
          {items.map((item) => (
            <button
              className={selected === item.id ? "item selected" : "item"}
              key={item.id}
              {...roving.itemProps(item.id)}
              draggable
              onDragStart={(e) => startPinDrag(e, item)}
              onContextMenu={(e) => openContext(e, item, clickTarget(e))}
              onClick={() => setSelected(item.id)}
            >
              <strong>{item.title}</strong>
              <small>
                {item.date.slice(0, 10)} · {item.folder}
              </small>
              <span>{item.body.slice(0, 70)}</span>
            </button>
          ))}
        </div>
        <div className="reading-pane">
          {current ? (
            <EvidenceReader item={current} />
          ) : (
            <div className="app-empty">
              <Icon name={app} size={64} />
              <h2>
                {app === "Postbox"
                  ? "A little piece of someone’s life."
                  : "Take your time."}
              </h2>
              <p>Select an item to open it.</p>
              <small>{items.length} items in this view</small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
/**
 * One window's app. Memoized: focusing, moving or opening another window
 * re-renders the frames, not every app inside them (the `open` it is given
 * is stable).
 */
export default memo(function AppRouter(props: {
  app: string;
  id: string;
  open: OpenApp;
}) {
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status">
          <PixelSprite size={40} />
          <span>Opening {props.app}…</span>
        </div>
      }
    >
      <Route {...props} />
    </Suspense>
  );
});
function Route({ app, id, open }: { app: string; id: string; open: OpenApp }) {
  const g = useGame();
  if (app === "Document") return <FileViewer windowId={id} />;
  if (app === "My Files" || app === "Recycle Bin")
    return <MyFiles bin={app === "Recycle Bin"} open={open} />;
  if (app === "Snapshots") return <Snapshots />;
  if (app === "Waveline") return <Waveline fileId={id} />;
  if (app === "Postbox") return <Postbox />;
  if (app === "Driftwood") return <Driftwood open={open} />;
  if (app === "Hearth Home") return <HearthHome />;
  if (app === "Pulse") return <Pulse />;
  if (app === "Calendar") return <Calendar />;
  if (app === "Tally") return <Tally />;
  if (app === "Corkboard") return <Corkboard />;
  if (app === "Reel") return <Reel fileId={id} />;
  if (app === "Relay") return <Relay />;
  if (app === "Notes") return <Notes open={open} />;
  if (app === "Processes") return <Processes />;
  if (app === "MedDrop") return <MedDrop />;
  if (app === "READ_ME_LISTENER.txt")
    return <EvidenceReader item={contentById.listener} />;
  if (app === "Notebook") return <Notebook />;
  if (app === "Settings") return <Settings />;
  if (app === "Chat") return <Chat />;
  if (app === "Lockbox" || app === "TIDEPOOL" || app === "Decryptor")
    return <PasswordApp app={app} />;
  if (app === "Case File")
    return (
      <div className="case-file padded">
        <div className="eyebrow">AFTERWORD · COMPLIMENTARY GRIEF SERVICE</div>
        <h1>Every life leaves a little behind.</h1>
        <div className="case-person">
          <div className="portrait-large">
            <Portrait name="Wren" size={96} />
          </div>
          <div>
            <h2>Wren Castellano</h2>
            <p>
              31 · Portland, Oregon
              <br />
              Host of <i>Low Tide</i>
              <br />
              Device: WREN-MBP · Bramble OS 3.1
            </p>
          </div>
        </div>
        <div className="paper-card">
          <small>FAMILY REQUEST · DIANE CASTELLANO, TUCSON AZ</small>
          <p>
            “Save the photos. Close her accounts. I don’t know what else there
            is. Please be gentle with her things.”
          </p>
          <small>Death ruled accidental · February 20, 2026</small>
        </div>
        <p>
          Assigned: EXEC-0419
          <br />
          Previous executor: EXEC-0388 — Reassigned (03/14/2026)
        </p>
        <button
          className="primary"
          onClick={() => {
            g.useTool("Catalog");
            open("Catalog");
          }}
        >
          Start with the inventory →
        </button>
      </div>
    );
  if (app === "Catalog")
    return (
      <div className="padded">
        <div className="eyebrow">A LITTLE ORDER. A LITTLE CARE.</div>
        <h1>Device catalog</h1>
        <p>Review Wren’s folders before closing her accounts.</p>
        {["Desktop", "Documents", "Pictures", "Music", "Downloads"].map(
          (folder) => (
            <article className="catalog-row" key={folder}>
              <Icon name="My Files" size={36} />
              <span>
                {folder}
                <small>
                  {countUnder(fsView(viewOf(g)), `${HOME}\\${folder}`)} objects
                </small>
              </span>
              <button
                onClick={() => {
                  g.flag("catalog_" + folder);
                  g.useTool("Catalog", folder);
                  g.toast(folder + " marked Reviewed.");
                }}
              >
                {g.flags.includes("catalog_" + folder)
                  ? "✓ Reviewed"
                  : "Mark Reviewed"}
              </button>
            </article>
          ),
        )}
        <button onClick={() => open("Snapshots")}>Review photographs</button>
      </div>
    );
  if (app === "Close Account") return <CloseAccounts />;
  if (app === "Tag")
    return (
      <div className="padded">
        <h1>Keep what matters.</h1>
        <p>
          Open a photograph, message, or file and choose a tag. A photograph
          tagged “Keep for Family” becomes part of Diane’s archive.
        </p>
        <div className="row">
          <button onClick={() => open("Snapshots")}>Open Snapshots</button>
          <button onClick={() => open("Relay")}>Open Relay</button>
        </div>
      </div>
    );
  if (app === "Properties")
    return (
      <div className="padded">
        <h1>Metadata Inspector</h1>
        <p>
          Full metadata is now shown beneath documents and messages. Check
          dates, sender devices, and headers before you export.
        </p>
        <button onClick={() => open("Postbox")}>Inspect mail</button>
      </div>
    );
  if (app === "Incident Report") return <IncidentReport />;
  if (app === "This Device")
    return (
      <div className="padded terminal">
        <h1>This Device</h1>
        <p>Local contractor workstation · EXEC-0419</p>
        <pre>
          afterword_executor.exe RUNNING{`\n`}afterglow_svc.exe{" "}
          {g.killedOwnAfterglow
            ? "TERMINATED"
            : "SYSTEM · camera, microphone, files"}
        </pre>
        <button
          disabled={g.killedOwnAfterglow}
          onClick={() => {
            useGame.setState({ killedOwnAfterglow: true });
            g.toast("afterglow_svc.exe terminated on your workstation.");
            void g.save("autosave");
          }}
        >
          End Process · afterglow_svc.exe
        </button>
      </div>
    );
  if (app === "File" && evidenceById[id])
    return <EvidenceReader item={evidenceById[id]} />;
  return <EvidenceList app={app} />;
}
/**
 * A file's own viewer window. Every file opens its reader (photos with their
 * picture); a restored file whose chapter hasn't come yet is still indexing.
 */
const article = (label: string) =>
  `${/^[AEIOU]/i.test(label) && !/^(MP|M4)/.test(label) ? "an" : "a"} ${label}`;
function FileViewer({ windowId }: { windowId: string }) {
  const g = useGame();
  // A viewer closes over its file when the remote wipe deletes it, at the
  // same moment the file leaves the explorer.
  // A file thrown in the Recycle Bin is gone from its viewer too.
  const opened = nodeForViewer(windowId),
    node =
      opened &&
      nodeSurvivesWipe(opened, g.wipeSeconds) &&
      !g.trashed.includes(opened.id)
        ? opened
        : null;
  const stored = node?.contentRef ? contentById[node.contentRef] : undefined;
  // A document shows the save in place now (Properties > Previous versions).
  const now = stored && g.versionRestored[stored.id]
    ? currentVersion(stored.id, g)
    : null;
  const item = stored && now ? { ...stored, ...now } : stored;
  if (item && !node?.indexing && !node?.mismatch)
    return (
      <div className="file-viewer">
        {item.app === "Snapshots" && (
          <div className="file-viewer-photo">
            <Scene {...photoArt(item)} width={360} />
          </div>
        )}
        <EvidenceReader item={item} />
      </div>
    );
  if (!node?.indexing && !node?.raw && !node?.mismatch)
    return (
      <div className="app-empty">
        <h2>This file is no longer here.</h2>
        <p>Open it again from My Files.</p>
      </div>
    );
  const note = node.mismatch
    ? `Bramble can’t read this file as ${article(typeLabel(node))}. What is inside does not match its name. Give it back the ending it had and it will open again.`
    : node.raw
    ? node.kind === "audio"
      ? "Raw production audio. No transcript was made for this recording, so there is nothing to read."
      : "No preview available. Bramble has no viewer for this production file."
    : "Bramble is still indexing this file after the restore. It will open here once indexing finishes.";
  return (
    <div className="file-viewer padded">
      <div className="file-placeholder">
        <Icon
          name={node.kind === "audio" ? "Audio File" : "Text File"}
          size={64}
        />
        <div>
          <h1>{node.name}</h1>
          <p>
            {typeLabel(node)} · {formatSize(node.size)}
            <br />
            {node.parent}
          </p>
        </div>
      </div>
      <p className="file-note">{note}</p>
    </div>
  );
}
/** Accounts with saved logins: closed in three confirmations. */
const vaultAccounts = ["Streamly", "Tunebox", "CorePDX Gym", "Cloudnest Storage"];
function CloseAccounts() {
  const g = useGame(),
    [step, setStep] = useState<Record<string, number>>({});
  const closing = (name: string) => (
    <button
      disabled={g.closedAccounts.includes(name)}
      onClick={() => {
        const n = (step[name] || 0) + 1;
        setStep({ ...step, [name]: n });
        if (n >= 3) g.closeAccount(name);
      }}
    >
      {g.closedAccounts.includes(name)
        ? "✓ Closed"
        : ["Begin closure", "Confirm account holder", "Confirm family request"][
            step[name] || 0
          ]}
    </button>
  );
  return (
    <div className="padded">
      <div className="eyebrow">ONE LESS THING FOR THE FAMILY</div>
      <h1>Close accounts</h1>
      <p>Confirm the account holder and the family’s request.</p>
      {vaultAccounts.map((name) => (
        <article className="catalog-row" key={name}>
          <span>
            <strong>{name}</strong>
            <small>Wren Castellano · active subscription</small>
          </span>
          {closing(name)}
        </article>
      ))}
      {g.gate("accountReset") && <ResetAccount closing={closing} />}
    </div>
  );
}
/**
 * The account with no saved login (content/accounts.ts): its password reset
 * asks the security questions on file; once through, its export is kept and
 * it closes like the others.
 */
function ResetAccount({
  closing,
}: {
  closing: (name: string) => React.ReactNode;
}) {
  const g = useGame(),
    reset = g.flags.includes(revealedFlag(RESET_EXPORT)),
    [open, setOpen] = useState(false),
    [answers, setAnswers] = useState<Record<string, string>>({}),
    [checked, setChecked] = useState<Record<string, boolean> | null>(null),
    [showExport, setShowExport] = useState(false);
  return (
    <>
      <article className="catalog-row" data-account-reset={RESET_ACCOUNT}>
        <span>
          <strong>{RESET_ACCOUNT}</strong>
          <small>
            {reset
              ? "Wren Castellano · access restored · export kept in My Files"
              : "Wren Castellano · no saved login"}
          </small>
        </span>
        {reset ? (
          <>
            <button
              type="button"
              aria-expanded={showExport}
              onClick={() => setShowExport(!showExport)}
            >
              {showExport ? "Hide export" : "Read export"}
            </button>
            {closing(RESET_ACCOUNT)}
          </>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              if (!open) g.openEvidence(RESET_FORM);
              setOpen(!open);
            }}
          >
            {open ? "Cancel reset" : "Reset password"}
          </button>
        )}
      </article>
      {!reset && open && (
        <form
          className="reset-form"
          aria-label={`Reset ${RESET_ACCOUNT} password`}
          onSubmit={(e) => {
            e.preventDefault();
            const result = Object.fromEntries(
              securityQuestions.map((q) => [
                q.id,
                answersQuestion(q.id, answers[q.id] ?? ""),
              ]),
            );
            setChecked(result);
            if (resetAccepted(answers)) {
              g.useTool(RESET_TOOL, RESET_VALUE);
              setShowExport(true);
            } else {
              audio.sfx("error");
              g.toast("Those answers don’t match the account.");
            }
          }}
        >
          <h2>Reset your {RESET_ACCOUNT} password</h2>
          <p>Answer the security questions on file for this account.</p>
          {securityQuestions.map((q) => (
            <label key={q.id} className="reset-question">
              <span>{q.question}</span>
              <input
                aria-label={q.question}
                value={answers[q.id] ?? ""}
                autoComplete="off"
                spellCheck={false}
                data-question={q.id}
                onChange={(e) => {
                  setAnswers({ ...answers, [q.id]: e.target.value });
                  if (checked) setChecked({ ...checked, [q.id]: false });
                }}
              />
              {checked && (
                <small
                  className={checked[q.id] ? "reset-ok" : "reset-miss"}
                  aria-live="polite"
                >
                  {checked[q.id] ? "✓ Matches" : "Doesn’t match"}
                </small>
              )}
            </label>
          ))}
          <button className="primary" type="submit">
            Check answers
          </button>
        </form>
      )}
      {reset && showExport && (
        <div className="reset-export">
          <EvidenceReader item={contentById[RESET_EXPORT]} />
        </div>
      )}
    </>
  );
}
function PasswordApp({ app }: { app: string }) {
  const g = useGame(),
    [value, setValue] = useState(""),
    [error, setError] = useState("");
  const kind =
    app === "Lockbox"
      ? "lockbox"
      : app === "Decryptor"
        ? "session"
        : "tidepool";
  const unlocked =
    app === "Lockbox"
      ? g.gate("vaultOpen")
      : app === "TIDEPOOL"
        ? g.mounted
        : g.gate("sessionOpen");
  return (
    <div className="password-app">
      <Icon name={app} size={72} />
      <div className="eyebrow">
        {app === "TIDEPOOL" ? "ENCRYPTED VOLUME" : "PRIVATE & LOCAL"}
      </div>
      <h1>{app}</h1>
      {unlocked ? (
        <>
          <p>
            {app === "Lockbox"
              ? "Vault unlocked. Financial closure credentials are available."
              : app === "TIDEPOOL"
                ? "Drive T: mounted. The recording, dossier, and video are in My Files."
                : "Session notes decrypted. You can read them in Notes."}
          </p>
          {app === "Lockbox" && (
            <div className="vault-logins">
              {[
                "Streamly",
                "Tunebox",
                "CorePDX Gym",
                "Cloudnest Storage",
                "Hearth Home",
              ].map((n) => (
                <p key={n}>{n} · wren.castellano@ · ••••••••••••</p>
              ))}
            </div>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (validatePassword(kind, value)) {
              if (kind === "tidepool") g.mount();
              else g.useTool(app, "unlocked");
              setError("");
            } else {
              audio.sfx(kind === "tidepool" ? "keyMiss" : "error");
              setError("That doesn’t open it. Try again.");
              g.toast("The key doesn’t fit.");
            }
          }}
        >
          <p>
            {app === "Lockbox"
              ? "Hint: my real birthday."
              : app === "Decryptor"
                ? "Session notes — T (Nov 9). The key is somewhere on the Corkboard."
                : "Four pieces. In order. No spaces."}
          </p>
          <input
            autoFocus
            aria-label={`${app} password`}
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button className="primary" type="submit">
            {app === "TIDEPOOL" ? "Mount volume" : "Unlock"}
          </button>
          <p className="error-message">{error}</p>
          {app === "TIDEPOOL" && (
            <ProfessorHint id={TIDEPOOL_HINT} hints={tidepoolHints} />
          )}
        </form>
      )}
    </div>
  );
}
export function IncidentReport() {
  const g = useGame(),
    [person, setPerson] = useState(""),
    [cards, setCards] = useState<string[]>([]);
  const known = reportablePeople(g);
  return (
    <div className="padded">
      <h1>Incident report</h1>
      <p>Your observations help us keep families safe.</p>
      <label>
        Name a person of interest
        <select
          aria-label="Person of interest"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          <option value="">Select person…</option>
          {known.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <h3>Attach pinned evidence</h3>
      <div className="report-evidence">
        {g.evidence.map((id) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={cards.includes(id)}
              onChange={() =>
                setCards((c) =>
                  c.includes(id) ? c.filter((x) => x !== id) : [...c, id],
                )
              }
            />
            {pinnedCard(id, g.pinCards)?.title ?? id}
          </label>
        ))}
      </div>
      <button
        className="primary"
        disabled={!person || !cards.length}
        onClick={() => g.submitReport(person)}
      >
        Submit report
      </button>
    </div>
  );
}
