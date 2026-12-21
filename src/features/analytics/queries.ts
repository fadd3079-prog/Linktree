import "server-only";
import { formatWibDateTime } from "@/lib/analytics/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ClickLog, DashboardStats } from "@/lib/types";

export type RangeKey = "today" | "7d" | "30d" | "90d" | "all" | "custom";

export const RANGE_LABELS: Record<RangeKey, string> = {
  today: "Today",
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
  all: "All",
  custom: "Custom",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string | undefined | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function wibDateStartUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - 7 * 60 * 60 * 1000);
}

export function rangeBounds(
  range: RangeKey,
  customFrom?: string,
  customTo?: string,
): { from: string | null; to: string | null; startDate?: string; endDate?: string } {
  if (range === "all") return { from: null, to: null };

  if (range === "custom" && isValidIsoDate(customFrom) && isValidIsoDate(customTo)) {
    const start = customFrom <= customTo ? customFrom : customTo;
    const end = customFrom <= customTo ? customTo : customFrom;
    const fromDate = wibDateStartUtc(start);
    const toDate = new Date(wibDateStartUtc(end).getTime() + 24 * 60 * 60 * 1000);
    return {
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      startDate: start,
      endDate: end,
    };
  }

  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const startWibUtc = Date.UTC(
    wibNow.getUTCFullYear(),
    wibNow.getUTCMonth(),
    wibNow.getUTCDate(),
  );
  const todayStart = new Date(startWibUtc - 7 * 60 * 60 * 1000);
  const days = range === "today" ? 0 : range === "7d" ? 6 : range === "90d" ? 89 : 29;
  const from = new Date(todayStart.getTime() - days * 24 * 60 * 60 * 1000);
  const to = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const fmt = (dt: Date) => {
    const w = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
    return `${w.getUTCFullYear()}-${String(w.getUTCMonth() + 1).padStart(2, "0")}-${String(w.getUTCDate()).padStart(2, "0")}`;
  };

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    startDate: fmt(from),
    endDate: fmt(todayStart),
  };
}

export async function getDashboardStats(
  range: RangeKey,
  includeBots = false,
  customFrom?: string,
  customTo?: string,
): Promise<DashboardStats & { meta: { startDate?: string; endDate?: string; from: string | null; to: string | null } }> {
  const bounds = rangeBounds(range, customFrom, customTo);
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("get_dashboard_stats", {
    p_from: bounds.from,
    p_to: bounds.to,
    p_include_bots: includeBots,
  });
  if (error) throw new Error(`Could not load stats: ${error.message}`);

  const stats = data as DashboardStats;

  // Pastikan recentLogs selalu tersedia & sesuai filter rentang tanggal / bot.
  if (!Array.isArray(stats.recentLogs)) {
    let query = supabase
      .from("click_logs")
      .select("id,title,url,device,browser,os,origin,referer,ip,timestamp,is_bot")
      .order("timestamp", { ascending: false })
      .limit(10);
    if (bounds.from) query = query.gte("timestamp", bounds.from);
    if (bounds.to) query = query.lt("timestamp", bounds.to);
    if (!includeBots) query = query.eq("is_bot", false);
    const { data: logs } = await query;
    stats.recentLogs = (logs ?? []).map((row) => ({
      ...row,
      time_wib: formatWibDateTime(row.timestamp),
    }));
  }

  return {
    ...stats,
    meta: {
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      from: bounds.from,
      to: bounds.to,
    },
  };
}

export type OverviewVisitorStats = {
  pageViews: number;
  sessions: number;
  topSources: { name: string; value: number }[];
};

export async function getOverviewVisitorStats(
  from: string | null,
  to: string | null,
  includeBots = false,
): Promise<OverviewVisitorStats> {
  const supabase = createAdminClient();
  let query = supabase
    .from("visitor_events")
    .select("event_type,session_id,source")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lt("created_at", to);
  if (!includeBots) query = query.eq("is_bot", false);

  const { data, error } = await query;
  if (error || !data) {
    return { pageViews: 0, sessions: 0, topSources: [] };
  }

  let pageViews = 0;
  const sessionSet = new Set<string>();
  const sourceCounts = new Map<string, number>();

  for (const row of data) {
    if (row.event_type === "view") pageViews += 1;
    if (row.session_id) sessionSet.add(row.session_id);
    const src = row.source || "Direct";
    sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);
  }

  const topSources = [...sourceCounts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, 5);

  return {
    pageViews,
    sessions: sessionSet.size,
    topSources,
  };
}

export async function getClickLogs(limit = 1000): Promise<ClickLog[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("click_logs")
    .select(
      "id,linkId,title,url,device,browser,os,origin,referer,ip,timestamp,dateString,user_agent,is_bot,visitor_key",
    )
    .order("timestamp", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load logs: ${error.message}`);
  return (data ?? []).map((row) => ({
    ...row,
    time_wib: formatWibDateTime(row.timestamp),
  })) as ClickLog[];
}
