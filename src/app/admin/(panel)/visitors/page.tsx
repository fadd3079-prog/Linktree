import loadDynamic from "next/dynamic";
import { Activity, Eye, MousePointerClick, Percent } from "lucide-react";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SectionSpinner } from "@/components/admin/section-spinner";
import type { VisitorEvent } from "@/components/admin/visitors-table";
import {
  getFilteredVisitorEvents,
  parseRangeParams,
} from "@/features/analytics/queries";
import { formatNumber, formatPercent, formatShortDate } from "@/lib/analytics/utils";

const VisitorSummaryCharts = loadDynamic(
  () => import("@/components/admin/visitor-summary-charts").then((m) => m.VisitorSummaryCharts),
  { loading: () => <SectionSpinner height="h-[240px]" /> },
);

const VisitorsTable = loadDynamic(
  () => import("@/components/admin/visitors-table").then((m) => m.VisitorsTable),
  { loading: () => <SectionSpinner height="h-[240px]" /> },
);

export const dynamic = "force-dynamic";

export default async function VisitorsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; bots?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const { range, includeBots, customFrom, customTo, rangeTag } = parseRangeParams(params);

  const { events, summary, startDate, endDate } = await getFilteredVisitorEvents({
    range,
    includeBots,
    customFrom,
    customTo,
    limit: 2000,
  });

  const isPartialWindow = Boolean(
    summary.dataStartDate && (!startDate || startDate < summary.dataStartDate),
  );
  const effectiveTag =
    isPartialWindow && summary.dataStartDate
      ? `Since ${formatShortDate(summary.dataStartDate)}`
      : rangeTag;

  const clickRate =
    summary.clickRate !== null ? formatPercent(summary.clickRate) : "—";

  const kpis = [
    { label: "Page Views", value: formatNumber(summary.pageViews), icon: Eye, tag: effectiveTag },
    { label: "Link Clicks", value: formatNumber(summary.clickEvents), icon: MousePointerClick, tag: effectiveTag },
    { label: "Sessions", value: formatNumber(summary.sessions), icon: Activity, tag: effectiveTag },
    {
      label: "Click Rate",
      value: clickRate,
      icon: Percent,
      tag: summary.viewSessions > 0 ? effectiveTag : "No views",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <AdminPageHeader
          title="Visitor Activity"
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)]">
                {effectiveTag}
              </span>
              {!includeBots && summary.botCount > 0 ? (
                <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)] tabular-nums">
                  {formatNumber(summary.botCount)} bots filtered
                </span>
              ) : null}
              {summary.devCount > 0 ? (
                <span className="rounded-full bg-[var(--lt-badge-bg)] px-3 py-1 text-[11px] font-medium text-[var(--lt-text-secondary)] tabular-nums">
                  {formatNumber(summary.devCount)} local excluded
                </span>
              ) : null}
            </div>
          }
        />
        <DateRangeFilter
          basePath="/admin/visitors"
          range={range}
          includeBots={includeBots}
          startDate={startDate ?? ""}
          endDate={endDate ?? ""}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

      <VisitorSummaryCharts events={events as VisitorEvent[]} />

      <VisitorsTable events={events as VisitorEvent[]} showKindFilter={includeBots} />
    </div>
  );
}
