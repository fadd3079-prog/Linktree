import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="linktree-canvas flex justify-center">
      <div className="flex min-h-screen w-full max-w-[580px] flex-col items-center px-4 pt-16 pb-10">
        <Skeleton className="size-[88px] rounded-2xl" />
        <Skeleton className="mt-4 h-7 w-40" />
        <Skeleton className="mt-2 h-4 w-28" />
        <Skeleton className="mt-3 h-5 w-56" />
        <div className="mt-6 flex gap-3">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
        <div className="mt-8 w-full max-w-[480px] space-y-3">
          <Skeleton className="h-[52px] w-full rounded-[12px]" />
          <Skeleton className="h-[52px] w-full rounded-[12px]" />
          <Skeleton className="h-[68px] w-full rounded-[12px]" />
          <Skeleton className="h-[52px] w-full rounded-[12px]" />
        </div>
      </div>
    </main>
  );
}
