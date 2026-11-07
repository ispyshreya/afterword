import { useEffect, useState } from "react";
import { version as packageVersion } from "../../../package.json";
import { PixelSprite } from "../../engine/sprites/PixelSprite";

/** Typefaces bundled with the game (all SIL Open Font License 1.1). */
export const typefaces = [
  "Pixelify Sans",
  "Silkscreen",
  "VT323",
  "M PLUS Rounded 1c",
  "Caveat",
];
/** Runtime libraries shipped in the game (all MIT License). */
export const libraries = ["Electron", "React", "Framer Motion", "Zustand"];

/** The version the running app reports, falling back to package.json. */
export function useAppVersion() {
  const [version, setVersion] = useState<string>(packageVersion);
  useEffect(() => {
    let live = true;
    void window.afterword
      ?.getVersion()
      .then((v) => live && setVersion(v.version))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return version;
}

/** About & credits, opened from the contractor portal. Spoiler-free. */
export default function About({ version }: { version: string }) {
  return (
    <article className="about" aria-labelledby="about-title">
      <PixelSprite size={64} />
      <div className="eyebrow">ABOUT &amp; CREDITS</div>
      <h1 id="about-title">
        afterword<span>.</span>
      </h1>
      <p className="about-tagline">
        A desktop mystery about what we leave behind.
      </p>
      <p className="about-version">
        Version {version} · Windows x64 · Offline
      </p>
      <section>
        <h2>Made with</h2>
        <p>
          Every picture, portrait and wallpaper is drawn in code.
          <br />
          Every song, sound and voice is synthesized as you play.
        </p>
      </section>
      <section>
        <h2>Typefaces</h2>
        <p>
          {typefaces.join(" · ")}
          <br />
          <small>SIL Open Font License 1.1</small>
        </p>
      </section>
      <section>
        <h2>Software</h2>
        <p>
          {libraries.join(" · ")}
          <br />
          <small>MIT License · built with Vite and TypeScript</small>
        </p>
      </section>
      <section>
        <h2>Your data</h2>
        <p>
          Afterword never connects to the internet. Saves and settings stay on
          this computer. If something goes wrong, a short error log is kept
          next to your saves; Settings has a button to copy it if you want to
          share it.
        </p>
      </section>
      <p className="about-thanks">Thank you for playing.</p>
    </article>
  );
}
