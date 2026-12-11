import { Component } from "react";

// Catches crashes while rendering, so people see a message instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Something crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="font-display text-3xl font-bold text-slate-900">Something went wrong</h1>
          <p className="max-w-md text-slate-600">
            Thesora ran into an unexpected problem. Reloading the page usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-brand-600 px-5 py-2.5 font-medium text-white transition hover:bg-brand-700"
          >
            Reload the page
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
