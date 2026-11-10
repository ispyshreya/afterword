import { Component, ErrorInfo, ReactNode } from "react";
import { PixelSprite } from "../../art-next/PixelSprite";
import { useGame } from "../state/store";
import { reportError } from "./crashReport";

type State = { error: Error | null };

/**
 * One per window. A crash inside an app shows a friendly card in that window
 * and leaves the desktop, the other windows and the run untouched.
 */
export class WindowBoundary extends Component<
  { app: string; onClose: () => void; children: ReactNode },
  State
> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      `[${this.props.app}] window error`,
      error,
      info.componentStack,
    );
    reportError(`window: ${this.props.app}`, error, info.componentStack ?? "");
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash-card" role="alert">
        <PixelSprite size={56} />
        <h2>This app hiccuped.</h2>
        <p>
          {this.props.app} stopped responding. Reopen it and carry on; nothing
          on the laptop was lost.
        </p>
        <div className="row">
          <button onClick={() => this.setState({ error: null })}>Reopen</button>
          <button className="primary" onClick={this.props.onClose}>
            Close window
          </button>
        </div>
      </div>
    );
  }
}

/**
 * Around the whole game. Saves what it can, then offers a way back to the
 * contractor portal by remounting the interface with the run still in memory.
 */
export class AppBoundary extends Component<
  { children: (attempt: number) => ReactNode },
  State & { attempt: number }
> {
  state = { error: null as Error | null, attempt: 0 };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[game] interface error", error, info.componentStack);
    reportError("interface", error, info.componentStack ?? "");
    const g = useGame.getState();
    if (g.started && !g.completedWith) void g.save("autosave").catch(() => {});
  }
  render() {
    if (!this.state.error) return this.props.children(this.state.attempt);
    return (
      <div className="crash-screen" role="alert">
        <section className="crash-card">
          <PixelSprite size={72} />
          <h2>Something went wrong.</h2>
          <p>Your progress is saved.</p>
          <button
            className="primary"
            onClick={() =>
              this.setState((s) => ({ error: null, attempt: s.attempt + 1 }))
            }
          >
            Return to portal
          </button>
        </section>
      </div>
    );
  }
}
