import type { CanonEvent } from "./canon";
export type ContentItem = {
  id: string;
  title: string;
  app: string;
  chapter: number;
  body: string;
  folder: string;
  date: string;
  meta?: Record<string, string>;
  evidenceId?: string;
  event?: CanonEvent;
  kind?: "text" | "image" | "audio" | "video" | "pdf" | "sheet";
  scene?: string;
  sceneVariant?: string;
  sizeBytes?: number;
  schedule?: {
    start: string;
    durationMinutes: number;
    recurring?: boolean;
    category: string;
  };
  hidden?: boolean;
  deleted?: boolean;
  path?: string;
  duration?: number;
  /** "mounted": on the encrypted drive. "revealed": shown once a rule reveals it. */
  requires?: string;
  /** This file's name hides what it is: the id of the item it really holds. */
  disguises?: string;
  /**
   * This item is how another file sounds when played a certain way: it
   * shows inside that file (Waveline), never as a file of its own.
   */
  readingOf?: string;
  thread?: string;
};
export type Evidence = ContentItem & { evidenceId: string };
/**
 * The kind of source a card comes from: the surface the player pins it on
 * (content/sourceKinds.ts reads it from the card).
 */
export type SourceKind =
  | "a web page"
  | "an email"
  | "a message"
  | "a voicemail"
  | "a log entry"
  | "a photo"
  | "a document"
  | "a recording"
  | "a settings page"
  | "a calendar entry"
  | "a program";
/**
 * What a card blank takes, shown on the blank before it is filled: the
 * source kind every accepted card shares, or "a source" when they differ.
 */
export type CardKind = SourceKind | "a source";
export type DeductionSlot =
  | {
      type: "card";
      answer: string;
      /** The kind of card the blank takes, e.g. "a timestamp". */
      kind: CardKind;
      /**
       * Other cards that carry the same fact (the same record seen from
       * another app, or another file from the same batch). Any of them fills
       * the blank as well as `answer` does.
       */
      accepts?: readonly string[];
    }
  | { type: "word"; answer: string; options: string[] };
export type Deduction = {
  id: string;
  chapter: number;
  title: string;
  sentence: string;
  slots: DeductionSlot[];
  hints: [string, string, string];
  /** Neutral prompt shown before any of the page's cards are pinned. */
  question: string;
  /** The finding in plain words, shown once the page is solved. */
  fact: string;
};
