export const dynamic = "force-dynamic";
import { LogsTable } from "@/components/admin/logs-table";
import { getClickLogs } from "@/features/analytics/queries";

export default async function LogsPage() {
  const logs = await getClickLogs(1000);
  return (
    <div className="space-y-5">
      <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
        Click Logs
      </h1>
      <LogsTable logs={logs} />
    </div>
  );
}
