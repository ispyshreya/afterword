// Error boundaries (AW-013): one per window, one around the whole game.
import { describe, expect, test, vi } from "vitest";
import { createElement, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
vi.mock("../src/engine/sprites/PixelSprite", () => ({
  PixelSprite: () => null,
}));
import { AppBoundary, WindowBoundary } from "../src/engine/os/ErrorBoundary";
import { initialData, useGame } from "../src/engine/state/store";

const html = (el: ReactElement | ReactElement[] | string | null) =>
  renderToStaticMarkup(createElement("div", null, el as ReactElement));

describe("window boundary", () => {
  const props = {
    app: "Pulse",
    onClose: vi.fn(),
    children: createElement("p", null, "app body"),
  };
  test("renders the app while healthy", () => {
    const b = new WindowBoundary(props);
    expect(html(b.render() as ReactElement)).toContain("app body");
  });
  test("shows a recovery card after a crash", () => {
    const b = new WindowBoundary(props);
    b.state = WindowBoundary.getDerivedStateFromError(new Error("boom"));
    const out = html(b.render() as ReactElement);
    expect(out).toContain("This app hiccuped.");
    expect(out).toContain("Pulse");
    expect(out).toContain("Reopen");
    expect(out).toContain("Close window");
    expect(out).not.toContain("app body");
    expect(out).not.toContain("boom");
  });
  test("every window body is wrapped", () => {
    const wm = readFileSync("src/engine/os/WindowManager.tsx", "utf8");
    expect(wm).toMatch(/<WindowBoundary[\s\S]*?\}>\s*\{children\(w\)\}/);
  });
});

describe("top-level boundary", () => {
  test("offers a way back to the portal and saves the run", () => {
    useGame.setState({ ...initialData(), started: true });
    const save = vi.fn(async () => {});
    useGame.setState({ save });
    const b = new AppBoundary({ children: () => "game" });
    expect(html(b.render() as ReactElement)).toContain("game");
    b.state = {
      ...b.state,
      ...AppBoundary.getDerivedStateFromError(new Error("x")),
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    b.componentDidCatch(new Error("x"), { componentStack: "" });
    spy.mockRestore();
    expect(save).toHaveBeenCalledWith("autosave");
    const out = html(b.render() as ReactElement);
    expect(out).toContain("Return to portal");
    expect(out).toContain("Your progress is saved.");
  });
  test("the game is mounted inside it", () => {
    const main = readFileSync("src/main.tsx", "utf8");
    expect(main).toMatch(/<AppBoundary>[\s\S]*<App key=/);
  });
});
