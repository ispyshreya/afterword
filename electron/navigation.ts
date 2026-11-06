import { fileURLToPath } from "node:url";
import { relative, resolve, isAbsolute } from "node:path";

/**
 * What the game window may navigate to and load. The window only ever shows
 * the game's own index.html (or the dev server in development); a file
 * dropped from Explorer, a link, or a redirect can never replace it.
 */
export type NavigationRules = {
  /** May the top-level page change to this URL? */
  canNavigate: (url: string) => boolean;
  /** May the page request this resource? */
  canLoad: (url: string) => boolean;
};

const caseFold = (p: string, win: boolean) => (win ? p.toLowerCase() : p);

export function navigationRules(opts: {
  /** Folder that holds index.html and its assets. */
  appDir: string;
  /** Vite dev server URL in development, otherwise undefined. */
  devServer?: string;
  platform?: NodeJS.Platform;
}): NavigationRules {
  const win = (opts.platform ?? process.platform) === "win32";
  const appDir = resolve(opts.appDir);
  const index = resolve(appDir, "index.html");
  const devOrigin = (() => {
    try {
      return opts.devServer ? new URL(opts.devServer).origin : null;
    } catch {
      return null;
    }
  })();
  const filePath = (url: string) => {
    try {
      const u = new URL(url);
      if (u.protocol !== "file:") return null;
      u.hash = "";
      u.search = "";
      return resolve(fileURLToPath(u.href));
    } catch {
      return null;
    }
  };
  const fromDev = (url: string) => {
    if (!devOrigin) return false;
    try {
      const u = new URL(url);
      if (u.protocol === "ws:") u.protocol = "http:";
      return u.origin === devOrigin;
    } catch {
      return false;
    }
  };
  const insideApp = (path: string) => {
    const rel = relative(caseFold(appDir, win), caseFold(path, win));
    return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
  };
  return {
    canNavigate(url) {
      if (fromDev(url)) return true;
      const path = filePath(url);
      return !!path && caseFold(path, win) === caseFold(index, win);
    },
    canLoad(url) {
      if (/^(devtools|data|blob):/.test(url)) return true;
      if (fromDev(url)) return true;
      const path = filePath(url);
      return (
        !!path &&
        (insideApp(path) || caseFold(path, win) === caseFold(index, win))
      );
    },
  };
}
