import { KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  chapterTitle,
  notebookIntro,
  TIDEPOOL_HINT,
  tidepoolHints,
  SETTLING_NOTE,
  puzzleHints,
  puzzleQuestions,
} from "../../content/chapters";
import { DesktopPuzzle, meets } from "../../content/rules";
import { useGame } from "../../engine/state/store";
import {
  chapterHeld,
  chapterSettling,
  heldNotes,
  missingMustDo,
  queueClearNote,
} from "../../engine/state/progression";
import {
  askHint,
  hintCounter,
  hintsExhausted,
  hintTierOf,
  hintShouldPulse,
  NO_HINT,
} from "../../engine/systems/hints";
import { ProfessorHint } from "../ProfessorHint";
import {
  cardShownFor,
  cardsUsedBy,
  deductions,
  pageRevealed,
} from "../../content/deductions";
import {
  MAX_PINS,
  PinCard,
  PinSort,
  filterCards,
  pinnedCard,
  sortCards,
} from "../../content/pins";
import { revealedPeople } from "../../content/people";
import { Knowledge } from "../../content/reveal";
import { Deduction } from "../../content/types";
import Scene from "../../engine/procedural/Scene";
import { triggers } from "../../engine/systems/triggers";
import { Confetti, SolvedStamp } from "../../engine/vfx/Pieces";

/** Pinned cards in pin order, resolved for display. */
function usePinnedCards(): PinCard[] {
  const evidence = useGame((s) => s.evidence),
    snapshots = useGame((s) => s.pinCards);
  return evidence
    .map((id) => pinnedCard(id, snapshots))
    .filter((c): c is PinCard => c !== null);
}

