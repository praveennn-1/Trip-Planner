"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function LocaleRouteError({ error, reset }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("[RouteError:/[locale]]", {
        message: error?.message,
        digest: error?.digest,
        stack: error?.stack,
      });
    }
  }, [error]);

  return (
    <main className="bg-[var(--cream)] px-[var(--edge)] py-16 text-[var(--ink)]">
      <div
        role="alert"
        className="mx-auto max-w-2xl rounded-[24px] border border-[#d3bf98] bg-[var(--cream-2)] p-8"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-[var(--copper-deep)]" aria-hidden="true" />
          <div className="space-y-3">
            <h1 className="font-serif text-3xl font-light">
              Something interrupted this page.
            </h1>
            <p className="text-sm text-[var(--ink-soft)]">
              You can retry loading this route or return to the States &amp; UTs directory.
            </p>
            {process.env.NODE_ENV !== "production" && error?.message && (
              <p className="rounded bg-[#efe4d0] px-3 py-2 font-mono text-xs text-[#8f3d1a]">
                {error.message}
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => reset()}
                className="ditto-btn !min-h-[44px] !py-2"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try again</span>
              </button>
              <Link
                href="/states"
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#c9b48d] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--ink)] hover:border-[var(--copper)]"
              >
                Browse all 36 States &amp; UTs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
