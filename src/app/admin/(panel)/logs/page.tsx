import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { LogsTable } from "@/components/admin/logs-table";
import { AdminPageHeader } from "@/components/admin/page-header";
import { getClickLogs, parseRangeParams } from "@/features/analytics/queries";

export const dynamic = "force-dynamic";

export default async function LogsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; bots?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const { range, customFrom, customTo, bounds, rangeTag } = parseRangeParams(params);
  const logs = await getClickLogs(1000, { range, includeBots: true, customFrom, customTo });

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <AdminPageHeader
          title="Click Logs"
          badge={
            <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)]">
              {rangeTag}
            </span>
          }
        />
        <DateRangeFilter
          basePath="/admin/logs"
          range={range}
          includeBots
          showBotsToggle={false}
          startDate={bounds.startDate ?? ""}
          endDate={bounds.endDate ?? ""}
        />
      </div>
      <LogsTable logs={logs} />
    </div>
  );
}
