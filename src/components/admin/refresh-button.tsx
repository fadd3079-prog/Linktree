"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { revalidateAdminViews } from "@/features/analytics/actions";
import { cn } from "@/lib/utils";

export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const didTriggerRef = useRef(false);

  useEffect(() => {
    if (didTriggerRef.current && !pending) {
      didTriggerRef.current = false;
      toast.success("Data refreshed");
    }
  }, [pending]);

  function reload() {
    if (pending) return;
    didTriggerRef.current = true;
    startTransition(async () => {
      try {
        await revalidateAdminViews();
      } catch {
        // Still attempt client refresh even if action fails transiently.
      }
      router.refresh();
    });
  }

  return (
    <>
      {pending ? (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-transparent"
          aria-hidden="true"
        >
          <div className="h-full w-1/3 animate-[refresh-slide_1s_ease-in-out_infinite] bg-[var(--lt-focus)] motion-reduce:animate-none" />
        </div>
      ) : null}
      <button
        type="button"
        onClick={reload}
        disabled={pending}
        aria-label="Refresh data"
        className="app-control inline-flex h-11 shrink-0 items-center gap-2 px-4 text-[13px] font-medium text-[var(--lt-text-primary)] disabled:opacity-60"
      >
        <RefreshCw
          className={cn("size-4 opacity-80", pending && "animate-spin motion-reduce:animate-none")}
          aria-hidden="true"
        />
        <span>{pending ? "Refreshing..." : "Refresh"}</span>
      </button>
    </>
  );
}
