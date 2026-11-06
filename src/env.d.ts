interface Window {
  afterword?: {
    save(json: string): Promise<boolean>;
    load(): Promise<Record<string, unknown>>;
    quit(): Promise<void>;
    setFullscreen(value: boolean): Promise<void>;
    getVersion(): Promise<{ version: string; debug: boolean }>;
  };
}
