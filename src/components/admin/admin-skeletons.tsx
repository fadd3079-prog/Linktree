import { Skeleton } from "@/components/ui/skeleton";

export function OverviewSkeletonContent() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-8 w-32" />
        <div className="flex flex-wrap items-center gap-2">
          {["w-16", "w-12", "w-12", "w-12", "w-12", "w-24", "w-28"].map((w, i) => (
            <Skeleton key={i} className={`h-11 ${w}`} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="app-surface-sm p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="size-4 rounded-[4px]" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="app-surface p-5">
          <Skeleton className="mb-4 h-4 w-28" />
          <Skeleton className="h-[250px] w-full rounded-[var(--lt-radius-card-sm)]" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="app-surface flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-10 rounded-full" />
              </div>
              <Skeleton className="mx-auto size-[192px] rounded-full" />
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((__, j) => (
                  <div key={j} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-2.5 rounded-full" />
                      <Skeleton className="h-3.5 w-24" />
                    </div>
                    <Skeleton className="h-3.5 w-16" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="app-surface p-5">
            <Skeleton className="mb-4 h-4 w-32" />
            <Skeleton className="h-[235px] w-full rounded-[var(--lt-radius-card-sm)]" />
          </div>
          <div className="app-surface p-5">
            <Skeleton className="mb-4 h-4 w-24" />
            <div className="space-y-3.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <Skeleton className="h-3.5 w-44" />
                    <Skeleton className="h-3.5 w-10" />
                  </div>
                  <Skeleton className="h-1.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="app-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--lt-border-subtle)] px-5 py-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-8 rounded-full" />
        </div>
        <div className="divide-y divide-[var(--lt-border-subtle)] px-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-3.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-36 flex-1 max-w-48" />
              <Skeleton className="hidden h-3.5 w-16 sm:block" />
              <Skeleton className="hidden h-3.5 w-24 md:block" />
              <Skeleton className="hidden h-3.5 w-28 lg:block" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminShellSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="linktree-canvas admin-canvas flex min-h-screen">
      <aside className="app-chrome sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r p-4 md:flex">
        <div className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="size-[42px] shrink-0 rounded-[12px]" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
        <div className="my-4 h-px bg-[var(--lt-border-subtle)]" />
        <div className="space-y-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
        <div className="mt-auto space-y-2.5 pt-4">
          <div className="flex items-center justify-between px-2">
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="size-9" />
          </div>
          <Skeleton className="h-11 w-full" />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="app-chrome sticky top-0 z-10 flex items-center justify-between border-b px-4 py-2.5 md:hidden">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-[10px]" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-10" />
            <Skeleton className="size-10" />
          </div>
        </header>
        <div className="app-chrome flex gap-2 overflow-x-auto border-b px-4 py-2.5 md:hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-24 shrink-0" />
          ))}
        </div>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
