import { Skeleton } from "@/components/ui/skeleton";

export default function VisitorsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading visitor activity">
      <Skeleton className="h-8 w-44" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="app-surface-sm p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="size-4 rounded-[4px]" />
            </div>
            <Skeleton className="mt-3 h-8 w-20" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="app-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <Skeleton className="h-[220px] w-full rounded-[var(--lt-radius-card-sm)]" />
        </div>
        <div className="app-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-10 rounded-full" />
          </div>
          <div className="space-y-3.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-16" />
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-11 min-w-[200px] flex-1 sm:max-w-sm" />
          <Skeleton className="h-11 w-40" />
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-11 w-32" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>

        <div className="app-surface overflow-hidden">
          <div className="border-b border-[var(--lt-border-subtle)] px-4 py-3">
            <div className="flex gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-3.5 w-20" />
              ))}
            </div>
          </div>
          <div className="divide-y divide-[var(--lt-border-subtle)] px-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 flex-1 max-w-48" />
                <Skeleton className="hidden h-3.5 w-16 md:block" />
                <Skeleton className="hidden h-3.5 w-24 lg:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
