/**
 * Sends interface errors to the local-only crash log kept by the Electron
 * main process (userData/logs). In a plain browser there is no bridge and
 * reports are dropped. Nothing is ever sent over the network.
 */
export function reportError(source: string, error: unknown, detail?: string) {
  const bridge = typeof window === "undefined" ? undefined : window.afterword;
  if (!bridge?.logError) return;
  const message =
    error instanceof Error ? error.message : String(error ?? "Unknown error");
  const stack = [error instanceof Error ? error.stack : undefined, detail]
    .filter(Boolean)
    .join("\n");
  void bridge
    .logError({ level: "error", source, message, stack: stack || undefined })
    .catch(() => {});
}

/** Uncaught errors and rejected promises anywhere in the page. */
export function installErrorReporting(target: Window = window) {
  const onError = (e: ErrorEvent) =>
    reportError("renderer", e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) =>
    reportError("renderer (promise)", e.reason);
  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onRejection);
  return () => {
    target.removeEventListener("error", onError);
    target.removeEventListener("unhandledrejection", onRejection);
  };
}
