"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function refresh() {
    startTransition(() => {
      router.refresh();
      toast.success("Data refreshed.");
    });
  }

  return (
    <>
      {pending ? (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden" aria-hidden="true">
          <div className="h-full w-1/3 animate-[refresh-slide_1s_ease-in-out_infinite] bg-[var(--lt-focus)] motion-reduce:animate-none" />
        </div>
      ) : null}
      <button
        type="button"
        onClick={refresh}
        disabled={pending}
        aria-label="Refresh data"
        className="app-control flex h-10 items-center gap-2 px-3.5 text-[13px] font-medium text-[var(--lt-text-primary)] transition disabled:opacity-60"
      >
        <RefreshCw className={cn("size-4", pending && "animate-spin motion-reduce:animate-none")} aria-hidden="true" />
        {pending ? "Refreshing..." : "Refresh"}
      </button>
    </>
  );
}
