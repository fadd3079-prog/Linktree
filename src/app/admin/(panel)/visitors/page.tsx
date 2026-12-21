import loadDynamic from "next/dynamic";
import { Activity, Eye, MousePointerClick, Percent } from "lucide-react";
import type { VisitorEvent } from "@/components/admin/visitors-table";
import { Skeleton } from "@/components/ui/skeleton";

const VisitorSummaryCharts = loadDynamic(
  () => import("@/components/admin/visitor-summary-charts").then((m) => m.VisitorSummaryCharts),
  {
    loading: () => (
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[290px] rounded-[var(--lt-radius-surface)]" />
        <Skeleton className="h-[290px] rounded-[var(--lt-radius-surface)]" />
      </div>
    ),
  },
);

const VisitorsTable = loadDynamic(
  () => import("@/components/admin/visitors-table").then((m) => m.VisitorsTable),
  {
    loading: () => <Skeleton className="h-[360px] rounded-[var(--lt-radius-surface)]" />,
  },
);
import { formatNumber, formatPercent } from "@/lib/analytics/utils";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function VisitorsPage() {
  await requireAdmin("/admin/visitors");
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("visitor_events")
    .select(
      "id,session_id,created_at,event_type,path,link_title,source,source_domain,utm_source,utm_medium,utm_campaign,device,browser,os,ip,is_bot",
    )
    .order("created_at", { ascending: false })
    .limit(1000);

  const events = (data ?? []) as VisitorEvent[];
  const views = events.filter((e) => e.event_type === "view").length;
  const clicks = events.filter((e) => e.event_type === "click").length;
  const sessions = new Set(events.map((e) => e.session_id).filter(Boolean)).size;
  const clickRate = views > 0 ? (clicks / views) * 100 : 0;

  const kpis = [
    { label: "Page Views", value: formatNumber(views), icon: Eye },
    { label: "Link Clicks", value: formatNumber(clicks), icon: MousePointerClick },
    { label: "Sessions", value: formatNumber(sessions), icon: Activity },
    { label: "Click Rate", value: formatPercent(clickRate), icon: Percent },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
        Visitor Activity
      </h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="app-surface-sm p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[var(--lt-text-secondary)]">
                {kpi.label}
              </span>
              <kpi.icon className="size-4 text-[var(--lt-text-secondary)] opacity-80" aria-hidden="true" />
            </div>
            <p className="mt-3 text-[30px] leading-none font-bold tracking-[-0.6px] text-[var(--lt-text-primary)] tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <VisitorSummaryCharts events={events} />

      <VisitorsTable events={events} />
    </div>
  );
}
