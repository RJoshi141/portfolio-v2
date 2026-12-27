import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./next.css";
import NextApp from "./NextApp.jsx";

// The last line of defence. Each page already has its own guard, but if something above the pages
// breaks (the nav, the loader, the app shell), React would otherwise unmount everything and leave a
// blank page until a reload. Instead the app quietly rebuilds itself on the same page, without the
// loading screen. If it breaks again straight away, it says so and offers a reload, never a blank page.
class AppGuard extends Component {
  state = { round: 0, failed: false, caught: false };
  last = 0;
  // hold the app back the moment it throws, so a retry can't throw straight past this guard
  static getDerivedStateFromError() { return { caught: true }; }
  componentDidCatch(error, info) {
    console.error("app crashed, rebuilding:", error, info?.componentStack);
    const now = Date.now(), again = now - this.last < 5000;
    this.last = now;
    this.setState((s) => (again ? { failed: true, caught: false } : { round: s.round + 1, caught: false }));
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="app-guard" role="alert">
          <p>Something went wrong loading the page.</p>
          <button type="button" onClick={() => location.reload()}>Reload</button>
        </div>
      );
    }
    if (this.state.caught) return null; // for a moment, while it decides
    return <NextApp key={this.state.round} recovered={this.state.round > 0} />;
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppGuard />
  </StrictMode>
);
