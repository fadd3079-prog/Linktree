import { Skeleton } from "@/components/ui/skeleton";

export default function LogsLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading click logs">
      <Skeleton className="h-8 w-36" />

      <div className="flex flex-wrap items-center gap-2.5">
        <Skeleton className="h-11 min-w-[200px] flex-1 sm:max-w-sm" />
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
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-3.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 flex-1 max-w-52" />
              <Skeleton className="hidden h-3.5 w-16 sm:block" />
              <Skeleton className="hidden h-3.5 w-20 md:block" />
              <Skeleton className="hidden h-3.5 w-28 lg:block" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-24" />
          <Skeleton className="h-11 w-20" />
        </div>
      </div>
    </div>
  );
}
