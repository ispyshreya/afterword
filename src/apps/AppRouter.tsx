import { useEffect, useRef, useState } from "react";
import { transcriptLines } from "../engine/audio/transcript";
import { useGame } from "../engine/state/store";
import { evidence, evidenceById } from "../content/evidence";
import { ContentItem } from "../content/types";
import { reportablePeople } from "../content/people";
import { pinnedCard } from "../content/pins";
import { validatePassword } from "../engine/systems/passwords";
import { Icon, PixelSprite } from "../engine/sprites/PixelSprite";
import Notebook from "./Notebook/Notebook";
import Settings from "./Settings/Settings";
import Chat from "./Chat/Chat";
import MyFiles from "./MyFiles/MyFiles";
import Snapshots from "./Snapshots/Snapshots";
import Waveline from "./Waveline/Waveline";
import Postbox from "./Postbox/Postbox";
import Driftwood from "./Driftwood/Driftwood";
import HearthHome from "./HearthHome/HearthHome";
import Pulse from "./Pulse/Pulse";
import Calendar from "./Calendar/Calendar";
import Tally from "./Tally/Tally";
import Corkboard from "./Corkboard/Corkboard";
import Reel from "./Reel/Reel";
import Relay from "./Relay/Relay";
import Notes from "./Notes/Notes";
import Processes from "./Processes/Processes";
import MedDrop from "./MedDrop/MedDrop";
import { contentById } from "../content";
import { appItems, viewOf } from "../content/visibility";
import Scene from "../engine/procedural/Scene";
import { openContext, startPinDrag } from "../engine/os/ContextMenu";
import PdfDocument from "./PDF/PdfDocument";
import { readerIllustration } from "../content/media";
import { useSearchReport } from "../engine/os/useSearchReport";
export function EvidenceReader({
  item,
  highlight,
}: {
  item: ContentItem;
  /** Synced transcript: show the body line by line, this line current. */
  highlight?: number | null;
}) {
  const g = useGame();
  useEffect(() => {
    g.openEvidence(item.id);
  }, [item.id]);
  const picture = readerIllustration(item);
  return (
    <article className="reader" onContextMenu={(e) => openContext(e, item)}>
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
      {picture && (
        <div className="reader-illustration">
          <Scene scene={picture.scene} seed={picture.seed} width={240} />
        </div>
      )}
      {item.kind === "pdf" || item.title.endsWith(".pdf") ? (
        <PdfDocument
          title={item.title}
          body={item.body}
          textSize={g.settings.textSize}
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
        <div className="item-list">
          {items.map((item) => (
            <button
              className={selected === item.id ? "item selected" : "item"}
              key={item.id}
              draggable
              onDragStart={(e) => startPinDrag(e, item)}
              onContextMenu={(e) => openContext(e, item)}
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
export default function AppRouter({
  app,
  id,
  open,
}: {
  app: string;
  id: string;
  open: (app: string, id?: string, title?: string) => void;
}) {
  const g = useGame();
  if (app === "My Files" || app === "Recycle Bin")
    return <MyFiles bin={app === "Recycle Bin"} open={open} />;
  if (app === "Snapshots") return <Snapshots />;
  if (app === "Waveline") return <Waveline fileId={id} />;
  if (app === "Postbox") return <Postbox />;
  if (app === "Driftwood") return <Driftwood />;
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
          <div className="portrait-large">WC</div>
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
          (folder, i) => (
            <article className="catalog-row" key={folder}>
              <Icon name="My Files" size={36} />
              <span>
                {folder}
                <small>{[3, 86, 140, 19, 27][i]} objects</small>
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
function CloseAccounts() {
  const g = useGame(),
    [step, setStep] = useState<Record<string, number>>({});
  return (
    <div className="padded">
      <div className="eyebrow">ONE LESS THING FOR THE FAMILY</div>
      <h1>Close accounts</h1>
      <p>Confirm the account holder and the family’s request.</p>
      {["Streamly", "Tunebox", "CorePDX Gym", "Cloudnest Storage"].map(
        (name) => (
          <article className="catalog-row" key={name}>
            <span>
              <strong>{name}</strong>
              <small>Wren Castellano · active subscription</small>
            </span>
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
                : [
                    "Begin closure",
                    "Confirm account holder",
                    "Confirm family request",
                  ][step[name] || 0]}
            </button>
          </article>
        ),
      )}
    </div>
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
