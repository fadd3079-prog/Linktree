export const dynamic = "force-dynamic";
import nextDynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Eye,
  Link2,
  MousePointerClick,
  Percent,
  Users,
} from "lucide-react";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SectionSpinner } from "@/components/admin/section-spinner";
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
  parseRangeParams,
} from "@/features/analytics/queries";
import { formatNumber, formatPercent, formatShortDate, shortDayLabel } from "@/lib/analytics/utils";
import { cn } from "@/lib/utils";

const DashboardCharts = nextDynamic(
  () => import("@/components/admin/dashboard-charts").then((m) => m.DashboardCharts),
  { loading: () => <SectionSpinner height="h-[260px]" /> },
);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; bots?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const { range, includeBots, customFrom, customTo, rangeTag } = parseRangeParams(params);

  const stats = await getDashboardStats(range, includeBots, customFrom, customTo);
  const { visitorStats } = stats;

  const isPartialVisitorWindow = Boolean(
    visitorStats.dataStartDate &&
      (!stats.meta.startDate || stats.meta.startDate < visitorStats.dataStartDate),
  );
  const visitorRangeTag = isPartialVisitorWindow && visitorStats.dataStartDate
    ? `Since ${formatShortDate(visitorStats.dataStartDate)}`
    : rangeTag;

  const clickRate =
    visitorStats.clickRate !== null ? formatPercent(visitorStats.clickRate) : "—";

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
      label: "Page Views",
      value: formatNumber(visitorStats.pageViews),
      icon: Eye,
      tag: visitorRangeTag,
    },
    {
      label: "Click Rate",
      value: clickRate,
      icon: Percent,
      tag: visitorStats.viewSessions > 0 ? visitorRangeTag : "No views",
    },
    {
      label: "Active Links",
      value: `${formatNumber(stats.kpi.activeLinks)}/${formatNumber(stats.kpi.totalLinks)}`,
      icon: Link2,
      tag: "Live",
    },
  ];

  const recentLogs = stats.recentLogs ?? [];
  const totalSourceEvents = visitorStats.topSources.reduce((s, i) => s + i.value, 0) || 1;
  const maxSource = visitorStats.topSources[0]?.value || 1;
  const peakDay = [...stats.dayOfWeekData].sort((a, b) => b.total - a.total)[0];
  const topLink = stats.top10Links[0];
  const topSource = visitorStats.topSources[0];

  const summaryRows = [
    { label: "Sessions", value: formatNumber(visitorStats.sessions) },
    { label: "Top Source", value: topSource?.name ?? "—" },
    {
      label: "Peak Day",
      value: peakDay && peakDay.total > 0 ? `${shortDayLabel(peakDay.day)} (${formatNumber(peakDay.total)})` : "—",
    },
    { label: "Top Link", value: topLink?.title ?? "—" },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <AdminPageHeader
          title="Overview"
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)]">
                {rangeTag}
              </span>
              {!includeBots && (stats.botCount ?? 0) > 0 ? (
                <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)] tabular-nums">
                  {formatNumber(stats.botCount ?? 0)} bots filtered
                </span>
              ) : null}
              {(stats.devCount ?? 0) > 0 ? (
                <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)] tabular-nums">
                  {formatNumber(stats.devCount ?? 0)} local excluded
                </span>
              ) : null}
            </div>
          }
        />
        <DateRangeFilter
          range={range}
          includeBots={includeBots}
          startDate={stats.meta.startDate ?? ""}
          endDate={stats.meta.endDate ?? ""}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="app-surface-sm p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[var(--lt-text-secondary)]">
                {kpi.label}
              </span>
              <kpi.icon className="size-4 shrink-0 text-[var(--lt-text-secondary)] opacity-80" aria-hidden="true" />
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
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

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="app-surface min-w-0 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
              Top Traffic Sources
            </h3>
            <Link
              href={`/admin/visitors?range=${encodeURIComponent(range)}${includeBots ? "&bots=1" : ""}${customFrom && customTo ? `&from=${customFrom}&to=${customTo}` : ""}`}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
            >
              Details
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {visitorStats.topSources.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--lt-text-secondary)]">
              No visits in this range.
            </p>
          ) : (
            <ul className="space-y-3">
              {visitorStats.topSources.map((item) => {
                const pct = (item.value / totalSourceEvents) * 100;
                const barPct = Math.max((item.value / maxSource) * 100, 4);
                return (
                  <li key={item.name} className="min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate font-medium text-[var(--lt-text-primary)]">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
                        <strong className="font-semibold text-[var(--lt-text-primary)]">
                          {formatNumber(item.value)}
                        </strong>{" "}
                        {formatPercent(pct)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lt-badge-bg)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barPct}%`,
                          background: "var(--lt-name-gradient)",
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="app-surface min-w-0 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
              Highlights
            </h3>
            <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--lt-text-secondary)]">
              {rangeTag}
            </span>
          </div>
          <dl className="divide-y divide-[var(--lt-border-subtle)]">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1"
              >
                <dt className="text-[13px] text-[var(--lt-text-secondary)]">{row.label}</dt>
                <dd
                  className="max-w-60 truncate text-right text-[13.5px] font-semibold text-[var(--lt-text-primary)] tabular-nums"
                  title={row.value}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="app-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--lt-border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
              Recent Clicks
            </h3>
            <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--lt-text-secondary)] tabular-nums">
              {recentLogs.length}
            </span>
          </div>
          <Link
            href={`/admin/logs?range=${encodeURIComponent(range)}${includeBots ? "&bots=1" : ""}${customFrom && customTo ? `&from=${customFrom}&to=${customTo}` : ""}`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
          >
            View all
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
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
