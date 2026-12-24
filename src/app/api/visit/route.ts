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
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  sessionId: z.string().max(64).optional().default(""),
  path: z.string().max(200).optional().default("/"),
  referrer: z.string().max(2048).optional().default(""),
  utmSource: z.string().max(100).optional().default(""),
  utmMedium: z.string().max(100).optional().default(""),
  utmCampaign: z.string().max(150).optional().default(""),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_IP = 60;
const DEDUPE_WINDOW_MS = 10_000;
const rateBuckets = new Map<string, { count: number; windowStart: number }>();
const recentViews = new Map<string, number>();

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

function isDuplicateView(key: string, nowMs: number): boolean {
  if (!key) return false;
  if (recentViews.size > 5000) {
    for (const [k, ts] of recentViews.entries()) {
      if (nowMs - ts > DEDUPE_WINDOW_MS * 4) recentViews.delete(k);
    }
  }
  const last = recentViews.get(key);
  if (last && nowMs - last < DEDUPE_WINDOW_MS) return true;
  recentViews.set(key, nowMs);
  return false;
}

export async function POST(request: NextRequest) {
  let payload: z.infer<typeof schema>;
  try {
    payload = schema.parse(await request.json());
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

  const safePath = payload.path.startsWith("/") ? payload.path : "/";
  const dedupeKey = payload.sessionId
    ? `${payload.sessionId}|${safePath}|${payload.utmSource.toLowerCase()}`
    : "";
  if (isDuplicateView(dedupeKey, nowMs)) {
    return NextResponse.json({ success: true, deduplicated: true });
  }

  const agent = parseRequestAgent(request.headers.get("user-agent") ?? "");
  const cleanReferrer = sanitizeLogUrl(payload.referrer);
  const { source, domain } = classifySource({
    referrer: cleanReferrer,
    utmSource: payload.utmSource,
    selfHost: request.nextUrl.hostname,
    userAgent: agent.userAgent,
  });

  const supabase = createAdminClient();
  const { error } = await supabase.from("visitor_events").insert({
    session_id: payload.sessionId || null,
    event_type: "view",
    path: safePath,
    source,
    source_domain: domain,
    referrer: cleanReferrer || null,
    utm_source: payload.utmSource.trim() || null,
    utm_medium: payload.utmMedium.trim() || null,
    utm_campaign: payload.utmCampaign.trim() || null,
    device: agent.device,
    browser: agent.browser,
    os: agent.os,
    ip,
    user_agent: agent.userAgent,
    is_bot: agent.isBot,
    visitor_key: computeVisitorKey(ip, agent.userAgent),
    created_at: now.toISOString(),
  });
  if (error) return NextResponse.json({ success: false }, { status: 500 });
  return NextResponse.json({ success: true });
}
