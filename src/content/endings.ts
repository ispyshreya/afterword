export type EndingId = "E0" | "A" | "B" | "C" | "D";
export const endings: Record<EndingId, { title: string; hint: string }> = {
  E0: {
    title: "Closed",
    hint: "Trust the official channel.",
  },
  A: {
    title: "Gentle Goodbye",
    hint: "Finish the assignment.",
  },
  B: {
    title: "Dead Air",
    hint: "Make some noise.",
  },
  C: {
    title: "Low Tide",
    hint: "Listen. Then let someone else listen.",
  },
  D: {
    title: "Afterword",
    hint: "Finish what two people started.",
  },
};
/** Wren's voice when the message goes without the recording. */
export const sendRefusal = "he needs to hear her. attach the recording.";
export function chooseEnding(
  action: "timer" | "handover" | "press" | "owen",
  attached: boolean,
  priyaNotesFound: number,
  killedOwnAfterglow: boolean,
): EndingId | null {
  if (action === "timer" || action === "handover") return "A";
  if (action === "press") return "B";
  if (!attached) return null;
  return priyaNotesFound === 3 && killedOwnAfterglow ? "D" : "C";
}
