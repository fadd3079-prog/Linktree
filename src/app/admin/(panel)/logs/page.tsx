import { LogsTable } from "@/components/admin/logs-table";
import { getClickLogs } from "@/features/analytics/queries";

export default async function LogsPage() {
  const logs = await getClickLogs(1000);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Log Klik</h1>
        <p className="text-sm text-muted-foreground">
          1.000 klik terakhir, waktu Asia/Jakarta (WIB), IP lengkap hanya untuk admin.
        </p>
      </div>
      <LogsTable logs={logs} />
    </div>
  );
}
