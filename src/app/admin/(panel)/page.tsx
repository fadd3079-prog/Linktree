import dynamic from "next/dynamic";
import { CalendarDays, Link2, MousePointerClick, Users } from "lucide-react";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { Skeleton } from "@/components/ui/skeleton";

const DashboardCharts = dynamic(
  () => import("@/components/admin/dashboard-charts").then((m) => m.DashboardCharts),
  {
    loading: () => (
      <div className="space-y-4">
        <Skeleton className="h-[300px] w-full rounded-[var(--lt-radius-surface)]" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-[320px] rounded-[var(--lt-radius-surface)]" />
          <Skeleton className="h-[320px] rounded-[var(--lt-radius-surface)]" />
          <Skeleton className="h-[320px] rounded-[var(--lt-radius-surface)]" />
        </div>
      </div>
    ),
  },
);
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
import { formatNumber } from "@/lib/analytics/utils";
import { cn } from "@/lib/utils";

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

  const rangeTag =
    range === "custom" && stats.meta.startDate && stats.meta.endDate
      ? `${stats.meta.startDate} – ${stats.meta.endDate}`
      : RANGE_LABELS[range];

  const kpis = [
    {
      label: "Total Clicks",
      value: formatNumber(stats.kpi.totalClicks),
      icon: MousePointerClick,
      tag: rangeTag,
    },
    {
      label: "Unique Visitors",
      value: formatNumber(stats.kpi.uniqueVisitors),
      icon: Users,
      tag: rangeTag,
    },
    {
      label: "Clicks Today",
      value: formatNumber(stats.kpi.todayClicks),
      icon: CalendarDays,
      tag: "WIB",
    },
    {
      label: "Active Links",
      value: `${formatNumber(stats.kpi.activeLinks)}/${formatNumber(stats.kpi.totalLinks)}`,
      icon: Link2,
      tag: "Live",
    },
  ];

  const recentLogs = stats.recentLogs ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
            Overview
          </h1>
          {typeof stats.botCount === "number" && !includeBots && stats.botCount > 0 ? (
            <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--lt-text-secondary)] tabular-nums">
              {formatNumber(stats.botCount)} bots filtered
            </span>
          ) : null}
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
          <div key={kpi.label} className="app-surface-sm p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[var(--lt-text-secondary)]">
                {kpi.label}
              </span>
              <kpi.icon className="size-4 text-[var(--lt-text-secondary)] opacity-80" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-[30px] leading-none font-bold tracking-[-0.6px] text-[var(--lt-text-primary)] tabular-nums">
                {kpi.value}
              </span>
              <span className="shrink-0 rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--lt-text-secondary)]">
                {kpi.tag}
              </span>
            </div>
          </div>
        ))}
      </div>

      <DashboardCharts stats={stats} />

      <section className="app-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--lt-border-subtle)] px-5 py-4">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
            Recent Clicks
          </h3>
          <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--lt-text-secondary)] tabular-nums">
            {recentLogs.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-[var(--lt-border-subtle)] hover:bg-transparent">
                <TableHead className="px-5 text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  Time (WIB)
                </TableHead>
                <TableHead className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  Link
                </TableHead>
                <TableHead className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  Device
                </TableHead>
                <TableHead className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  Browser / OS
                </TableHead>
                <TableHead className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  IP
                </TableHead>
                <TableHead className="px-5 text-[12px] font-medium text-[var(--lt-text-secondary)]">
                  Type
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentLogs.map((log) => (
                <TableRow
                  key={log.id}
                  className="border-[var(--lt-border-subtle)] hover:bg-[var(--lt-surface-card-hover)]"
                >
                  <TableCell className="px-5 text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)] tabular-nums">
                    {log.time_wib}
                  </TableCell>
                  <TableCell className="max-w-52 truncate text-[13px] font-medium" title={log.title}>
                    {log.title}
                  </TableCell>
                  <TableCell className="text-[13px]">{log.device}</TableCell>
                  <TableCell className="text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)]">
                    {log.browser} / {log.os}
                  </TableCell>
                  <TableCell className="font-mono text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)]">
                    {log.ip}
                  </TableCell>
                  <TableCell className="px-5">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        log.is_bot
                          ? "bg-destructive/12 text-destructive"
                          : "bg-[var(--lt-badge-bg)] text-[var(--lt-text-primary)]",
                      )}
                    >
                      {log.is_bot ? "Bot" : "Visitor"}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
              {recentLogs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]"
                  >
                    No clicks in this range.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
