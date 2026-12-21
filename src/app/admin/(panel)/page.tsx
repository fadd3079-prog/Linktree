import { CalendarDays, Link2, MousePointerClick, Users } from "lucide-react";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getDashboardStats,
  isValidIsoDate,
  RANGE_LABELS,
  type RangeKey,
} from "@/features/analytics/queries";
import { formatNumberId } from "@/lib/analytics/utils";

const RANGES: RangeKey[] = ["today", "7d", "30d", "90d", "all", "custom"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; bots?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const rawRange = RANGES.includes(params.range as RangeKey) ? (params.range as RangeKey) : "30d";
  const hasValidCustom =
    rawRange === "custom" && isValidIsoDate(params.from) && isValidIsoDate(params.to);
  const range: RangeKey = rawRange === "custom" && !hasValidCustom ? "30d" : rawRange;
  const includeBots = params.bots === "1";

  const stats = await getDashboardStats(
    range,
    includeBots,
    hasValidCustom ? params.from : undefined,
    hasValidCustom ? params.to : undefined,
  );

  const rangeLabel =
    range === "custom" && stats.meta.startDate && stats.meta.endDate
      ? `${stats.meta.startDate} s.d. ${stats.meta.endDate}`
      : RANGE_LABELS[range];

  const kpis = [
    {
      label: "Total Klik",
      value: formatNumberId(stats.kpi.totalClicks),
      icon: MousePointerClick,
      hint: includeBots ? `${rangeLabel} (termasuk bot)` : `${rangeLabel} (non-bot)`,
    },
    {
      label: "Unique Visitors",
      value: formatNumberId(stats.kpi.uniqueVisitors),
      icon: Users,
      hint: rangeLabel,
    },
    {
      label: "Klik Hari Ini",
      value: formatNumberId(stats.kpi.todayClicks),
      icon: CalendarDays,
      hint: "Zona Asia/Jakarta (WIB)",
    },
    {
      label: "Tautan Aktif",
      value: `${formatNumberId(stats.kpi.activeLinks)} / ${formatNumberId(stats.kpi.totalLinks)}`,
      icon: Link2,
      hint: "Aktif dari total tautan",
    },
  ];

  const recentLogs = stats.recentLogs ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Statistik dari click_logs dengan pengelompokan tanggal Asia/Jakarta (WIB).
              {typeof stats.botCount === "number" && !includeBots && stats.botCount > 0
                ? ` (${formatNumberId(stats.botCount)} klik bot disaring)`
                : ""}
            </p>
          </div>
        </div>

        <DateRangeFilter
          range={range}
          includeBots={includeBots}
          startDate={stats.meta.startDate ?? ""}
          endDate={stats.meta.endDate ?? ""}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {kpi.label}
              </CardTitle>
              <kpi.icon className="size-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tabular-nums">{kpi.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <DashboardCharts stats={stats} rangeLabel={rangeLabel} />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Klik Terakhir</CardTitle>
          <CardDescription>10 klik terbaru sesuai filter rentang tanggal (waktu WIB).</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu (WIB)</TableHead>
                <TableHead>Tautan</TableHead>
                <TableHead>Perangkat</TableHead>
                <TableHead>Browser / OS</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Jenis</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-xs">{log.time_wib}</TableCell>
                  <TableCell className="max-w-56 truncate font-medium" title={log.title}>
                    {log.title}
                  </TableCell>
                  <TableCell>{log.device}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {log.browser} / {log.os}
                  </TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap">{log.ip}</TableCell>
                  <TableCell>
                    <Badge variant={log.is_bot ? "destructive" : "secondary"}>
                      {log.is_bot ? "Bot" : "Manusia"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {recentLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    Belum ada klik pada rentang ini.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
