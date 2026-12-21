import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="linktree-canvas flex justify-center">
      <div className="flex min-h-screen w-full max-w-[580px] flex-col items-center px-4 pt-16 pb-10">
        <Skeleton className="size-[88px] rounded-[24px]" />
        <Skeleton className="mt-3.5 h-7 w-40 rounded-[8px]" />
        <Skeleton className="mt-2 h-4 w-28 rounded-[6px]" />
        <Skeleton className="mt-3 h-5 w-56 rounded-[6px]" />
        <div className="mt-6 flex gap-3">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
        <div className="mt-8 min-h-[120vh] w-full max-w-[480px] space-y-2.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton
              key={i}
              className={`${i === 2 ? "h-[68px]" : "h-[52px]"} w-full rounded-[12px]`}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
