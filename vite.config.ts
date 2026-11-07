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
  build: {
    rollupOptions: {
      output: {
        // Libraries and the authored content tables get their own chunks;
        // each app is split by its dynamic import (AW-045).
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (/framer-motion|motion-dom|motion-utils/.test(id)) return "motion";
            return "vendor";
          }
          if (/[\/]src[\/]content[\/]/.test(id)) return "content";
          return undefined;
        },
      },
    },
  },
});
