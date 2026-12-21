"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatNumber, formatPercent, formatShortDate, getWibDateString } from "@/lib/analytics/utils";
import type { VisitorEvent } from "@/components/admin/visitors-table";

export function VisitorSummaryCharts({ events }: { events: VisitorEvent[] }) {
  const dailyData = useMemo(() => {
    const map = new Map<string, { date: string; views: number; clicks: number }>();
    for (const ev of events) {
      const date = getWibDateString(new Date(ev.created_at));
      const row = map.get(date) ?? { date, views: 0, clicks: 0 };
      if (ev.event_type === "click") row.clicks += 1;
      else row.views += 1;
      map.set(date, row);
    }
    return [...map.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((row) => ({ ...row, shortDate: formatShortDate(row.date) }));
  }, [events]);

  const topSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of events) {
      counts.set(ev.source, (counts.get(ev.source) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
      .slice(0, 6);
  }, [events]);

  const totalSourceEvents = events.length || 1;
  const maxSource = topSources[0]?.value || 1;

  const chartConfig: ChartConfig = {
    views: { label: "Page Views", color: "#0284c7" },
    clicks: { label: "Clicks", color: "#4f46e5" },
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="app-surface min-w-0 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
            Views vs Clicks
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-[var(--lt-text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#0284c7]" aria-hidden="true" />
              Views
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#4f46e5]" aria-hidden="true" />
              Clicks
            </span>
          </div>
        </div>
        {dailyData.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
            No visitor activity yet.
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="h-[220px] w-full">
            <BarChart data={dailyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="shortDate"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
              />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={40} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="views" fill="#0284c7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="clicks" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        )}
      </section>

      <section className="app-surface min-w-0 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)]">
            Top Sources
          </h3>
          <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--lt-text-secondary)] tabular-nums">
            {formatNumber(events.length)}
          </span>
        </div>
        {topSources.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
            No visitor activity yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {topSources.map((item) => {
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
    </div>
  );
}
