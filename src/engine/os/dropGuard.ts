/**
 * Files dragged in from outside the game are refused everywhere, so the
 * browser never tries to open them in place of the game. In-game drags
 * (pinning cards, filling deduction slots) are unaffected.
 */
const carriesFiles = (e: DragEvent) =>
  !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");

export function installDropGuard(target: Window = window) {
  const over = (e: DragEvent) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
  };
  const drop = (e: DragEvent) => {
    if (carriesFiles(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  target.addEventListener("dragover", over, true);
  target.addEventListener("dragenter", over, true);
  target.addEventListener("drop", drop, true);
  return () => {
    target.removeEventListener("dragover", over, true);
    target.removeEventListener("dragenter", over, true);
    target.removeEventListener("drop", drop, true);
  };
}
