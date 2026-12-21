import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <main className="linktree-canvas flex justify-center" aria-busy="true" aria-label="Loading profile">
      <div className="relative flex min-h-screen w-full max-w-[580px] flex-col items-center px-4 pt-0 pb-10">
        <div className="mb-4 w-full max-w-[480px]">
          <div className="relative h-[114px] w-full">
            <Skeleton className="absolute bottom-[-6px] left-1/2 h-[30px] w-[32px] -translate-x-1/2 rounded-[6px]" />
          </div>
          <Skeleton
            style={{ borderRadius: "4.84% / 7.6%" }}
            className="aspect-[1280/816] w-full"
          />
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

        <div className="mt-8 mb-3 flex items-center justify-center gap-3">
          <Skeleton className="h-[22px] w-[280px] max-w-[70vw] rounded-[6px]" />
          <Skeleton className="size-[30px] rounded-[8px]" />
        </div>
      </div>
    </main>
  );
}
