import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <main className="linktree-canvas flex justify-center" aria-busy="true" aria-label="Loading profile">
      <div className="flex min-h-screen w-full max-w-[580px] flex-col items-center px-4 pt-6 pb-10">
        <div className="mb-1 flex w-full justify-end">
          <Skeleton className="size-[34px] rounded-[8px]" />
        </div>

        <div className="mt-3 mb-2.5 flex flex-col items-center md:mt-8">
          <Skeleton className="mb-3.5 size-[88px] rounded-[24px]" />
          <Skeleton className="h-7 w-36" />
          <Skeleton className="mt-1.5 h-4 w-28" />
          <Skeleton className="mt-3 h-4 w-56" />
          <Skeleton className="mt-1.5 mb-3 h-3.5 w-60" />
        </div>

        <div className="mx-auto min-h-[70vh] w-full max-w-[480px]">
          <div className="flex items-center justify-center gap-3 pt-1.5 pb-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
          </div>

          <div className="space-y-4 pt-1">
            {[
              { cards: [52] },
              { cards: [52, 52] },
              { cards: [68] },
              { cards: [52, 52, 52, 52] },
            ].map((group, gi) => (
              <div key={gi} className="space-y-2">
                <Skeleton className="mx-2.5 h-3.5 w-36" />
                <div className="space-y-2 px-1.5">
                  {group.cards.map((h, ci) => (
                    <Skeleton
                      key={ci}
                      style={{ height: h }}
                      className="w-full rounded-[12px]"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
