import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { deductions } from "../../content/deductions";
import { revealedPeople } from "../../content/people";
import { Knowledge } from "../../content/reveal";
import { Deduction } from "../../content/types";
import Scene from "../../engine/procedural/Scene";
export default function Notebook() {
  const g = useGame();
  const [tab, setTab] = useState("Questions");
  return (
    <div className="notebook">
      <div className="notebook-head">
        <span>the things that don’t fit.</span>
        <small>YOUR PRIVATE NOTEBOOK</small>
      </div>
      <nav className="tabs">
        {["Questions", "Evidence", "People", "Timeline"].map((t) => (
          <button
            className={tab === t ? "selected" : ""}
            key={t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Questions" ? (
        <div className="notebook-pages">
          {g.chapter === 0 ? (
            <>
              <h2>First day.</h2>
              <p>
                Marcus says to catalog the Desktop, close Streamly, and keep
                five photographs for Wren’s mother. The Console has the work
                queue.
              </p>
              <p className="handwriting">Ordinary things matter too.</p>
            </>
          ) : g.chapter === 7 ? (
            <>
              <h2>Four pieces. One more person.</h2>
              <p>
                Wren left a file on the Desktop. Her own words are the
                instructions.
              </p>
              <p>Music. A photograph. Seven titles. A day count.</p>
            </>
          ) : (
            deductions
              .filter((d) => d.chapter === g.chapter)
              .map((d, i, list) => (
                <DeductionPage
                  key={d.id}
                  deduction={d}
                  locked={i > 0 && !g.deductionsSolved.includes(list[i - 1].id)}
                />
              ))
          )}
          {g.notebookNotes.map((n) => (
            <p className="handwriting" key={n}>
              {n}
            </p>
          ))}
        </div>
      ) : tab === "Evidence" ? (
        <div className="evidence-grid">
          {g.evidence.length === 0 ? (
            <p>Right-click a clue, or use its pin button, to keep it here.</p>
          ) : (
            g.evidence.map((id) => (
              <article
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                className="evidence-card"
                key={id}
              >
                <small>{evidenceById[id].app}</small>
                <h3>{evidenceById[id].title}</h3>
                <p>{evidenceById[id].body.slice(0, 180)}</p>
                <small>{evidenceById[id].date.replace("T", " · ")}</small>
              </article>
            ))
          )}
        </div>
      ) : tab === "People" ? (
        <PeopleTab knowledge={g} />
      ) : (
        <div className="timeline">
          {g.evidence
            .map((id) => evidenceById[id])
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((e) => (
              <article key={e.id}>
                <small>{e.date.replace("T", " · ")}</small>
                <h3>{e.title}</h3>
                <p>{e.body.slice(0, 200)}</p>
              </article>
            ))}
        </div>
      )}
    </div>
  );
}
function DeductionPage({
  deduction: d,
  locked,
}: {
  deduction: Deduction;
  locked: boolean;
}) {
  const g = useGame(),
    [answers, setAnswers] = useState<string[]>(Array(d.slots.length).fill("")),
    [hint, setHint] = useState(-1);
  const solved = g.deductionsSolved.includes(d.id);
  const update = (i: number, v: string) =>
    setAnswers((a) => a.map((x, j) => (i === j ? v : x)));
  return (
    <article className={`deduction-page ${solved ? "solved" : ""}`}>
      <small>
        {d.id} · {locked ? "KEEP LOOKING" : solved ? "SOLVED" : "OPEN QUESTION"}
      </small>
      <h2>{d.title}</h2>
      {locked ? (
        <p>Finish the question above first.</p>
      ) : (
        <>
          <p className="deduction-sentence">
            {d.sentence.split(/(\{\d+\})/).map((part, i) => {
              const match = part.match(/\{(\d+)\}/);
              if (!match) return <span key={i}>{part}</span>;
              const index = Number(match[1]),
                slot = d.slots[index];
              return (
                <select
                  key={i}
                  aria-label={`${d.id} answer ${index + 1}`}
                  value={solved ? slot.answer : answers[index]}
                  disabled={solved}
                  onChange={(e) => update(index, e.target.value)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    update(index, e.dataTransfer.getData("text/plain"));
                  }}
                >
                  <option value="">
                    {slot.type === "card"
                      ? "choose pinned evidence…"
                      : "choose…"}
                  </option>
                  {(slot.type === "card" ? g.evidence : slot.options).map(
                    (v) => (
                      <option key={v} value={v}>
                        {slot.type === "card" ? evidenceById[v]?.title : v}
                      </option>
                    ),
                  )}
                </select>
              );
            })}
          </p>
          {!solved && (
            <div className="row">
              <button
                className="primary"
                disabled={answers.some((a) => !a)}
                onClick={() => g.solve(d.id, answers)}
              >
                Solve deduction
              </button>
              <button
                className={(g.attempts[d.id] || 0) >= 3 ? "hint-pulse" : ""}
                onClick={() => {
                  setHint(Math.min(2, hint + 1));
                  useGame.setState((s) => ({ hintsUsed: s.hintsUsed + 1 }));
                }}
              >
                Ask Professor {hint >= 0 ? `${Math.min(3, hint + 2)}/3` : ""}
              </button>
            </div>
          )}
          {hint >= 0 && !solved && <p className="hint">{d.hints[hint]}</p>}
        </>
      )}
      {solved && <strong className="stamp">SOLVED</strong>}
    </article>
  );
}
export function PeopleTab({ knowledge }: { knowledge: Knowledge }) {
  return (
    <div className="people-grid">
      {revealedPeople(knowledge).map((p) => (
        <article key={p.id} data-person={p.id}>
          <Scene scene="portrait" seed={p.portrait} width={80} />
          <h3>{p.name}</h3>
          {p.lines.map((l) => (
            <p
              key={l.id}
              data-line={l.id}
              className={l.hand ? "handwriting" : undefined}
            >
              {l.text}
            </p>
          ))}
        </article>
      ))}
    </div>
  );
}
