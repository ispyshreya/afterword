import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/pixelify-sans/latin-400.css";
import "@fontsource/silkscreen/latin-400.css";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/m-plus-rounded-1c/latin-400.css";
import "@fontsource/m-plus-rounded-1c/latin-700.css";
import "@fontsource/caveat/latin-400.css";
import App from "./App";
import { AppBoundary } from "./engine/os/ErrorBoundary";
import { installDropGuard } from "./engine/os/dropGuard";
import { installErrorReporting } from "./engine/os/crashReport";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/effects.css";
import "./styles/art-finish.css";
import "./styles/art-motion.css";
import { spriteSvg } from "./art-next/core";
import { NEW_ITEM_DOT_8, NEW_ITEM_DOT_16 } from "./art-next/notifications";
import { cursorCss } from "./art-next/cursors";
document.documentElement.style.setProperty(
  "--news-sprite",
  `url("data:image/svg+xml,${encodeURIComponent(spriteSvg(NEW_ITEM_DOT_8))}")`,
);
document.documentElement.style.setProperty(
  "--news-sprite-large",
  `url("data:image/svg+xml,${encodeURIComponent(spriteSvg(NEW_ITEM_DOT_16))}")`,
);
const cursorStyle = document.createElement("style");
cursorStyle.dataset.artCursors = "true";
cursorStyle.textContent = cursorCss();
document.head.appendChild(cursorStyle);
installDropGuard();
installErrorReporting();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppBoundary>{(attempt) => <App key={attempt} />}</AppBoundary>
  </React.StrictMode>,
);
