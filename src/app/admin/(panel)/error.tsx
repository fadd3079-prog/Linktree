"use client";

import { AlertTriangle } from "lucide-react";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="app-surface-sm mx-auto max-w-sm p-6 text-center">
      <AlertTriangle className="mx-auto size-7 text-destructive" aria-hidden="true" />
      <h2 className="mt-3 text-[16px] font-semibold text-[var(--lt-text-primary)]">
        Failed to load data
      </h2>
      <button
        type="button"
        onClick={reset}
        className="app-btn-accent mt-4 inline-flex h-11 items-center justify-center px-5 text-[13px] font-semibold"
      >
        Retry
      </button>
    </div>
  );
}
