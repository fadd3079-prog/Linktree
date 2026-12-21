import { Skeleton } from "@/components/ui/skeleton";

export default function LinksLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading links">
      <Skeleton className="h-8 w-24" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <Skeleton className="h-11 min-w-[200px] flex-1 sm:max-w-xs" />
          <Skeleton className="h-11 w-full sm:w-56" />
        </div>
        <Skeleton className="h-11 w-32" />
      </div>

      <Skeleton className="h-4 w-28" />

      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="app-surface-sm flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="size-11 shrink-0" />
              <Skeleton className="size-10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-3 w-72 max-w-full" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--lt-border-subtle)] pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
              <div className="flex items-center gap-4">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="size-11" />
                <Skeleton className="size-11" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
