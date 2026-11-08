import { useGame } from "../state/store";
import { chapterNames, toolUnlocks } from "../../content/chapters";
import { endings, EndingId } from "../../content/endings";
import { deductions } from "../../content/deductions";
import { chatLineEvidence } from "../../content/pins";
import { settleChat } from "../systems/chatPacer";
import { triggers } from "../systems/triggers";
import { lockdownRoutine } from "../../content/chapters/ch6";
import { glitchBurst } from "../vfx/fxStore";

/** Executor debug menu (Ctrl+Shift+D when debug is allowed). */
export default function DebugPanel({
  onClose,
  startChapter,
}: {
  onClose: () => void;
  startChapter: (chapter: number) => Promise<void>;
}) {
  const g = useGame();
  return (
    <div className="debug-panel">
      <h2>Executor debug</h2>
      <button onClick={onClose}>Close</button>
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
              d.chapter === g.chapter && !g.deductionsSolved.includes(d.id),
          );
          if (d) {
            d.slots
              .filter((s) => s.type === "card")
              .forEach((s) => {
                if (chatLineEvidence.has(s.answer)) g.sayEvidence(s.answer);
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
          // Through the rule actions, so the unlock is checkpointed like
          // any other (one autosave for the whole batch).
          g.perform(Object.keys(toolUnlocks).map((t) => ({ unlockTool: t })))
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
        onClick={() => {
          useGame.setState({
            chapterSeconds: 21,
            mountSeconds: 181,
            playtimeSeconds: g.playtimeSeconds + 900,
            wipeSeconds: g.wipeSeconds !== null ? 1 : null,
          });
          settleChat();
        }}
      >
        Skip timers
      </button>
      <button
        onClick={() => {
          // Ninety seconds of play, one tick at a time (lockdown steps etc.).
          for (let i = 0; i < 90; i++) useGame.getState().tick();
        }}
      >
        +90 s
      </button>
      <button onClick={() => g.perform(lockdownRoutine("debug"))}>
        Lockdown
      </button>
      <button onClick={() => glitchBurst()}>Glitch burst</button>
      <button onClick={() => g.mount()}>Mount T:</button>
      <button onClick={() => g.startWipe()}>Wipe</button>
      {Object.keys(endings).map((id) => (
        <button key={id} onClick={() => g.setEnding(id as EndingId)}>
          Ending {id}
        </button>
      ))}
      <h3>Trigger log</h3>
      <pre aria-label="Trigger log">
        {triggers.log
          .filter((e) => e.type !== "chat")
          .slice(-14)
          .map((e) =>
            e.type === "rule"
              ? `▸ rule ${e.id} (on ${e.value})`
              : `${e.type}: ${e.id || ""}${e.value ? " · " + e.value : ""}`,
          )
          .join("\n")}
      </pre>
    </div>
  );
}
