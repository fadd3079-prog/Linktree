import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading admin page">
      <Skeleton className="h-8 w-36 rounded-[8px]" />
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-24 rounded-[12px]" />
        <Skeleton className="h-24 rounded-[12px]" />
        <Skeleton className="h-24 rounded-[12px]" />
        <Skeleton className="h-24 rounded-[12px]" />
      </div>
      <Skeleton className="h-72 rounded-[12px]" />
    </div>
  );
}
