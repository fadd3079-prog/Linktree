"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      visibleToasts={3}
      gap={8}
      duration={2800}
      offset={{ bottom: 20, right: 20 }}
      mobileOffset={{ bottom: 16, left: 16, right: 16 }}
      icons={{
        success: <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />,
        error: <AlertCircle className="size-4 text-destructive" aria-hidden="true" />,
        info: <Info className="size-4 text-[var(--lt-focus)]" aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "app-popover flex w-full max-w-[340px] items-center gap-2.5 rounded-[var(--lt-radius-card-sm)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--lt-text-primary)] select-none",
          title: "leading-snug",
          description: "text-[12px] font-normal text-[var(--lt-text-secondary)]",
          icon: "flex shrink-0 items-center justify-center",
        },
      }}
    />
  );
}
