import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { canon } from "../../content/canon";
import {
  deductions,
  checkDeduction,
  WRONG_SOLVES_BEFORE_PAUSE,
  SOLVE_PAUSE_SECONDS,
} from "../../content/deductions";
import {
  corruptionLevels,
  marcusGreetings,
  toolUnlocks,
  lockdownOrder,
  marcusOnSolve,
} from "../../content/chapters";
import { evidenceById } from "../../content/evidence";
import { contentById } from "../../content";
import {
  MAX_PINS,
  PinCard,
  chatDeliveries,
  chatIndex,
  chatLineEvidence,
  chatClock,
  toPinCard,
} from "../../content/pins";
import { ContentItem } from "../../content/types";
import { EndingId, chooseEnding } from "../../content/endings";
import { audio } from "../audio/AudioEngine";
import { triggers } from "../systems/triggers";
import { readSaves, writeSave, decodeSave } from "./saves";
export type Settings = {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
  voice: number;
  textSize: number;
  transcriptSpeed: string;
  reduceMotion: boolean;
  reduceFlashing: boolean;
  crt: boolean;
  fullscreen: boolean;
};
export const defaultSettings: Settings = {
  master: 60,
  music: 32,
  sfx: 55,
  ambience: 30,
  voice: 45,
  textSize: 100,
  transcriptSpeed: "normal",
  reduceMotion: false,
  reduceFlashing: false,
  crt: false,
  fullscreen: false,
};
export type ChatMessage = {
  who: "Marcus" | "You";
  text: string;
  chapter: number;
  at: number;
  /** Set when this bubble is itself a piece of evidence. */
  evidenceId?: string;
};
export type GameData = {
  chapter: number;
  chapterSeconds: number;
  flags: string[];
  toolsUnlocked: string[];
  openedFiles: Record<string, number>;
  evidence: string[];
  deductionsSolved: string[];
  attempts: Record<string, number>;
  chatLog: ChatMessage[];
  corruption: number;
  endingsSeen: EndingId[];
  playtimeSeconds: number;
  inGameClock: string;
  priyaNotes: string[];
  killedOwnAfterglow: boolean;
  mounted: boolean;
  mountSeconds: number;
  wipeSeconds: number | null;
  ending: EndingId | null;
  started: boolean;
  photosTagged: string[];
  closedAccounts: string[];
  tags: Record<string, string>;
  settings: Settings;
  hintsUsed: number;
  lockdownAt: number | null;
  notebookNotes: string[];
  /** Snapshots of pinned items that are not authored content (chat bubbles, log rows). */
  pinCards: Record<string, PinCard>;
  /** Evidence chat lines scheduled for delivery, due in play seconds. */
  pendingChats: { id: string; due: number }[];
  /** Deduction id -> play second when the solve pause ends. */
  cooldowns: Record<string, number>;
};
export const initialData = (): GameData => ({
  chapter: 0,
  chapterSeconds: 0,
  flags: [],
  toolsUnlocked: ["Catalog", "Tag", "Close Account"],
  openedFiles: {},
  evidence: [],
  deductionsSolved: [],
  attempts: {},
  chatLog: [{ who: "Marcus", text: marcusGreetings[0], chapter: 0, at: 0 }],
  corruption: 0,
  endingsSeen: [],
  playtimeSeconds: 0,
  inGameClock: canon.dates.present,
  priyaNotes: [],
  killedOwnAfterglow: false,
  mounted: false,
  mountSeconds: 0,
  wipeSeconds: null,
  ending: null,
  started: false,
  photosTagged: [],
  closedAccounts: [],
  tags: {},
  settings: { ...defaultSettings },
  hintsUsed: 0,
  lockdownAt: null,
  notebookNotes: [],
  pinCards: {},
  pendingChats: [],
  cooldowns: {},
});
type Actions = {
  newGame: () => void;
  flag: (id: string) => void;
  openEvidence: (id: string) => void;
  /** Pin any item. Returns false when nothing was pinned. */
  pin: (id: string, item?: ContentItem) => boolean;
  unpin: (id: string) => void;
  /** Deliver an evidence chat line from Marcus (once). */
  sayEvidence: (id: string) => void;
  /** Report audio playback position so timed chat lines can fire. */
  playback: (fileId: string, seconds: number) => void;
  solve: (id: string, answers: string[]) => boolean;
  advance: (chapter: number) => void;
  chat: (text: string, who?: "Marcus" | "You") => void;
  tag: (id: string, tag: string) => void;
  closeAccount: (name: string) => void;
  tick: () => void;
  mount: () => void;
  startWipe: () => void;
  finish: (
    action: "timer" | "handover" | "press" | "owen",
    attached?: boolean,
  ) => boolean;
  setEnding: (id: EndingId) => void;
  readPriya: (id: string) => void;
  submitReport: (personId: string) => void;
  setting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  save: (slot: string) => Promise<void>;
  load: (value: unknown) => boolean;
  toolAvailable: (tool: string) => boolean;
  toast: (text: string) => void;
  toastText: string;
  quitRequested: boolean;
  requestQuit: (value: boolean) => void;
  debug: boolean;
  setDebug: (value: boolean) => void;
  bootReady: boolean;
  setBootReady: () => void;
};
export const useGame = create<GameData & Actions>()(
  persist(
    (set, get) => ({
      ...initialData(),
      toastText: "",
      quitRequested: false,
      debug: false,
      bootReady: false,
      setBootReady: () => set({ bootReady: true }),
      setDebug: (value) => set({ debug: value }),
      requestQuit: (value) => set({ quitRequested: value }),
      toast: (text) => {
        set({ toastText: text });
        setTimeout(() => {
          if (get().toastText === text) set({ toastText: "" });
        }, 5000);
      },
      newGame: () => {
        const { settings, endingsSeen } = get();
        set({ ...initialData(), settings, endingsSeen, started: true });
      },
      flag: (id) => {
        if (!get().flags.includes(id)) {
          set((s) => ({ flags: [...s.flags, id] }));
          triggers.emit("flag", id);
        }
      },
      chat: (text, who = "Marcus") => {
        set((s) => ({
          chatLog: [
            ...s.chatLog,
            { who, text, chapter: s.chapter, at: s.playtimeSeconds },
          ],
        }));
        triggers.emit("chat", who, text);
      },
      openEvidence: (id) => {
        const s = get(),
          item = evidenceById[id];
        set({ openedFiles: { ...s.openedFiles, [id]: s.playtimeSeconds } });
        triggers.emit("fileOpened", id);
        for (const rule of chatDeliveries)
          if (
            rule.onOpen?.includes(id) &&
            s.chapter >= rule.fromChapter &&
            !get().chatLog.some((m) => m.evidenceId === rule.evidenceId) &&
            !get().pendingChats.some((p) => p.id === rule.evidenceId)
          )
            set((g) => ({
              pendingChats: [
                ...g.pendingChats,
                {
                  id: rule.evidenceId,
                  due: g.playtimeSeconds + (rule.delay ?? 0),
                },
              ],
            }));
        if (id === "E_OWEN_DRAFT") get().flag("foundOwenDraft");
        if (id === "E_PRIYA_NOTES") {
          get().readPriya("intake");
          if (s.lockdownAt === null) {
            set({ lockdownAt: s.playtimeSeconds });
            get().chat(
              `You opened 0388_notes.txt at ${new Date(canon.dates.present).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}. I'd like you to stay inside the Catalog from here on. This is for your protection. Some of what's on that machine is upsetting, and people who spend too long with the dead start to see patterns that aren't there. Priya did.`,
            );
            get().toast("Permissions updated by Trust & Safety");
          }
        }
        if (item) triggers.emit("evidenceViewed", id);
      },
      pin: (id, item) => {
        const s = get();
        let target = id,
          snapshot: PinCard | null = null;
        const index = chatIndex(id);
        if (index !== null) {
          const message = s.chatLog[index];
          if (!message) return false;
          if (message.evidenceId) target = message.evidenceId;
          else
            snapshot = {
              id,
              title: `${message.who} · ${chatClock(message.at)}`,
              app: "Chat",
              folder: message.who,
              body: message.text,
              date: canon.dates.present.slice(0, 10),
            };
        } else if (
          chatLineEvidence.has(id) &&
          !s.chatLog.some((m) => m.evidenceId === id)
        )
          return false;
        else if (!contentById[id]) {
          if (!item) return false;
          snapshot = toPinCard(item);
        }
        if (s.evidence.includes(target)) {
          get().toast("Already in your Notebook.");
          return false;
        }
        if (s.evidence.length >= MAX_PINS) {
          get().toast("Your Notebook is full. Unpin something first.");
          return false;
        }
        set({
          evidence: [...s.evidence, target],
          ...(snapshot
            ? { pinCards: { ...s.pinCards, [target]: snapshot } }
            : {}),
        });
        audio.sfx("pin");
        get().toast("Pinned to your Notebook");
        triggers.emit("evidencePinned", target);
        if (target === "E_DELETED_147")
          get().chat(
            "ha, cloud sync does that. ghost deletions. seen it a hundred times. don't sweat it, just catalog what's left.",
          );
        if (target === "E_AFTERGLOW_PROC")
          get().chat("oh that's ours! Afterword intake agent, totally normal.");
        if (target === "E_BANGOR_2010" && get().lockdownAt === null) {
          set({ lockdownAt: s.playtimeSeconds });
          get().chat(
            "I can see what you are opening. Stay inside the Catalog.",
          );
        }
        return true;
      },
      unpin: (id) => {
        const s = get();
        if (!s.evidence.includes(id)) return;
        const pinCards = { ...s.pinCards };
        delete pinCards[id];
        set({ evidence: s.evidence.filter((e) => e !== id), pinCards });
        triggers.emit("evidenceUnpinned", id);
      },
      sayEvidence: (id) => {
        const s = get(),
          item = evidenceById[id];
        if (!item || s.chatLog.some((m) => m.evidenceId === id)) return;
        set({
          chatLog: [
            ...s.chatLog,
            {
              who: "Marcus",
              text: item.body,
              chapter: s.chapter,
              at: s.playtimeSeconds,
              evidenceId: id,
            },
          ],
          pendingChats: s.pendingChats.filter((p) => p.id !== id),
        });
        triggers.emit("chat", "Marcus", item.body);
      },
      playback: (fileId, seconds) => {
        const s = get();
        for (const rule of chatDeliveries)
          if (
            rule.playback?.file === fileId &&
            seconds >= rule.playback.at &&
            s.chapter >= rule.fromChapter
          )
            get().sayEvidence(rule.evidenceId);
      },
      solve: (id, answers) => {
        const s = get(),
          d = deductions.find((i) => i.id === id);
        if (!d || d.chapter !== s.chapter || s.deductionsSolved.includes(id))
          return false;
        if ((s.cooldowns[id] ?? 0) > s.playtimeSeconds) return false;
        const index = deductions
          .filter((i) => i.chapter === s.chapter)
          .findIndex((i) => i.id === id);
        if (
          index > 0 &&
          !s.deductionsSolved.includes(
            deductions.filter((i) => i.chapter === s.chapter)[index - 1].id,
          )
        )
          return false;
        if (
          !checkDeduction(d, answers) ||
          d.slots.some(
            (slot) => slot.type === "card" && !s.evidence.includes(slot.answer),
          )
        ) {
          const attempts = (s.attempts[id] || 0) + 1,
            pause = attempts % WRONG_SOLVES_BEFORE_PAUSE === 0;
          set({
            attempts: { ...s.attempts, [id]: attempts },
            ...(pause
              ? {
                  cooldowns: {
                    ...s.cooldowns,
                    [id]: s.playtimeSeconds + SOLVE_PAUSE_SECONDS,
                  },
                }
              : {}),
          });
          audio.sfx("wrong");
          get().toast(
            pause
              ? "Professor thinks you should take a breath and look again."
              : "The pieces don’t quite fit. Look again.",
          );
          return false;
        }
        set({ deductionsSolved: [...s.deductionsSolved, id] });
        audio.sfx("solved");
        triggers.emit("deductionSolved", id);
        if (marcusOnSolve[id]) get().chat(marcusOnSolve[id]);
        if (id === "D5.1")
          set((g) => ({ toolsUnlocked: [...g.toolsUnlocked, "Decryptor"] }));
        if (id === "D3.3")
          set((g) => ({
            notebookNotes: [
              ...g.notebookNotes,
              "Owen Brandt is a deputy in Port Ellery…",
            ],
          }));
        if (
          deductions
            .filter((i) => i.chapter === s.chapter)
            .every((i) => get().deductionsSolved.includes(i.id))
        )
          get().advance(s.chapter + 1);
        void get().save("autosave");
        return true;
      },
      advance: (chapter) => {
        if (chapter > 7) return;
        set({
          chapter,
          chapterSeconds: 0,
          corruption: corruptionLevels[chapter],
          toolsUnlocked: Object.keys(toolUnlocks).filter(
            (t) =>
              toolUnlocks[t] <= chapter &&
              (t !== "Decryptor" || get().deductionsSolved.includes("D5.1")),
          ),
        });
        get().chat(marcusGreetings[chapter]);
        triggers.emit("chapterChanged", String(chapter));
        get().toast(
          `Chapter ${chapter} — ${["Intake", "Inventory", "Dead Air", "Ghost in the Machine", "The Lantern Girl", "Undertow", "Executor", "TIDEPOOL"][chapter]}`,
        );
        if (chapter === 5) void get().save("chapter5");
        void get().save("autosave");
      },
      tag: (id, tag) => {
        set((s) => ({
          tags: { ...s.tags, [id]: tag },
          photosTagged:
            tag === "Keep for Family" && !s.photosTagged.includes(id)
              ? [...s.photosTagged, id]
              : s.photosTagged,
        }));
        if (id.includes("Devan") && tag === "Sensitive")
          get().flag("flaggedDevan");
        if (
          get().chapter >= 2 &&
          [
            "Tess",
            "Devan",
            "Mom",
            "Dr. Lena Okafor",
            "Sam",
            "low tide crew",
            "unknown number",
          ].includes(id) &&
          !get().flags.includes("threadTagged")
        ) {
          get().flag("threadTagged");
          audio.sfx("unlock");
          get().chat(
            "here, so your exports have proper timestamps for the police packet.",
          );
        }
        triggers.emit("fileTagged", id, tag);
      },
      closeAccount: (name) => {
        if (!get().closedAccounts.includes(name))
          set((s) => ({ closedAccounts: [...s.closedAccounts, name] }));
        audio.sfx("solved");
      },
      submitReport: (personId) => {
        const s = get();
        if (s.chapter === 5 && (personId === "tess" || personId === "callie")) {
          get().flag("accusedTess");
          get().setEnding("E0");
        } else if (personId === "marcus" || personId === "kessler")
          get().toast(
            "Report bounced: Afterword staff can't be reported through Afterword systems.",
          );
        else {
          get().chat("got it, forwarded :)");
          const line = "…did that feel right?";
          if (!s.notebookNotes.includes(line))
            set((g) => ({ notebookNotes: [...g.notebookNotes, line] }));
        }
      },
      readPriya: (id) => {
        if (!get().priyaNotes.includes(id))
          set((s) => ({ priyaNotes: [...s.priyaNotes, id] }));
      },
      tick: () => {
        const s = get();
        if (!s.started || s.ending) return;
        const seconds = s.playtimeSeconds + 1;
        set({
          playtimeSeconds: seconds,
          chapterSeconds: s.chapterSeconds + 1,
          inGameClock: new Date(
            new Date(canon.dates.present).getTime() + seconds * 1000,
          ).toISOString(),
          mountSeconds: s.mounted ? s.mountSeconds + 1 : 0,
        });
        if (
          s.chapter === 0 &&
          s.flags.includes("consoleOpened") &&
          s.flags.includes("desktopCataloged") &&
          s.closedAccounts.includes("Streamly") &&
          s.photosTagged.length >= 5
        )
          get().advance(1);
        for (const p of s.pendingChats)
          if (p.due <= seconds) get().sayEvidence(p.id);
        if (s.mounted && s.mountSeconds >= 180 && s.wipeSeconds === null)
          get().startWipe();
        if (s.wipeSeconds !== null) {
          if (s.wipeSeconds <= 1) get().finish("timer");
          else set({ wipeSeconds: s.wipeSeconds - 1 });
        }
        if (s.chapter === 7 && s.chapterSeconds === 19) {
          get().flag("listenerAppeared");
          audio.sfx("notification");
          get().toast("A new file appeared on the Desktop.");
        }
        if (seconds % 120 === 0) void get().save("autosave");
        if (s.chapterSeconds === 360 && s.chapter < 5)
          get().chat(
            "little nudge: the Notebook keeps your open questions. Professor might have an idea :)",
          );
      },
      mount: () => {
        if (get().chapter !== 7) {
          get().toast("This volume is locked by the device administrator.");
          return;
        }
        set({ mounted: true, mountSeconds: 0 });
        get().toast("TIDEPOOL mounted as drive T:");
        audio.sfx("unlock");
        void get().save("autosave");
      },
      startWipe: () => {
        if (get().wipeSeconds !== null) return;
        set({ wipeSeconds: 300 });
        get().chat("I'm sorry it came to this. It isn't personal.");
        audio.sfx("lockdown");
        void get().save("autosave");
      },
      finish: (action, attached = false) => {
        const s = get();
        if (s.chapter !== 7 || !s.mounted) return false;
        if (action === "press" && attached) get().flag("pressTestimony");
        const ending = chooseEnding(
          action,
          attached,
          s.priyaNotes.length,
          s.killedOwnAfterglow,
        );
        if (!ending) {
          get().toast("he needs to hear her. attach the recording.");
          audio.voice("Wren");
          return false;
        }
        get().setEnding(ending);
        return true;
      },
      setEnding: (id) => {
        if (get().hintsUsed === 0) get().flag("endingNoHints_" + id);
        set((s) => ({
          ending: id,
          endingsSeen: s.endingsSeen.includes(id)
            ? s.endingsSeen
            : [...s.endingsSeen, id],
          wipeSeconds: null,
        }));
        void get().save("autosave");
        triggers.emit("ending", id);
      },
      setting: (key, value) => {
        set((s) => ({ settings: { ...s.settings, [key]: value } }));
        const settings = get().settings;
        audio.setVolumes({
          master: settings.master,
          music: settings.music,
          sfx: settings.sfx,
          ui: settings.sfx,
          ambience: settings.ambience,
          voice: settings.voice,
        });
        if (key === "fullscreen") void window.afterword?.setFullscreen(!!value);
        void writeSave("settings", settings);
        triggers.emit("settingChanged", key, String(value));
      },
      save: async (slot) => {
        const state = pickData(get());
        await writeSave(slot, {
          state,
          version: 1,
          savedAt: new Date().toISOString(),
        });
      },
      load: (value) => {
        try {
          const decoded = decodeSave(value);
          const current = get();
          set({
            ...initialData(),
            ...decoded,
            endingsSeen: [
              ...new Set([
                ...current.endingsSeen,
                ...(decoded.endingsSeen as EndingId[]),
              ]),
            ],
            settings: current.settings,
            ending: null,
          } as GameData);
          get().toast("Progress restored. Welcome back.");
          return true;
        } catch (err) {
          get().toast((err as Error).message);
          return false;
        }
      },
      toolAvailable: (tool) => {
        const s = get();
        if (!s.toolsUnlocked.includes(tool)) return false;
        if (
          tool === "Metadata Inspector" &&
          !s.flags.includes("threadTagged") &&
          s.chapter === 2
        )
          return false;
        if (tool === "Recovery" && !s.flags.includes("vaultUnlocked"))
          return false;
        if (tool === "Decryptor" && !s.deductionsSolved.includes("D5.1"))
          return false;
        return (
          s.lockdownAt === null ||
          lockdownOrder.indexOf(tool) < 0 ||
          s.playtimeSeconds - s.lockdownAt <
            (lockdownOrder.indexOf(tool) + 1) * 90
        );
      },
    }),
    {
      name: "autosave",
      storage: createJSONStorage(() => ({
        getItem: async () => {
          if (typeof window === "undefined") return null;
          const all = await readSaves();
          if (!all.autosave) return null;
          try {
            decodeSave(all.autosave);
            return JSON.stringify(all.autosave);
          } catch {
            return null;
          }
        },
        setItem: async () => {},
        removeItem: async () => {},
      })),
      partialize: (state) => pickData(state),
    },
  ),
);
export function pickData(state: GameData): GameData {
  const keys = Object.keys(initialData()) as (keyof GameData)[];
  return Object.fromEntries(keys.map((key) => [key, state[key]])) as GameData;
}
