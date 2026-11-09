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
  requires?: string;
  thread?: string;
};
export type Evidence = ContentItem & { evidenceId: string };
export type DeductionSlot =
  | {
      type: "card";
      answer: string;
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
};
