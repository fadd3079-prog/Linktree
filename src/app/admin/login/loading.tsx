import { Skeleton } from "@/components/ui/skeleton";

export default function LoginLoading() {
  return (
    <main
      className="linktree-canvas login-canvas relative flex min-h-screen flex-col items-center justify-center px-4 py-10"
      aria-busy="true"
      aria-label="Loading sign in"
    >
      <div className="absolute top-5 right-5">
        <Skeleton className="size-[34px] rounded-[8px]" />
      </div>

      <div className="flex w-full max-w-[380px] flex-col items-center gap-6">
        <div className="flex flex-col items-center">
          <Skeleton className="size-[76px] rounded-[22px]" />
          <Skeleton className="mt-3 h-6 w-36" />
          <Skeleton className="mt-1.5 h-3.5 w-14" />
        </div>

        <div className="app-surface w-full p-6 sm:p-7">
          <Skeleton className="mx-auto mb-6 h-5 w-20" />
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-12" />
              <Skeleton className="h-11 w-full" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-11 w-full" />
            </div>
            <div className="pt-1">
              <Skeleton className="h-11 w-full" />
            </div>
            <Skeleton className="mx-auto mt-2 h-4 w-32" />
          </div>
        </div>

        <Skeleton className="h-4 w-24" />
      </div>
    </main>
  );
}
