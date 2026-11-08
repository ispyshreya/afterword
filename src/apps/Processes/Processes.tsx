import { useState } from "react";
import { useGame } from "../../engine/state/store";
import {
  processItems,
  systemLogEntries,
  viewOf,
} from "../../content/visibility";
import {
  filterSystemLog,
  SystemLogEntry,
  systemLogLine,
} from "../../content/processes";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { EvidenceReader } from "../AppRouter";
export default function Processes() {
  const g = useGame(),
    [tab, setTab] = useState("Processes"),
    [selected, setSelected] = useState("");
  const rows = processItems(viewOf(g)),
    log = systemLogEntries(viewOf(g));
  if (!g.toolAvailable("Process & Log Viewer"))
    return (
      <div className="padded">
        <h1>Permissions unavailable.</h1>
        <p>
          Trust & Safety manages access to device diagnostics. Your pinned
          evidence is still in the Notebook.
        </p>
      </div>
    );
  return (
    <div className="process-app">
      <nav className="tabs">
        {["Processes", "Network", "System Log"].map((t) => (
          <button
            className={tab === t ? "selected" : ""}
            key={t}
            onClick={() => {
              setTab(t);
              setSelected("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {selected ? (
        <EvidenceReader
          item={
            [...rows.processes, ...rows.network].find(
              (r) => r.item.id === selected,
            )!.item
          }
        />
      ) : (
        <div className="terminal padded">
          {tab === "System Log" ? (
            <SystemLog entries={log} />
          ) : (
            <>
              {(tab === "Processes" ? rows.processes : rows.network).map(
                (row) => (
                  <button
                    key={row.item.id}
                    className="process-row"
                    draggable
                    onDragStart={(e) => startPinDrag(e, row.item)}
                    onContextMenu={(e) =>
                      openContext(e, row.item, clickTarget(e))
                    }
                    onClick={() => {
                      setSelected(row.item.id);
                      g.openEvidence(row.item.id);
                    }}
                  >
                    {row.label}
                  </button>
                ),
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** The System Log: a scrolling VT323 log with a text filter. */
export function SystemLog({
  entries,
  initialFilter = "",
}: {
  entries: SystemLogEntry[];
  initialFilter?: string;
}) {
  const [filter, setFilter] = useState(initialFilter);
  const shown = filterSystemLog(entries, filter);
  return (
    <div className="system-log">
      <div className="log-filter">
        <input
          data-app-search
          aria-label="Filter system log"
          placeholder="Filter…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && filter) {
              e.stopPropagation();
              setFilter("");
            }
          }}
        />
        {filter && (
          <button aria-label="Clear filter" onClick={() => setFilter("")}>
            Clear
          </button>
        )}
        <span className="local-label" aria-live="polite">
          {shown.length} of {entries.length} lines
        </span>
      </div>
      <pre className="log-lines" tabIndex={0} aria-label="System log lines">
        {shown.length
          ? shown.map(systemLogLine).join("\n")
          : "No lines match the filter."}
      </pre>
    </div>
  );
}
