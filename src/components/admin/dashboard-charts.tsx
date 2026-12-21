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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  formatNumberId,
  formatPercentId,
  formatShortDateId,
  groupBreakdownWithOther,
  normalizeBrowserLabel,
  normalizeDeviceLabel,
  normalizeOsLabel,
} from "@/lib/analytics/utils";
import type { BreakdownItem, DashboardStats } from "@/lib/types";

const PALETTE = [
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#a78bfa",
  "#fb923c",
  "#2dd4bf",
];
const NEUTRAL = "#94a3b8";

function DonutCard({
  title,
  subtitle,
  data,
  normalizer,
}: {
  title: string;
  subtitle: string;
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
    const colored: (typeof grouped.items[number] & { color: string })[] = [];
    let idx = 0;
    for (const item of grouped.items) {
      if (item.isOther || item.name === "Tidak diketahui") {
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
    <Card className="flex min-w-0 flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription className="truncate">{subtitle}</CardDescription>
        </div>
        <Badge variant="secondary" className="shrink-0 tabular-nums">
          {formatNumberId(total)} klik
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Belum ada klik pada rentang ini.
          </p>
        ) : (
          <>
            <div className="relative mx-auto w-full max-w-[200px]">
              <ChartContainer config={config} className="aspect-square h-[200px] w-full">
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        nameKey="name"
                        formatter={(value, name) => (
                          <div className="flex w-full items-center justify-between gap-3">
                            <span className="truncate text-muted-foreground">{String(name)}</span>
                            <span className="font-mono font-medium tabular-nums">
                              {formatNumberId(Number(value))}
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
                    innerRadius={56}
                    outerRadius={82}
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
                <span className="text-2xl font-bold tabular-nums">{formatNumberId(total)}</span>
                <span className="text-[11px] text-muted-foreground">total klik</span>
              </div>
            </div>

            <ul className="space-y-2 text-sm">
              {items.map((item) => (
                <li key={item.name} className="flex min-w-0 items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    <strong className="font-medium text-foreground">
                      {formatNumberId(item.value)}
                    </strong>{" "}
                    ({formatPercentId(item.pct)})
                  </span>
                </li>
              ))}
            </ul>

            {otherItem?.children && otherItem.children.length > 0 ? (
              <div className="border-t pt-2">
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition hover:text-foreground"
                >
                  <span>Rincian &ldquo;Lainnya&rdquo; ({otherItem.children.length})</span>
                  {expanded ? (
                    <ChevronUp className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                  )}
                </button>
                {expanded ? (
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1 text-xs text-muted-foreground">
                    {otherItem.children.map((child) => (
                      <li key={child.name} className="flex justify-between gap-2">
                        <span className="truncate" title={child.name}>
                          {child.name}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatNumberId(child.value)} ({formatPercentId(child.pct)})
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function truncateLabel(text: string, max = 24): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function DashboardCharts({ stats, rangeLabel }: { stats: DashboardStats; rangeLabel: string }) {
  const dailyData = useMemo(
    () =>
      stats.dailyTrends.map((d) => ({
        ...d,
        shortDate: formatShortDateId(d.date),
      })),
    [stats.dailyTrends],
  );

  const dailyConfig: ChartConfig = {
    clicks: { label: "Klik", color: "#38bdf8" },
  };

  const dowConfig: ChartConfig = {
    Mobile: { label: "Mobile", color: "#38bdf8" },
    Desktop: { label: "Desktop", color: "#34d399" },
    Tablet: { label: "Tablet", color: "#fbbf24" },
  };

  const topLinks = useMemo(
    () =>
      stats.top10Links.map((item) => ({
        ...item,
        shortTitle: truncateLabel(item.title, 26),
      })),
    [stats.top10Links],
  );
  const topMax = topLinks[0]?.clicks || 1;

  return (
    <div className="space-y-4">
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Tren Klik Harian (WIB)</CardTitle>
          <CardDescription>{rangeLabel} · zona waktu Asia/Jakarta</CardDescription>
        </CardHeader>
        <CardContent>
          {dailyData.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Belum ada data harian pada rentang ini.
            </p>
          ) : (
            <ChartContainer config={dailyConfig} className="h-[260px] w-full">
              <AreaChart data={dailyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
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
                  fill="#38bdf8"
                  fillOpacity={0.2}
                  stroke="#38bdf8"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DonutCard
          title="Sistem Operasi"
          subtitle={rangeLabel}
          data={stats.osBreakdown}
          normalizer={normalizeOsLabel}
        />
        <DonutCard
          title="Browser"
          subtitle={`${rangeLabel} · gabungan in-app`}
          data={stats.browserBreakdown}
          normalizer={(name) => normalizeBrowserLabel(name)}
        />
        <DonutCard
          title="Perangkat"
          subtitle={rangeLabel}
          data={stats.deviceBreakdown}
          normalizer={normalizeDeviceLabel}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Aktivitas per Hari (WIB)</CardTitle>
            <CardDescription>{rangeLabel} · distribusi perangkat Senin–Minggu</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.dayOfWeekData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Belum ada data pada rentang ini.
              </p>
            ) : (
              <>
                <ChartContainer config={dowConfig} className="h-[240px] w-full">
                  <BarChart
                    data={stats.dayOfWeekData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      tickFormatter={(v: string) => v.slice(0, 3)}
                      fontSize={12}
                    />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={44} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="Mobile" stackId="a" fill="#38bdf8" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Desktop" stackId="a" fill="#34d399" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Tablet" stackId="a" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#38bdf8]" aria-hidden="true" />
                    Mobile
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#34d399]" aria-hidden="true" />
                    Desktop
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#fbbf24]" aria-hidden="true" />
                    Tablet
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top 10 Tautan</CardTitle>
            <CardDescription>{rangeLabel} · tautan dengan klik terbanyak</CardDescription>
          </CardHeader>
          <CardContent>
            {topLinks.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Belum ada klik pada rentang ini.
              </p>
            ) : (
              <ul className="space-y-3">
                {topLinks.map((item, index) => {
                  const widthPct = Math.max((item.clicks / topMax) * 100, 3);
                  return (
                    <li key={item.key ?? `${item.title}-${item.url}-${index}`} className="min-w-0 space-y-1">
                      <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-5 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                            {index + 1}.
                          </span>
                          <span className="truncate font-medium" title={item.title}>
                            {item.title}
                          </span>
                          {item.isDeleted ? (
                            <Badge variant="outline" className="shrink-0 text-[10px]">
                              Dihapus
                            </Badge>
                          ) : null}
                        </div>
                        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">
                          {formatNumberId(item.clicks)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-[#38bdf8] transition-all"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
