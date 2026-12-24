import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  computeVisitorKey,
  extractClientIp,
  isDevOrLocalRequest,
  parseRequestAgent,
  sanitizeLogUrl,
} from "@/lib/analytics/request";
import { classifySource } from "@/lib/analytics/source";
import { getWibDateString } from "@/lib/analytics/utils";
import { createAdminClient } from "@/lib/supabase/admin";

const payloadSchema = z.object({
  linkId: z.string().uuid(),
  referer: z.string().max(2048).optional().default(""),
  sessionId: z.string().max(64).optional().default(""),
  utmSource: z.string().max(100).optional().default(""),
  utmMedium: z.string().max(100).optional().default(""),
  utmCampaign: z.string().max(150).optional().default(""),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_IP = 40;
const DUPLICATE_WINDOW_MS = 1_500;
const rateBuckets = new Map<string, { count: number; windowStart: number }>();
const recentClicks = new Map<string, number>();

function isRateLimited(ip: string, nowMs: number): boolean {
  if (!ip || ip === "unknown") return false;
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (nowMs - v.windowStart > RATE_WINDOW_MS) rateBuckets.delete(k);
    }
  }
  const entry = rateBuckets.get(ip);
  if (!entry || nowMs - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { count: 1, windowStart: nowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_PER_IP;
}

function isDuplicateBurst(key: string, nowMs: number): boolean {
  if (recentClicks.size > 5000) {
    for (const [k, ts] of recentClicks.entries()) {
      if (nowMs - ts > DUPLICATE_WINDOW_MS * 4) recentClicks.delete(k);
    }
  }
  const last = recentClicks.get(key);
  if (last && nowMs - last < DUPLICATE_WINDOW_MS) return true;
  recentClicks.set(key, nowMs);
  return false;
}

export async function POST(request: NextRequest) {
  let payload: z.infer<typeof payloadSchema>;
  try {
    payload = payloadSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const now = new Date();
  const nowMs = now.getTime();
  const ip = extractClientIp(request);
  if (isDevOrLocalRequest(request, ip)) {
    return NextResponse.json({ success: true, ignored: "dev" });
  }

  if (isRateLimited(ip, nowMs)) {
    return NextResponse.json({ success: false }, { status: 429 });
  }
  if (isDuplicateBurst(`${ip}|${payload.linkId}`, nowMs)) {
    return NextResponse.json({ success: true, deduplicated: true });
  }

  const agent = parseRequestAgent(request.headers.get("user-agent") ?? "");
  const visitorKey = computeVisitorKey(ip, agent.userAgent);
  const cleanReferer = sanitizeLogUrl(payload.referer || request.headers.get("referer") || "");

  const supabase = createAdminClient();
  const { data: link } = await supabase
    .from("links")
    .select("_id,title,url")
    .eq("_id", payload.linkId)
    .eq("on", true)
    .maybeSingle();
  if (!link) return NextResponse.json({ success: false }, { status: 404 });

  const { error } = await supabase.from("click_logs").insert({
    linkId: link._id,
    title: link.title,
    url: sanitizeLogUrl(link.url) || link.url.slice(0, 500),
    device: agent.device,
    browser: agent.browser,
    os: agent.os,
    origin: sanitizeLogUrl(request.headers.get("origin") ?? ""),
    referer: cleanReferer,
    ip,
    timestamp: now.toISOString(),
    dateString: getWibDateString(now),
    user_agent: agent.userAgent,
    is_bot: agent.isBot,
    visitor_key: visitorKey,
  });
  if (error) return NextResponse.json({ success: false }, { status: 500 });

  // Inherit initial visit source/UTM from the same session when client omits UTM.
  let resolvedUtmSource = payload.utmSource.trim();
  let resolvedUtmMedium = payload.utmMedium.trim();
  let resolvedUtmCampaign = payload.utmCampaign.trim();
  let resolvedReferrer = sanitizeLogUrl(payload.referer);
  let resolvedSource = "";
  let resolvedDomain: string | null = null;

  if (payload.sessionId && !resolvedUtmSource) {
    const { data: sessionView } = await supabase
      .from("visitor_events")
      .select("source,source_domain,referrer,utm_source,utm_medium,utm_campaign")
      .eq("session_id", payload.sessionId)
      .eq("event_type", "view")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (sessionView) {
      resolvedSource = sessionView.source ?? "";
      resolvedDomain = sessionView.source_domain ?? null;
      resolvedReferrer = sessionView.referrer ?? resolvedReferrer;
      resolvedUtmSource = sessionView.utm_source ?? "";
      resolvedUtmMedium = sessionView.utm_medium ?? resolvedUtmMedium;
      resolvedUtmCampaign = sessionView.utm_campaign ?? resolvedUtmCampaign;
    }
  }

  if (!resolvedSource) {
    const classified = classifySource({
      referrer: resolvedReferrer || cleanReferer,
      utmSource: resolvedUtmSource,
      selfHost: request.nextUrl.hostname,
      userAgent: agent.userAgent,
    });
    resolvedSource = classified.source;
    resolvedDomain = classified.domain;
  }

  await supabase.from("visitor_events").insert({
    session_id: payload.sessionId || null,
    event_type: "click",
    path: "/",
    link_id: link._id,
    link_title: link.title,
    source: resolvedSource,
    source_domain: resolvedDomain,
    referrer: resolvedReferrer || null,
    utm_source: resolvedUtmSource || null,
    utm_medium: resolvedUtmMedium || null,
    utm_campaign: resolvedUtmCampaign || null,
    device: agent.device,
    browser: agent.browser,
    os: agent.os,
    ip,
    user_agent: agent.userAgent,
    is_bot: agent.isBot,
    visitor_key: visitorKey,
    created_at: now.toISOString(),
  });

  if (!agent.isBot) {
    await supabase.rpc("increment_clicks", { p_id: link._id });
  }
  return NextResponse.json({ success: true });
}
