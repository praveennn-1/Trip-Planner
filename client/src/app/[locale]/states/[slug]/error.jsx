"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function StateDetailError({ error, reset }) {
  const params = useParams();
  const slug = params?.slug || "unknown";

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("[RouteError:/states/[slug]]", {
        slug,
        message: error?.message,
        digest: error?.digest,
        stack: error?.stack,
      });
    }
  }, [error, slug]);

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
              Unable to load this state guide right now.
            </h1>
            <p className="text-sm text-[var(--ink-soft)]">
              We hit an unexpected issue while preparing <strong className="font-medium text-[var(--ink)]">{slug}</strong>.
              Please retry or explore another State or Union Territory.
            </p>
            {process.env.NODE_ENV !== "production" && error?.message && (
              <p className="rounded bg-[#efe4d0] px-3 py-2 font-mono text-xs text-[#8f3d1a]">
                [slug: {slug}] {error.message}
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => reset()}
                className="ditto-btn !min-h-[44px] !py-2"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry page</span>
              </button>
              <Link
                href="/states"
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#c9b48d] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--ink)] hover:border-[var(--copper)]"
              >
                All 36 States &amp; UTs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
