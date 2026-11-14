interface Window {
  afterword?: {
    save(json: string): Promise<boolean>;
    load(): Promise<Record<string, unknown>>;
    quit(): Promise<void>;
    setFullscreen(value: boolean): Promise<void>;
    getVersion(): Promise<{
      version: string;
      debug: boolean;
      capture?: boolean;
    }>;
    /** Appends to the local-only error log (userData/logs). */
    logError(entry: {
      level?: "error" | "warning";
      source: string;
      message: string;
      stack?: string;
    }): Promise<boolean>;
    /** Copies the local error log to the clipboard. */
    copyLog(): Promise<{ length: number }>;
  };
}
