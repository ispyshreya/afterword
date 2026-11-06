import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { EvidenceReader } from "../AppRouter";
export default function Processes() {
  const g = useGame(),
    [tab, setTab] = useState("Processes"),
    [selected, setSelected] = useState("");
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
        <EvidenceReader item={evidenceById[selected]} />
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
              {tab === "Processes" && (
                <>
                  <div className="process-row">
                    bramble_shell.exe　201　wren　0.2%
                  </div>
                  <div className="process-row">
                    hearth_desktop.exe　850　wren　0.0%
                  </div>
                  <div className="process-row">
                    relay_sync.exe　　　210　wren　0.0%
                  </div>
                </>
              )}
              <button
                className="process-row suspicious-process"
                onClick={() => {
                  setSelected(
                    tab === "Processes"
                      ? "E_AFTERGLOW_PROC"
                      : "E_AFTERGLOW_NET",
                  );
                  g.openEvidence(
                    tab === "Processes"
                      ? "E_AFTERGLOW_PROC"
                      : "E_AFTERGLOW_NET",
                  );
                  if (
                    tab === "Processes" &&
                    !g.flags.includes("processLedSeen")
                  ) {
                    g.flag("processLedSeen");
                    window.dispatchEvent(new CustomEvent("afterword-led"));
                  }
                }}
              >
                afterglow_svc　4112　SYSTEM　
                {tab === "Processes"
                  ? "0.3%　camera, microphone, keyboard, files, network"
                  : "→ sync.afterglow-cdn.net:443"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
