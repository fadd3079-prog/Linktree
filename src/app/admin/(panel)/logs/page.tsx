import { LogsTable } from "@/components/admin/logs-table";
import { RefreshButton } from "@/components/admin/refresh-button";
import { getClickLogs } from "@/features/analytics/queries";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  const logs = await getClickLogs(1000);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
          Click Logs
        </h1>
        <RefreshButton />
      </div>
      <LogsTable logs={logs} />
    </div>
  );
}
