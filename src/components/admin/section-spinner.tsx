import { Loader2 } from "lucide-react";

/** Lightweight centered spinner for lazy-loaded dashboard sections (no skeleton boxes). */
export function SectionSpinner({ height = "h-[240px]" }: { height?: string }) {
  return (
    <div
      className={`app-surface flex ${height} w-full items-center justify-center`}
      role="status"
      aria-label="Loading"
    >
      <Loader2
        className="size-5 text-[var(--lt-text-secondary)] motion-safe:animate-spin"
        aria-hidden="true"
      />
    </div>
  );
}
