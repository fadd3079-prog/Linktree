import type { ReactNode } from "react";
import { RefreshButton } from "@/components/admin/refresh-button";

export function AdminPageHeader({
  title,
  badge,
}: {
  title: string;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[24px] leading-tight font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
          {title}
        </h1>
        {badge}
      </div>
      <RefreshButton />
    </div>
  );
}
