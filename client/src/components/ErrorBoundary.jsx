"use client";

import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Reusable React Error Boundary so a single bad record or section never blanks the page.
 * Logs exact componentName & contextSlug in development.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[ErrorBoundary]", {
        component: this.props.componentName || "UnknownSection",
        slug: this.props.contextSlug || null,
        error,
        componentStack: errorInfo?.componentStack,
      });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          role="alert"
          className="rounded-[18px] border border-[#d3bf98] bg-[var(--cream-2)] p-6 text-[var(--ink)]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--copper-deep)]" aria-hidden="true" />
            <div className="min-w-0 space-y-2">
              <h3 className="font-serif text-xl font-normal">
                {this.props.title || "This section could not load cleanly."}
              </h3>
              <p className="text-sm text-[var(--ink-soft)]">
                {this.props.description ||
                  "The rest of the page is still available. Try reloading this section."}
              </p>
              {process.env.NODE_ENV !== "production" && this.state.error?.message && (
                <p className="rounded bg-[#efe4d0] px-2.5 py-1.5 font-mono text-xs text-[#8f3d1a]">
                  [{this.props.componentName || "Section"}
                  {this.props.contextSlug ? ` · ${this.props.contextSlug}` : ""}]{" "}
                  {this.state.error.message}
                </p>
              )}
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#c9b48d] px-4 py-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink)] transition-colors hover:border-[var(--copper)] hover:bg-[var(--cream)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry section</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
