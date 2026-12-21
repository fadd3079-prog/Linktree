import { Skeleton } from "@/components/ui/skeleton";

export function TablePageSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label={label}>
      <Skeleton className="h-8 w-44 rounded-[var(--lt-radius-control)]" />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 min-w-52 flex-1 rounded-[var(--lt-radius-control)]" />
        <Skeleton className="h-10 w-44 rounded-[var(--lt-radius-control)]" />
        <Skeleton className="h-10 w-36 rounded-[var(--lt-radius-control)]" />
        <Skeleton className="h-10 w-24 rounded-[var(--lt-radius-control)]" />
      </div>
      <div className="app-surface space-y-2 p-3">
        <Skeleton className="h-10 w-full rounded-[var(--lt-radius-control)]" />
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-[var(--lt-radius-control)]" />
        ))}
      </div>
    </div>
  );
}
