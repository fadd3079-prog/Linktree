import { LogsTable } from "@/components/admin/logs-table";
import { AdminPageHeader } from "@/components/admin/page-header";
import { getClickLogs } from "@/features/analytics/queries";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  const logs = await getClickLogs(1000);
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Click Logs" />
      <LogsTable logs={logs} />
    </div>
  );
}
