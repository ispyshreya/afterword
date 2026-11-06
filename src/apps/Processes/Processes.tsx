import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { processItems, viewOf } from "../../content/visibility";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
import { EvidenceReader } from "../AppRouter";
export default function Processes() {
  const g = useGame(),
    [tab, setTab] = useState("Processes"),
    [selected, setSelected] = useState("");
  const rows = processItems(viewOf(g));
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
            <pre>
              2025-10-03 22:31:00 service installed: afterglow_svc{`\n`}
              2026-02-07 01:12:00 hearth.remote_unlock WREN-MBP{`\n`}2026-02-07
              01:47:00 intake_batch_delete by svc_trustsafety{`\n`}2026-02-07
              01:47:01 mail.schedule_cancel — Drafts excluded{`\n`}2026-03-14
              09:16:02 contractor EXEC-0388 REASSIGNED
            </pre>
          ) : (
            <>
              {(tab === "Processes" ? rows.processes : rows.network).map(
                (row) => (
                  <button
                    key={row.item.id}
                    className="process-row"
                    draggable
                    onDragStart={(e) => startPinDrag(e, row.item)}
                    onContextMenu={(e) => openContext(e, row.item)}
                    onClick={() => {
                      setSelected(row.item.id);
                      g.openEvidence(row.item.id);
                      if (
                        row.item.id === "E_AFTERGLOW_PROC" &&
                        !g.flags.includes("processLedSeen")
                      ) {
                        g.flag("processLedSeen");
                        window.dispatchEvent(new CustomEvent("afterword-led"));
                      }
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
