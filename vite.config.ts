import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import electron from "vite-plugin-electron/simple";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    ...(process.env.AFTERWORD_BROWSER
      ? []
      : [
          electron({
            main: { entry: "electron/main.ts" },
            preload: { input: "electron/preload.ts" },
          }),
        ]),
  ],
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
});
