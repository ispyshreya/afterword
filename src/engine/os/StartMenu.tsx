import { useState } from "react";
import { motion } from "framer-motion";
import { fileIconName, Icon, appNames } from "../../art-next/PixelSprite";
import { useGame } from "../state/store";
import { viewOf } from "../../content/visibility";
import { FsNode, fsView } from "../../content/filesystem";
import { openNode } from "./openFile";
import { useSearchReport } from "./useSearchReport";
import type { OpenApp } from "./WindowManager";
import { REDUCED_MS } from "../vfx/effects";
import { NewsDot, newsProps } from "./NewsDot";
import { appHasNews } from "../../content/news";
import { useUnreadChat } from "./Notifications";

export function startMenuApps(tidepoolListed: boolean): string[] {
  return [
    ...appNames.filter((n) => n !== "TIDEPOOL" || tidepoolListed),
    "Chat",
    "Case File",
  ];
}

/** Files opened most recently first (spec: Documents, recent files). */
export function recentDocuments(
  files: readonly FsNode[],
  opened: Record<string, number>,
  limit = 6,
): FsNode[] {
  const byId = new Map(files.map((f) => [f.id, f]));
  return Object.entries(opened)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => byId.get(id))
    .filter((f): f is FsNode => !!f)
    .slice(0, limit);
}

/** Programs and files whose names match a start-menu search. */
export function startSearch(
  query: string,
  programs: readonly string[],
  files: readonly FsNode[],
) {
  const q = query.trim().toLowerCase();
  if (!q) return { programs: [], files: [] };
  return {
    programs: programs.filter((p) => p.toLowerCase().includes(q)).slice(0, 4),
    files: files.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 6),
  };
}

export default function StartMenu({
  open,
  onClose,
  onPortal,
}: {
  open: OpenApp;
  onClose: () => void;
  /** Back to the contractor portal (the caller saves). */
  onPortal: () => void;
}) {
  const g = useGame(),
    [query, setQuery] = useState("");
  useSearchReport("Start", query);
  const programs = startMenuApps(g.gate("tidepoolInStartMenu"));
  const files = fsView(viewOf(g)).files;
  const recent = recentDocuments(files, g.openedFiles);
  const found = startSearch(query, programs, files);
  const unread = useUnreadChat();
  const isNew = (name: string) =>
    name === "Chat" ? unread > 0 : appHasNews(g.fresh, g.appNews, name);
  const launch = (name: string) => {
    open(name);
    onClose();
  };
  const openFile = (f: FsNode) => {
    openNode(open, f);
    onClose();
  };
  // Reduce Motion: the menu and its entries fade in together in 80 ms.
  const still = g.settings.reduceMotion,
    fade = { duration: REDUCED_MS / 1000 };
  let n = 0;
  const item = () => ({
    initial: { opacity: 0, y: still ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    transition: still ? fade : { delay: 0.02 * n++, duration: 0.16 },
  });
  return (
    <motion.div
      className="start-menu"
      initial={{ y: still ? 0 : 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={
        still ? fade : { type: "spring", stiffness: 520, damping: 34 }
      }
    >
      <header className="start-head">
        <h2>Wren Castellano</h2>
        <p>Bramble OS · WREN-MBP</p>
      </header>
      <section className="start-programs" aria-label="Programs">
        <small className="start-label">PROGRAMS</small>
        <div className="start-grid">
          {programs.map((name) => (
            <motion.button
              key={name}
              {...item()}
              {...newsProps(isNew(name))}
              onClick={() => launch(name)}
            >
              <Icon name={name} size={22} />
              {name}
              {isNew(name) && <NewsDot corner />}
            </motion.button>
          ))}
        </div>
      </section>
      <section className="start-side">
        <input
          className="start-search"
          aria-label="Search programs and files"
          placeholder="Search programs and files…"
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            if (query) setQuery("");
            else onClose();
          }}
        />
        {query.trim() ? (
          <div className="start-results" aria-label="Search results">
            {!found.programs.length && !found.files.length && (
              <p className="start-empty">Nothing on this device matches.</p>
            )}
            {found.programs.map((name) => (
              <button
                key={"p" + name}
                aria-label={`Open ${name}`}
                onClick={() => launch(name)}
              >
                <Icon name={name} size={18} />
                <span>{name}</span>
              </button>
            ))}
            {found.files.map((f) => (
              <button key={f.path} title={f.parent} onClick={() => openFile(f)}>
                <Icon name={fileIconName(f.kind)} size={18} />
                <span>{f.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="start-recent" aria-label="Documents">
            <small className="start-label">DOCUMENTS</small>
            {recent.length ? (
              recent.map((f) => (
                <motion.button
                  key={f.path}
                  {...item()}
                  title={f.parent}
                  onClick={() => openFile(f)}
                >
                  <Icon name={fileIconName(f.kind)} size={18} />
                  <span>{f.name}</span>
                </motion.button>
              ))
            ) : (
              <p className="start-empty">Files you open show up here.</p>
            )}
          </div>
        )}
        <div className="start-system">
          <motion.button
            {...item()}
            onClick={() => {
              onPortal();
              onClose();
            }}
          >
            Contractor portal
          </motion.button>
          <motion.button {...item()} onClick={() => g.requestQuit(true)}>
            Shut Down…
          </motion.button>
        </div>
      </section>
    </motion.div>
  );
}
