import "server-only";
import {
  formatWibDateTime,
  getWibDateString,
  isLocalTrafficEvent,
  normalizeBrowserLabel,
  normalizeDeviceLabel,
  normalizeOsLabel,
} from "@/lib/analytics/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  BreakdownItem,
  ClickLog,
  DashboardStats,
  DayOfWeekItem,
  RecentLog,
  TopLinkItem,
} from "@/lib/types";

export type RangeKey = "today" | "7d" | "30d" | "90d" | "all" | "custom";

export const RANGE_LABELS: Record<RangeKey, string> = {
  today: "Today",
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
  all: "All time",
  custom: "Custom",
};

const VALID_RANGES: RangeKey[] = ["today", "7d", "30d", "90d", "all", "custom"];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;

export function parseRangeParams(params: {
  range?: string | null;
  bots?: string | null;
  from?: string | null;
  to?: string | null;
}) {
  const rawRange = VALID_RANGES.includes(params.range as RangeKey)
    ? (params.range as RangeKey)
    : "30d";
  const hasValidCustom =
    rawRange === "custom" && isValidIsoDate(params.from) && isValidIsoDate(params.to);
  const range: RangeKey = rawRange === "custom" && !hasValidCustom ? "30d" : rawRange;
  const includeBots = params.bots === "1";
  const customFrom = hasValidCustom ? (params.from ?? undefined) : undefined;
  const customTo = hasValidCustom ? (params.to ?? undefined) : undefined;
  const bounds = rangeBounds(range, customFrom, customTo);
  const rangeTag =
    range === "custom" && bounds.startDate && bounds.endDate
      ? `${bounds.startDate} – ${bounds.endDate}`
      : RANGE_LABELS[range];
  return { range, includeBots, customFrom, customTo, bounds, rangeTag };
}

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

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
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

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    startDate: getWibDateString(from),
    endDate: getWibDateString(todayStart),
  };
}

function normalizeUrlKey(raw: string | null | undefined): string {
  const s = (raw ?? "").trim().toLowerCase();
  if (!s) return "";
  if (s.startsWith("mailto:") || s.startsWith("tel:")) return s;
  if (s.startsWith("null") && s.includes("@")) return `mailto:${s.slice(4)}`;
  return s.replace(/\/+$/, "");
}

function isoDowWib(isoTimestamp: string): number {
  const dateStr = getWibDateString(new Date(isoTimestamp));
  const [y, m, d] = dateStr.split("-").map(Number);
  const jsDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export type VisitorEventRow = {
  id: string;
  session_id: string | null;
  created_at: string;
  event_type: string;
  path: string;
  link_title: string | null;
  source: string;
  source_domain: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  ip: string | null;
  is_bot: boolean;
  referrer?: string | null;
};

export type VisitorSummary = {
  pageViews: number;
  clickEvents: number;
  sessions: number;
  viewSessions: number;
  engagedSessions: number;
  /** Session-based click rate strictly bounded 0..100%, or null when there are no views. */
  clickRate: number | null;
  topSources: { name: string; value: number }[];
  botCount: number;
  devCount: number;
  dataStartDate: string | null;
};

function summarizeVisitorEvents(
  events: VisitorEventRow[],
  dataStartDate: string | null,
  botCount: number,
  devCount: number,
): VisitorSummary {
  let pageViews = 0;
  let clickEvents = 0;
  const allSessions = new Set<string>();
  const viewSessionSet = new Set<string>();
  const clickSessionSet = new Set<string>();
  const sourceCounts = new Map<string, number>();

  for (const row of events) {
    if (row.event_type === "click") {
      clickEvents += 1;
      if (row.session_id) clickSessionSet.add(row.session_id);
    } else {
      pageViews += 1;
      if (row.session_id) viewSessionSet.add(row.session_id);
    }
    if (row.session_id) allSessions.add(row.session_id);
    const src = row.source || "Direct";
    sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);
  }

  let engagedSessions = 0;
  for (const sid of viewSessionSet) {
    if (clickSessionSet.has(sid)) engagedSessions += 1;
  }

  const topSources = [...sourceCounts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, 5);

  return {
    pageViews,
    clickEvents,
    sessions: allSessions.size,
    viewSessions: viewSessionSet.size,
    engagedSessions,
    clickRate: viewSessionSet.size > 0 ? (engagedSessions / viewSessionSet.size) * 100 : null,
    topSources,
    botCount,
    devCount,
    dataStartDate,
  };
}

