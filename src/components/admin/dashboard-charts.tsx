"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  formatNumber,
  formatPercent,
  formatShortDate,
  groupBreakdownWithOther,
  normalizeBrowserLabel,
  normalizeDeviceLabel,
  normalizeOsLabel,
  shortDayLabel,
} from "@/lib/analytics/utils";
import type { BreakdownItem, DashboardStats } from "@/lib/types";

/* Harmonized palette derived from the homepage gradient (sky -> indigo -> pink) */
const PALETTE = [
  "#0284c7",
  "#4f46e5",
  "#db2777",
  "#10b981",
  "#f59e0b",
  "#06b6d4",
];
const NEUTRAL = "#94a3b8";

function DonutCard({
  title,
  data,
  normalizer,
}: {
  title: string;
  data: BreakdownItem[];
  normalizer: (name: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);

  const { items, total } = useMemo(() => {
    const grouped = groupBreakdownWithOther(data, {
      normalizer,
      minPct: 2,
      maxItems: 6,
    });
    const colored: ((typeof grouped.items)[number] & { color: string })[] = [];
    let idx = 0;
    for (const item of grouped.items) {
      if (item.isOther || item.name === "Unknown") {
        colored.push({ ...item, color: NEUTRAL });
      } else {
        colored.push({ ...item, color: PALETTE[idx % PALETTE.length] });
        idx += 1;
      }
    }
    return { items: colored, total: grouped.total };
  }, [data, normalizer]);

  const config: ChartConfig = useMemo(
    () =>
      Object.fromEntries(
        items.map((item) => [item.name, { label: item.name, color: item.color }]),
      ),
    [items],
  );

  const otherItem = items.find((i) => i.isOther);

  return (
    <section className="app-surface flex min-w-0 flex-col p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="truncate text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
          {title}
        </h3>
        <span className="shrink-0 rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--lt-text-secondary)] tabular-nums">
          {formatNumber(total)}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
          No clicks in this range.
        </p>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <div className="relative mx-auto w-full max-w-[192px]">
            <ChartContainer config={config} className="aspect-square h-[192px] w-full">
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      nameKey="name"
                      formatter={(value, name) => (
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="truncate text-muted-foreground">{String(name)}</span>
                          <span className="font-mono font-medium tabular-nums">
                            {formatNumber(Number(value))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Pie
                  data={items}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={2}
                  strokeWidth={1}
                >
                  {items.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[22px] font-bold tracking-[-0.4px] tabular-nums">
                {formatNumber(total)}
              </span>
              <span className="text-[11px] text-[var(--lt-text-secondary)]">clicks</span>
            </div>
          </div>

          <ul className="space-y-2 text-[13px]">
            {items.map((item) => (
              <li key={item.name} className="flex min-w-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[var(--lt-text-primary)]" title={item.name}>
                    {item.name}
                  </span>
                </div>
                <span className="shrink-0 text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
                  <strong className="font-semibold text-[var(--lt-text-primary)]">
                    {formatNumber(item.value)}
                  </strong>{" "}
                  {formatPercent(item.pct)}
                </span>
              </li>
            ))}
          </ul>

          {otherItem?.children && otherItem.children.length > 0 ? (
            <div className="border-t border-[var(--lt-border-subtle)] pt-2.5">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="flex min-h-[40px] w-full items-center justify-between text-[12px] font-medium text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
              >
                <span>Other ({otherItem.children.length})</span>
                {expanded ? (
                  <ChevronUp className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                )}
              </button>
              {expanded ? (
                <ul className="mt-1.5 max-h-40 space-y-1 overflow-y-auto pr-1 text-[12px] text-[var(--lt-text-secondary)]">
                  {otherItem.children.map((child) => (
                    <li key={child.name} className="flex justify-between gap-2">
                      <span className="truncate" title={child.name}>
                        {child.name}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {formatNumber(child.value)} ({formatPercent(child.pct)})
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  const dailyData = useMemo(
    () =>
      stats.dailyTrends.map((d) => ({
        ...d,
        shortDate: formatShortDate(d.date),
      })),
    [stats.dailyTrends],
  );

  const dowData = useMemo(
    () =>
      stats.dayOfWeekData.map((d) => ({
        ...d,
        shortDay: shortDayLabel(d.day),
      })),
    [stats.dayOfWeekData],
  );

  const dailyConfig: ChartConfig = {
    clicks: { label: "Clicks", color: "var(--chart-1)" },
  };

  const dowConfig: ChartConfig = {
    Mobile: { label: "Mobile", color: "#0284c7" },
    Desktop: { label: "Desktop", color: "#4f46e5" },
    Tablet: { label: "Tablet", color: "#db2777" },
  };

  const topMax = stats.top10Links[0]?.clicks || 1;

  return (
    <div className="space-y-4">
      <section className="app-surface min-w-0 p-5">
        <h3 className="mb-4 text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
          Daily Clicks
        </h3>
        {dailyData.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
            No clicks in this range.
          </p>
        ) : (
          <ChartContainer config={dailyConfig} className="h-[250px] w-full">
            <AreaChart data={dailyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="shortDate"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={28}
                fontSize={12}
              />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={44} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_label, payload) => {
                      const row = payload?.[0]?.payload as { date?: string } | undefined;
                      return row?.date ? `${row.date} (WIB)` : "";
                    }}
                  />
                }
              />
              <Area
                dataKey="clicks"
                type="monotone"
                fill="url(#dailyFill)"
                stroke="var(--chart-1)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DonutCard
          title="Operating Systems"
          data={stats.osBreakdown}
          normalizer={normalizeOsLabel}
        />
        <DonutCard
          title="Browsers"
          data={stats.browserBreakdown}
          normalizer={(name) => normalizeBrowserLabel(name)}
        />
        <DonutCard
          title="Devices"
          data={stats.deviceBreakdown}
          normalizer={normalizeDeviceLabel}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="app-surface min-w-0 p-5">
          <h3 className="mb-4 text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
            Weekly Activity
          </h3>
          {dowData.length === 0 ? (
            <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
              No clicks in this range.
            </p>
          ) : (
            <div className="space-y-3">
              <ChartContainer config={dowConfig} className="h-[235px] w-full">
                <BarChart data={dowData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
                  <XAxis
                    dataKey="shortDay"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    fontSize={12}
                  />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={44} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="Mobile" stackId="a" fill="#0284c7" />
                  <Bar dataKey="Desktop" stackId="a" fill="#4f46e5" />
                  <Bar dataKey="Tablet" stackId="a" fill="#db2777" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
              <div className="flex flex-wrap items-center justify-center gap-4 text-[12px] text-[var(--lt-text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#0284c7]" aria-hidden="true" />
                  Mobile
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#4f46e5]" aria-hidden="true" />
                  Desktop
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#db2777]" aria-hidden="true" />
                  Tablet
                </span>
              </div>
            </div>
          )}
        </section>

        <section className="app-surface min-w-0 p-5">
          <h3 className="mb-4 text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
            Top Links
          </h3>
          {stats.top10Links.length === 0 ? (
            <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
              No clicks in this range.
            </p>
          ) : (
            <ul className="space-y-3">
              {stats.top10Links.map((item, index) => {
                const widthPct = Math.max((item.clicks / topMax) * 100, 3);
                return (
                  <li
                    key={item.key ?? `${item.title}-${item.url}-${index}`}
                    className="min-w-0 space-y-1.5"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2 text-[13px]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-5 shrink-0 font-mono text-[11px] text-[var(--lt-text-secondary)] tabular-nums">
                          {index + 1}
                        </span>
                        <span className="truncate font-medium text-[var(--lt-text-primary)]" title={item.title}>
                          {item.title}
                        </span>
                        {item.isDeleted ? (
                          <span className="shrink-0 rounded-full border border-[var(--lt-border-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--lt-text-secondary)]">
                            Deleted
                          </span>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-[12px] font-semibold text-[var(--lt-text-primary)] tabular-nums">
                        {formatNumber(item.clicks)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lt-badge-bg)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${widthPct}%`,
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
      </div>
    </div>
  );
}
