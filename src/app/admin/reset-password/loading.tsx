import { Skeleton } from "@/components/ui/skeleton";

export default function ResetPasswordLoading() {
  return (
    <main
      className="linktree-canvas login-canvas relative flex min-h-screen flex-col items-center justify-center px-4 py-10"
      aria-busy="true"
      aria-label="Loading reset password"
    >
      <div className="absolute top-5 right-5">
        <Skeleton className="size-[34px] rounded-[8px]" />
      </div>
      <div className="flex w-full max-w-[380px] flex-col items-center gap-6">
        <Skeleton className="size-[68px] rounded-[20px]" />
        <div className="app-surface w-full p-6 sm:p-7">
          <Skeleton className="mx-auto mb-6 h-5 w-36" />
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-11 w-full" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-11 w-full" />
            </div>
            <Skeleton className="mt-1 h-11 w-full" />
          </div>
        </div>
      </div>
    </main>
  );
}