export default function Notebook() {
  const g = useGame();
  const [tab, setTab] = useState("Questions");
  return (
    <div className="notebook">
      <div className="notebook-head">
        <span>the things that don’t fit.</span>
        <small>YOUR PRIVATE NOTEBOOK</small>
      </div>
      <nav className="tabs" role="tablist">
        {["Questions", "Evidence", "People", "Timeline"].map((t) => (
          <button
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "selected" : ""}
            key={t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Questions" ? (
        <QuestionsTab />
      ) : tab === "Evidence" ? (
        <EvidenceTab />
      ) : tab === "People" ? (
        <PeopleTab knowledge={g} />
      ) : (
        <TimelineTab />
      )}
    </div>
  );
}

export function QuestionsTab() {
  const g = useGame();
  const pages = deductions.filter((d) => d.chapter === g.chapter);
  const intro = notebookIntro(g.chapter);
  // Marcus says the queue is clear; the Notebook answers back.
  const queueNote = queueClearNote(g);
  // Open questions first; what is already known reads as a case summary.
  const known = deductions.filter(
    (d) => d.chapter < g.chapter && g.deductionsSolved.includes(d.id),
  );
  return (
    <div className="questions-layout">
      <div className="notebook-pages">
        {intro && (
          <>
            <h2>{intro.title}</h2>
            {intro.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {intro.note && <p className="handwriting">{intro.note}</p>}
            {g.chapter === 7 && !g.mounted && (
              <ProfessorHint id={TIDEPOOL_HINT} hints={tidepoolHints} />
            )}
          </>
        )}
        {pages.map((d, i) => (
          <DeductionPage
            key={d.id}
            deduction={d}
            revealed={pageRevealed(d, g.evidence, g.deductionsSolved)}
            locked={i > 0 && !g.deductionsSolved.includes(pages[i - 1].id)}
          />
        ))}
        {/* Desktop puzzles the player has met: an open question until
            solved, then what it turned out to be. */}
        {puzzleQuestions(g).map(({ puzzle, state }) => (
          <PuzzleQuestion key={puzzle.id} puzzle={puzzle} state={state} />
        ))}
        {g.notebookNotes.map((n) => (
          <p className="handwriting" key={n}>
            {n}
          </p>
        ))}
        {heldNotes(g).map((n) => (
          <p className="handwriting held-note" key={n} data-held-note>
            {n}
          </p>
        ))}
        {/* Professor's hints for this chapter's desktop puzzle, once it is
            in front of the player or the chapter is held on it. */}
        {puzzleHints
          .filter(
            (p) =>
              meets(p.open, g) ||
              (chapterHeld(g) && missingMustDo(g).some((m) => m.id === p.mustDo)),
          )
          .map((p) => (
            <ProfessorHint key={p.id} id={p.id} hints={p.hints} />
          ))}
        {chapterSettling(g) && (
          // The last page is solved and the chapter only waits a moment for
          // something already on its way: the pen is still moving.
          <p
            className="handwriting settling-note"
            role="status"
            aria-live="polite"
            data-settling
          >
            {SETTLING_NOTE}
            <span className="pen-dots" aria-hidden="true">
              <i>.</i>
              <i>.</i>
              <i>.</i>
            </span>
          </p>
        )}
        {queueNote && (
          <p className="handwriting held-note" data-queue-note>
            {queueNote}
          </p>
        )}
        {known.length > 0 && <CaseSummary pages={known} />}
      </div>
      {pages.length > 0 && <CardTray />}
    </div>
  );
}

/** A desktop puzzle's question page: open, then answered in a few words. */
function PuzzleQuestion({
  puzzle,
  state,
}: {
  puzzle: DesktopPuzzle;
  state: "open" | "answered";
}) {
  return state === "answered" ? (
    <article
      className="deduction-page solved fact puzzle-question"
      data-puzzle={puzzle.id}
      data-puzzle-state="answered"
    >
      <small>ANSWERED</small>
      <p className="handwriting page-question">{puzzle.question}</p>
      <p className="fact-text">{puzzle.answer}</p>
    </article>
  ) : (
    <article
      className="deduction-page open-question puzzle-question"
      data-puzzle={puzzle.id}
      data-puzzle-state="open"
    >
      <small>OPEN QUESTION</small>
      <p className="handwriting page-question">{puzzle.question}</p>
    </article>
  );
}

/** Solved pages of earlier chapters, as plain facts under their chapter. */
function CaseSummary({ pages }: { pages: Deduction[] }) {
  const chapters = [...new Set(pages.map((d) => d.chapter))];
  return (
    <section className="case-summary" aria-labelledby="case-summary-title">
      <h3 id="case-summary-title">What I know so far</h3>
      {chapters.map((c) => (
        <div key={c} className="case-chapter">
          <h4>{chapterTitle(c)}</h4>
          <ul>
            {pages
              .filter((d) => d.chapter === c)
              .map((d) => (
                <li key={d.id} className="case-fact" data-fact={d.id}>
                  {d.fact}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/**
 * Pinned cards, newest first, with the cards solved pages already used
 * filed after them (they stay usable: a card can fill blanks on more than
 * one page).
 */
function useCardGroups() {
  const cards = usePinnedCards(),
    solved = useGame((s) => s.deductionsSolved),
    evidence = useGame((s) => s.evidence);
  const used = cardsUsedBy(solved, evidence);
  const newest = sortCards(cards, "newest");
  return {
    all: cards,
    active: newest.filter((c) => !used.has(c.id)),
    solved: newest.filter((c) => used.has(c.id)),
  };
}

/** The player's pinned cards beside the questions, ready to drag into a blank. */
function CardTray() {
  const groups = useCardGroups(),
    [query, setQuery] = useState(""),
    [showSolved, setShowSolved] = useState(false);
  const active = filterCards(groups.active, query, "All"),
    solved = filterCards(groups.solved, query, "All");
  // Filtering opens the fold when a solved card matches.
  const openSolved = showSolved || (!!query && solved.length > 0);
  const tile = (c: PinCard) => (
    <div
      className="tray-card"
      key={c.id}
      data-card={c.id}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", c.id);
        e.dataTransfer.effectAllowed = "copy";
      }}
    >
      <small>{c.app}</small>
      <strong>{c.title}</strong>
    </div>
  );
  return (
    <aside className="card-tray" aria-label="Your pinned cards">
      <h3>Your cards · newest first</h3>
      <input
        aria-label="Filter your cards"
        placeholder="Filter…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {groups.all.length === 0 && (
        <p>
          Nothing pinned yet. Right-click anything, or focus it and press
          Shift+F10, to keep it.
        </p>
      )}
      {active.map(tile)}
      {groups.solved.length > 0 && (
        <div className="tray-solved">
          <button
            className="tray-solved-toggle"
            aria-expanded={openSolved}
            aria-controls="tray-solved-cards"
            onClick={() => setShowSolved(!openSolved)}
          >
            <span aria-hidden="true">{openSolved ? "▾" : "▸"}</span> Solved (
            {groups.solved.length})
          </button>
          <div id="tray-solved-cards" hidden={!openSolved}>
            {solved.map(tile)}
          </div>
        </div>
      )}
    </aside>
  );
}

export function EvidenceTab() {
  const g = useGame(),
    groups = useCardGroups(),
    cards = groups.all,
    [query, setQuery] = useState(""),
    [app, setApp] = useState("All"),
    [sort, setSort] = useState<PinSort>("newest"),
    [showSolved, setShowSolved] = useState(false);
  const apps = ["All", ...new Set(cards.map((c) => c.app))];
  const solvedIds = new Set(groups.solved.map((c) => c.id));
  const shown = sortCards(filterCards(cards, query, app), sort);
  const open = shown.filter((c) => !solvedIds.has(c.id)),
    filed = shown.filter((c) => solvedIds.has(c.id));
  const card = (c: PinCard) => (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
      className="evidence-card"
      key={c.id}
      data-card={c.id}
    >
      <small>{c.app}</small>
      <h3>{c.title}</h3>
      <p>{c.body.slice(0, 180)}</p>
      <footer>
        <small>{c.date.replace("T", " · ")}</small>
        <button
          className="unpin"
          aria-label={`Unpin ${c.title}`}
          onClick={() => g.unpin(c.id)}
        >
          Unpin
        </button>
      </footer>
    </article>
  );
  return (
    <div className="evidence-tab">
      <div className="evidence-controls">
        <input
          data-app-search
          aria-label="Search pinned cards"
          placeholder="Search your cards…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filter by source"
          value={apps.includes(app) ? app : "All"}
          onChange={(e) => setApp(e.target.value)}
        >
          {apps.map((a) => (
            <option key={a} value={a}>
              {a === "All" ? "All sources" : a}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort cards"
          value={sort}
          onChange={(e) => setSort(e.target.value as PinSort)}
        >
          <option value="newest">Newest first</option>
          <option value="pinned">Oldest first</option>
          <option value="date">Date</option>
          <option value="source">Source</option>
        </select>
        <small className="pin-count">
          {cards.length} of {MAX_PINS} pinned
        </small>
      </div>
      <div className="evidence-grid">
        {cards.length === 0 ? (
          <p>
            Right-click anything (or focus it and press Shift+F10 or the menu
            key), or drag it onto “Pin here” on the taskbar, to keep it here.
          </p>
        ) : shown.length === 0 ? (
          <p>No pinned cards match.</p>
        ) : open.length === 0 ? (
          <p>Every card that matches is filed under Solved.</p>
        ) : (
          open.map(card)
        )}
      </div>
      {filed.length > 0 && (
        <div className="evidence-solved">
          <button
            className="tray-solved-toggle"
            aria-expanded={showSolved}
            onClick={() => setShowSolved(!showSolved)}
          >
            <span aria-hidden="true">{showSolved ? "▾" : "▸"}</span> Solved (
            {filed.length})
          </button>
          {showSolved && <div className="evidence-grid">{filed.map(card)}</div>}
        </div>
      )}
    </div>
  );
}

function TimelineTab() {
  const cards = usePinnedCards();
  return (
    <div className="timeline">
      {sortCards(cards, "date").map((c) => (
        <article key={c.id}>
          <small>{c.date.replace("T", " · ")}</small>
          <h3>{c.title}</h3>
          <p>{c.body.slice(0, 200)}</p>
        </article>
      ))}
    </div>
  );
}

/**
 * A blank that takes a pinned card. Mouse: drag a card onto it. Keyboard:
 * focus it, press Enter, and choose from the list of pinned cards. Empty, it
 * says what kind of card it takes ("a timestamp").
 */
function CardSlot({
  label,
  kind,
  value,
  disabled,
  onChange,
}: {
  label: string;
  kind: string;
  value: string;
  disabled: boolean;
  onChange: (id: string) => void;
}) {
  const groups = useCardGroups(),
    snapshots = useGame((s) => s.pinCards),
    [picking, setPicking] = useState(false),
    [over, setOver] = useState(false),
    [nudge, setNudge] = useState(false),
    slot = useRef<HTMLSpanElement>(null),
    list = useRef<HTMLDivElement>(null);
  const chosen = value ? pinnedCard(value, snapshots) : null;
  const cards = [...groups.active, ...groups.solved];
  const describedBy = `${label.replace(/[^\w]/g, "-")}-kind`;
  useEffect(() => {
    if (picking)
      // The first card, or the Close button when there are none.
      list.current?.querySelector<HTMLElement>("button")?.focus();
  }, [picking]);
  const close = () => {
    setPicking(false);
    slot.current?.focus();
  };
  const choose = (id: string) => {
    onChange(id);
    close();
  };
  const onListKey = (e: KeyboardEvent) => {
    const options = [
      ...(list.current?.querySelectorAll<HTMLElement>("[role=option]") || []),
    ];
    const at = options.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next =
        (at + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
        options.length;
      options[next]?.focus();
    }
  };
  return (
    <span className="card-slot-wrap">
      <span
        ref={slot}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-describedby={describedBy}
        aria-haspopup="listbox"
        aria-expanded={picking}
        aria-disabled={disabled}
        data-kind={kind}
        className={`card-slot ${chosen ? "filled" : ""} ${over ? "over" : ""}`}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOver(false);
          if (disabled) return;
          const id = e.dataTransfer.getData("text/plain");
          if (useGame.getState().evidence.includes(id)) onChange(id);
        }}
        onClick={() => {
          if (disabled) return;
          setNudge(true);
          setTimeout(() => setNudge(false), 2200);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPicking(true);
          } else if ((e.key === "Delete" || e.key === "Backspace") && value) {
            e.preventDefault();
            onChange("");
          }
        }}
      >
        {chosen ? chosen.title : kind}
      </span>
      <span id={describedBy} hidden>
        {`Takes ${kind}. Drag a card here, or press Enter to choose one.`}
      </span>
      {nudge && !picking && (
        <span className="slot-nudge" role="status">
          Drag one of your cards here: {kind}.
        </span>
      )}
      {picking && (
        <div
          ref={list}
          className="slot-picker"
          role="listbox"
          aria-label={`Choose a card for ${label}`}
          onKeyDown={onListKey}
        >
          {cards.length === 0 && (
            <p>
              No pinned cards yet. <button onClick={close}>Close</button>
            </p>
          )}
          {cards.map((c) => (
            <button
              key={c.id}
              data-card={c.id}
              role="option"
              aria-selected={c.id === value}
              onClick={() => choose(c.id)}
            >
              <small>{c.app}</small> {c.title}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

function DeductionPage({
  deduction: d,
  revealed,
  locked,
}: {
  deduction: Deduction;
  /** A card for this page is pinned: its word choices show. */
  revealed: boolean;
  locked: boolean;
}) {
  const g = useGame(),
    [answers, setAnswers] = useState<string[]>(Array(d.slots.length).fill(""));
  // The tier shown is part of the save, so closing the Notebook keeps it.
  const hint = hintTierOf(g, d.id);
  const solved = g.deductionsSolved.includes(d.id);
  // Solved while the page is open: the stamp lands and confetti bursts.
  // A page that was already solved just shows its stamp.
  const [landed, setLanded] = useState(false),
    [shake, setShake] = useState(0),
    wasSolved = useRef(solved);
  useEffect(() => {
    if (solved && !wasSolved.current) setLanded(true);
    wasSolved.current = solved;
  }, [solved]);
  useEffect(
    () =>
      triggers.subscribe((e) => {
        if (e.type === "deductionWrong" && e.id === d.id)
          setShake((n) => n + 1);
      }),
    [d.id],
  );
  // The shake (or, with Reduce Motion, a rose tint) lasts a moment.
  useEffect(() => {
    if (!shake) return;
    const t = setTimeout(() => setShake(0), 650);
    return () => clearTimeout(t);
  }, [shake]);
  // A running countdown: read with a selector so it updates every second.
  const pause = useGame((s) =>
    Math.max(0, (s.cooldowns[d.id] ?? 0) - s.playtimeSeconds),
  );
  const update = (i: number, v: string) =>
    setAnswers((a) => a.map((x, j) => (i === j ? v : x)));
  if (solved)
    // Solved: the page folds into what it established.
    return (
      <article className="deduction-page solved fact" data-deduction={d.id}>
        <small>{d.id} · SOLVED</small>
        <h2>{d.title}</h2>
        <p className="fact-text">{d.fact}</p>
        <SolvedCards deduction={d} />
        {landed ? (
          <span className="stamp-burst">
            <SolvedStamp />
            {!g.settings.reduceMotion && <Confetti seed={d.id.length} />}
          </span>
        ) : (
          <strong className="stamp">SOLVED</strong>
        )}
      </article>
    );
  const hasWords = d.slots.some((s) => s.type === "word");
  return (
    <article
      className={`deduction-page ${revealed ? "" : "open-question"} ${shake ? "wrong-shake" : ""}`}
      data-deduction={d.id}
    >
      <small>
        {d.id} · {locked ? "KEEP LOOKING" : "OPEN QUESTION"}
      </small>
      <h2>{d.title}</h2>
      <p className="handwriting page-question">{d.question}</p>
      <p className="deduction-sentence">
        {d.sentence.split(/(\{\d+\})/).map((part, i) => {
          const match = part.match(/\{(\d+)\}/);
          if (!match) return <span key={i}>{part}</span>;
          const index = Number(match[1]),
            slot = d.slots[index],
            label = `${d.id} answer ${index + 1}`;
          if (slot.type === "card" && locked)
            // Waiting on the page above: shown, but not a control yet.
            return (
              <span key={i} className="card-slot locked" data-kind={slot.kind}>
                {slot.kind}
              </span>
            );
          if (slot.type === "card")
            return (
              <CardSlot
                key={i}
                label={label}
                kind={slot.kind}
                value={answers[index]}
                disabled={locked}
                onChange={(v) => update(index, v)}
              />
            );
          if (!revealed || locked)
            // The choices stay hidden until a card for this page is pinned.
            return (
              <span
                key={i}
                className="word-blank"
                role="img"
                aria-label="a word, chosen later"
              >
                ……
              </span>
            );
          return (
            <select
              key={i}
              aria-label={label}
              value={answers[index]}
              onChange={(e) => update(index, e.target.value)}
            >
              <option value="">choose…</option>
              {slot.options.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          );
        })}
      </p>
      {locked ? (
        <p className="page-note">Finish the question above first.</p>
      ) : (
        <>
          {!revealed && hasWords && (
            <p className="page-note">
              The word choices appear once I’ve pinned a card for this page.
            </p>
          )}
          <div className="row">
            <button
              className="primary"
              disabled={answers.some((a) => !a) || pause > 0}
              onClick={() => g.solve(d.id, answers)}
            >
              {pause > 0 ? `Take a breath… ${pause}s` : "Solve deduction"}
            </button>
            <button
              className={
                hintShouldPulse(g.attempts[d.id] || 0, pause)
                  ? "hint-pulse"
                  : ""
              }
              disabled={hintsExhausted(hint)}
              onClick={() => askHint(d.id)}
            >
              Ask Professor {hintCounter(hint)}
            </button>
          </div>
          {hint >= 0 && <p className="hint">{d.hints[hint]}</p>}
        </>
      )}
    </article>
  );
}

/** The cards a solved page used, folded away under the fact. */
function SolvedCards({ deduction: d }: { deduction: Deduction }) {
  const evidence = useGame((s) => s.evidence),
    snapshots = useGame((s) => s.pinCards);
  const titles = d.slots.flatMap((slot) => {
    if (slot.type !== "card") return [];
    const card = pinnedCard(cardShownFor(slot, evidence), snapshots);
    return card ? [card.title] : [];
  });
  if (!titles.length) return null;
  return (
    <details className="fact-cards">
      <summary>Cards I used ({titles.length})</summary>
      <ul>
        {titles.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </details>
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
