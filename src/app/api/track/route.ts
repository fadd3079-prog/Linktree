import { createHash } from "node:crypto";
import net from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import { UAParser } from "ua-parser-js";
import { z } from "zod";
import {
  detectBot,
  getWibDateString,
  normalizeBrowserLabel,
  normalizeDeviceLabel,
  normalizeOsLabel,
} from "@/lib/analytics/utils";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_URL_LENGTH = 500;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

const payloadSchema = z.object({
  linkId: z.string().uuid(),
  referer: z.string().max(2048).optional().default(""),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_IP = 40;
const DUPLICATE_WINDOW_MS = 1_500;
const rateBuckets = new Map<string, { count: number; windowStart: number }>();
const recentClicks = new Map<string, number>();

function cleanCandidateIp(raw: string | null | undefined): string {
  if (!raw) return "";
  let ip = raw.trim();
  if (!ip) return "";
  const bracketed = ip.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketed) ip = bracketed[1];
  else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.split(":")[0];
  if (ip.toLowerCase().startsWith("::ffff:")) {
    const mapped = ip.slice(7);
    if (net.isIP(mapped) === 4) ip = mapped;
  }
  return net.isIP(ip) ? ip : "";
}

function extractClientIp(request: NextRequest): string {
  const singleHeaders = [
    request.headers.get("cf-connecting-ip"),
    request.headers.get("true-client-ip"),
    request.headers.get("x-real-ip"),
  ];
  for (const h of singleHeaders) {
    const cleaned = cleanCandidateIp(h);
    if (cleaned) return cleaned;
  }
  const listHeaders = [
    request.headers.get("x-vercel-forwarded-for"),
    request.headers.get("x-forwarded-for"),
  ];
  for (const raw of listHeaders) {
    if (!raw) continue;
    for (const part of raw.split(",")) {
      const cleaned = cleanCandidateIp(part);
      if (cleaned) return cleaned;
    }
  }
  return "unknown";
}

function sanitizeLogUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl.trim().slice(0, MAX_URL_LENGTH));
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return "";
    if (parsed.protocol === "mailto:" || parsed.protocol === "tel:") {
      return `${parsed.protocol}${parsed.pathname}`.slice(0, MAX_URL_LENGTH);
    }
    return `${parsed.origin}${parsed.pathname}`.slice(0, MAX_URL_LENGTH);
  } catch {
    return "";
  }
}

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

  if (isRateLimited(ip, nowMs)) {
    return NextResponse.json({ success: false }, { status: 429 });
  }
  if (isDuplicateBurst(`${ip}|${payload.linkId}`, nowMs)) {
    return NextResponse.json({ success: true, deduplicated: true });
  }

  const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 500);
  const parsed = new UAParser(userAgent).getResult();
  let rawDevice = "Desktop";
  if (
    parsed.device.type === "mobile" ||
    parsed.device.type === "wearable" ||
    parsed.device.type === "embedded"
  ) {
    rawDevice = "Mobile";
  } else if (parsed.device.type === "tablet") {
    rawDevice = "Tablet";
  } else if (/ipad|tablet/i.test(userAgent)) {
    rawDevice = "Tablet";
  } else if (/mobile|iphone|ipod|android/i.test(userAgent)) {
    rawDevice = "Mobile";
  }

  const isBot = detectBot(userAgent);
  const device = normalizeDeviceLabel(rawDevice);
  const browser = normalizeBrowserLabel(parsed.browser.name, userAgent);
  const os = normalizeOsLabel(parsed.os.name);
  const visitorKey =
    ip !== "unknown" || userAgent
      ? createHash("sha256").update(`${ip}|${userAgent}`).digest("hex").slice(0, 32)
      : null;

  const supabase = createAdminClient();
  // Verifikasi tautan benar-benar ada & aktif; jangan percaya judul/URL dari client.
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
    url: sanitizeLogUrl(link.url) || link.url.slice(0, MAX_URL_LENGTH),
    device,
    browser,
    os,
    origin: sanitizeLogUrl(request.headers.get("origin") ?? ""),
    referer: sanitizeLogUrl(payload.referer || request.headers.get("referer") || ""),
    ip,
    timestamp: now.toISOString(),
    dateString: getWibDateString(now),
    user_agent: userAgent,
    is_bot: isBot,
    visitor_key: visitorKey,
  });
  if (error) return NextResponse.json({ success: false }, { status: 500 });

  if (!isBot) {
    await supabase.rpc("increment_clicks", { p_id: link._id });
  }
  return NextResponse.json({ success: true });
}
