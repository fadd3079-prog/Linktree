import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading admin page">
      <Skeleton className="h-8 w-36 rounded-[var(--lt-radius-control)]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-[108px] rounded-[var(--lt-radius-card-sm)]" />
        <Skeleton className="h-[108px] rounded-[var(--lt-radius-card-sm)]" />
        <Skeleton className="h-[108px] rounded-[var(--lt-radius-card-sm)]" />
        <Skeleton className="h-[108px] rounded-[var(--lt-radius-card-sm)]" />
      </div>
      <Skeleton className="h-72 rounded-[var(--lt-radius-surface)]" />
    </div>
  );
}