function toBreakdown(map: Map<string, number>): BreakdownItem[] {
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

export async function getDashboardStats(
  range: RangeKey,
  includeBots = false,
  customFrom?: string,
  customTo?: string,
): Promise<
  DashboardStats & {
    meta: { startDate?: string; endDate?: string; from: string | null; to: string | null };
    visitorStats: VisitorSummary;
  }
> {
  const bounds = rangeBounds(range, customFrom, customTo);
  const supabase = createAdminClient();
  const todayWib = getWibDateString(new Date());

  // Fetch links, click_logs, and visitor_events in parallel (single roundtrip wave).
  const [linksRes, clicksRes, visitorsRes, earliestViewRes] = await Promise.all([
    supabase.from("links").select("_id,title,url,on"),
    supabase
      .from("click_logs")
      .select("id,linkId,title,url,device,browser,os,origin,referer,ip,timestamp,user_agent,is_bot,visitor_key")
      .order("timestamp", { ascending: false })
      .limit(5000),
    (() => {
      let q = supabase
        .from("visitor_events")
        .select("id,session_id,created_at,event_type,path,link_title,source,source_domain,utm_source,utm_medium,utm_campaign,device,browser,os,ip,is_bot,referrer")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (bounds.from) q = q.gte("created_at", bounds.from);
      if (bounds.to) q = q.lt("created_at", bounds.to);
      return q;
    })(),
    supabase
      .from("visitor_events")
      .select("created_at,ip,referrer")
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  if (linksRes.error) throw new Error(`Could not load links: ${linksRes.error.message}`);
  if (clicksRes.error) throw new Error(`Could not load clicks: ${clicksRes.error.message}`);

  const links = linksRes.data ?? [];
  const allClicks = clicksRes.data ?? [];
  const rawVisitors = (visitorsRes.data ?? []) as VisitorEventRow[];

  // Build canonical lookup maps so legacy null-linkId rows merge with their live link row.
  const linkById = new Map<string, { _id: string; title: string; url: string }>();
  const linkByUrl = new Map<string, { _id: string; title: string; url: string }>();
  const linkByTitle = new Map<string, { _id: string; title: string; url: string }>();
  let activeLinks = 0;

  for (const link of links) {
    if (link.on) activeLinks += 1;
    const entry = { _id: link._id, title: link.title, url: link.url };
    linkById.set(link._id.toLowerCase(), entry);
    const urlKey = normalizeUrlKey(link.url);
    if (urlKey && !linkByUrl.has(urlKey)) linkByUrl.set(urlKey, entry);
    const titleKey = (link.title ?? "").trim().toLowerCase();
    if (titleKey && !linkByTitle.has(titleKey)) linkByTitle.set(titleKey, entry);
  }

  let devCount = 0;
  let botCount = 0;
  let todayClicks = 0;
  const filteredClicks = [];

  for (const row of allClicks) {
    if (isLocalTrafficEvent(row)) {
      if (
        (!bounds.from || row.timestamp >= bounds.from) &&
        (!bounds.to || row.timestamp < bounds.to)
      ) {
        devCount += 1;
      }
      continue;
    }

    const rowDateWib = getWibDateString(new Date(row.timestamp));
    if (rowDateWib === todayWib && (includeBots || !row.is_bot)) {
      todayClicks += 1;
    }

    const inRange =
      (!bounds.from || row.timestamp >= bounds.from) &&
      (!bounds.to || row.timestamp < bounds.to);
    if (!inRange) continue;

    if (row.is_bot) {
      botCount += 1;
      if (!includeBots) continue;
    }
    filteredClicks.push(row);
  }

  // Unique visitors across filtered production clicks in selected range.
  const visitors = new Set<string>();
  const dailyCounts = new Map<string, number>();
  const osCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const dowRows: DayOfWeekItem[] = DAY_NAMES.map((day, idx) => ({
    dow: idx + 1,
    day,
    Mobile: 0,
    Desktop: 0,
    Tablet: 0,
    total: 0,
  }));
  const topMap = new Map<string, TopLinkItem>();

  let minDateWib: string | null = null;

  for (const row of filteredClicks) {
    visitors.add(row.visitor_key || row.ip || row.id);

    const wibDate = getWibDateString(new Date(row.timestamp));
    dailyCounts.set(wibDate, (dailyCounts.get(wibDate) ?? 0) + 1);
    if (!minDateWib || wibDate < minDateWib) minDateWib = wibDate;

    const os = normalizeOsLabel(row.os);
    osCounts.set(os, (osCounts.get(os) ?? 0) + 1);

    const browser = normalizeBrowserLabel(row.browser, row.user_agent ?? "");
    browserCounts.set(browser, (browserCounts.get(browser) ?? 0) + 1);

    const device = normalizeDeviceLabel(row.device);
    deviceCounts.set(device, (deviceCounts.get(device) ?? 0) + 1);

    const dow = dowRows[isoDowWib(row.timestamp) - 1];
    if (dow) {
      dow.total += 1;
      if (device === "Mobile") dow.Mobile += 1;
      else if (device === "Desktop") dow.Desktop += 1;
      else if (device === "Tablet") dow.Tablet += 1;
    }

    // Canonical Top Links merge: UUID first, then fallback URL/title for legacy linkId=null logs.
    const rawId = (row.linkId ?? "").trim().toLowerCase();
    const matched =
      (rawId ? linkById.get(rawId) : undefined) ??
      linkByUrl.get(normalizeUrlKey(row.url)) ??
      linkByTitle.get((row.title ?? "").trim().toLowerCase());

    const groupKey = matched
      ? `link:${matched._id}`
      : `deleted:${(row.title ?? "unknown").trim().toLowerCase()}`;

    const existing = topMap.get(groupKey);
    if (existing) {
      existing.clicks += 1;
    } else {
      topMap.set(groupKey, {
        key: groupKey,
        title: matched?.title || row.title || "Unknown Link",
        url: matched?.url || row.url || "",
        clicks: 1,
        isDeleted: !matched,
      });
    }
  }

  // Continuous daily trend series across the active range (zero-filled).
  const startDate = bounds.startDate ?? minDateWib ?? todayWib;
  const endDate = bounds.endDate ?? todayWib;
  const dailyTrends: { date: string; clicks: number }[] = [];
  for (let d = startDate; d <= endDate && dailyTrends.length <= 366; d = addDaysIso(d, 1)) {
    dailyTrends.push({ date: d, clicks: dailyCounts.get(d) ?? 0 });
  }

  const top10Links = [...topMap.values()]
    .sort((a, b) => b.clicks - a.clicks || a.title.localeCompare(b.title))
    .slice(0, 10);

  const recentLogs: RecentLog[] = filteredClicks.slice(0, 10).map((row) => ({
    id: row.id,
    timestamp: row.timestamp,
    time_wib: formatWibDateTime(row.timestamp),
    title: row.title,
    url: row.url,
    origin: row.origin,
    referer: row.referer,
    os: normalizeOsLabel(row.os),
    browser: normalizeBrowserLabel(row.browser, row.user_agent ?? ""),
    device: normalizeDeviceLabel(row.device),
    ip: row.ip,
    is_bot: Boolean(row.is_bot),
  }));

  // Visitor activity stats with identical localhost & bot filters.
  let visitorDev = 0;
  let visitorBots = 0;
  const filteredVisitors: VisitorEventRow[] = [];
  for (const ev of rawVisitors) {
    if (isLocalTrafficEvent(ev)) {
      visitorDev += 1;
      continue;
    }
    if (ev.is_bot) {
      visitorBots += 1;
      if (!includeBots) continue;
    }
    filteredVisitors.push(ev);
  }

  const firstProdView = (earliestViewRes.data ?? []).find((v) => !isLocalTrafficEvent(v));
  const visitorDataStartDate = firstProdView ? getWibDateString(new Date(firstProdView.created_at)) : null;

  const visitorStats = summarizeVisitorEvents(
    filteredVisitors,
    visitorDataStartDate,
    visitorBots,
    visitorDev,
  );

  return {
    timezone: "Asia/Jakarta",
    generatedAt: new Date().toISOString(),
    botCount,
    devCount,
    kpi: {
      totalClicks: filteredClicks.length,
      uniqueVisitors: visitors.size,
      todayClicks,
      totalLinks: links.length,
      activeLinks,
    },
    dailyTrends,
    osBreakdown: toBreakdown(osCounts),
    browserBreakdown: toBreakdown(browserCounts),
    deviceBreakdown: toBreakdown(deviceCounts),
    dayOfWeekData: dowRows,
    top10Links,
    recentLogs,
    meta: {
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      from: bounds.from,
      to: bounds.to,
    },
    visitorStats,
  };
}

export async function getFilteredVisitorEvents(options: {
  range?: RangeKey;
  includeBots?: boolean;
  customFrom?: string;
  customTo?: string;
  limit?: number;
} = {}): Promise<{ events: VisitorEventRow[]; summary: VisitorSummary; startDate?: string; endDate?: string }> {
  const {
    range = "30d",
    includeBots = false,
    customFrom,
    customTo,
    limit = 2000,
  } = options;
  const bounds = rangeBounds(range, customFrom, customTo);
  const supabase = createAdminClient();

  let query = supabase
    .from("visitor_events")
    .select(
      "id,session_id,created_at,event_type,path,link_title,source,source_domain,utm_source,utm_medium,utm_campaign,device,browser,os,ip,is_bot,referrer",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (bounds.from) query = query.gte("created_at", bounds.from);
  if (bounds.to) query = query.lt("created_at", bounds.to);

  const [eventsRes, earliestRes] = await Promise.all([
    query,
    supabase
      .from("visitor_events")
      .select("created_at,ip,referrer")
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  if (eventsRes.error) {
    throw new Error(`Could not load visitor activity: ${eventsRes.error.message}`);
  }

  let devCount = 0;
  let botCount = 0;
  const events: VisitorEventRow[] = [];

  for (const row of (eventsRes.data ?? []) as VisitorEventRow[]) {
    if (isLocalTrafficEvent(row)) {
      devCount += 1;
      continue;
    }
    if (row.is_bot) {
      botCount += 1;
      if (!includeBots) continue;
    }
    events.push({
      ...row,
      device: normalizeDeviceLabel(row.device),
      browser: normalizeBrowserLabel(row.browser),
      os: normalizeOsLabel(row.os),
    });
  }

  const firstProd = (earliestRes.data ?? []).find((v) => !isLocalTrafficEvent(v));
  const dataStartDate = firstProd ? getWibDateString(new Date(firstProd.created_at)) : null;

  return {
    events,
    summary: summarizeVisitorEvents(events, dataStartDate, botCount, devCount),
    startDate: bounds.startDate,
    endDate: bounds.endDate,
  };
}

export async function getClickLogs(
  limit = 1000,
  options: {
    range?: RangeKey;
    includeBots?: boolean;
    customFrom?: string;
    customTo?: string;
  } = {},
): Promise<ClickLog[]> {
  const { range = "all", includeBots = true, customFrom, customTo } = options;
  const bounds = rangeBounds(range, customFrom, customTo);
  const supabase = createAdminClient();
  let query = supabase
    .from("click_logs")
    .select(
      "id,linkId,title,url,device,browser,os,origin,referer,ip,timestamp,dateString,user_agent,is_bot,visitor_key",
    )
    .order("timestamp", { ascending: false })
    .limit(limit);
  if (bounds.from) query = query.gte("timestamp", bounds.from);
  if (bounds.to) query = query.lt("timestamp", bounds.to);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load logs: ${error.message}`);

  return (data ?? [])
    .filter((row) => !isLocalTrafficEvent(row))
    .filter((row) => includeBots || !row.is_bot)
    .map((row) => ({
      ...row,
      device: normalizeDeviceLabel(row.device),
      browser: normalizeBrowserLabel(row.browser, row.user_agent ?? ""),
      os: normalizeOsLabel(row.os),
      time_wib: formatWibDateTime(row.timestamp),
    })) as ClickLog[];
}
