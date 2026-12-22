import { createHash } from "node:crypto";
import net from "node:net";
import type { NextRequest } from "next/server";
import { UAParser } from "ua-parser-js";
import {
  detectBot,
  isLocalIp,
  isLocalUrl,
  normalizeBrowserLabel,
  normalizeDeviceLabel,
  normalizeOsLabel,
} from "@/lib/analytics/utils";

const MAX_URL_LENGTH = 500;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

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

export function extractClientIp(request: NextRequest): string {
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

export function isDevOrLocalRequest(request: NextRequest, ip: string): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  if (isLocalIp(ip)) return true;
  const hostname = request.nextUrl.hostname.toLowerCase();
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]") {
    return true;
  }
  const hostHeader = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (hostHeader === "localhost" || hostHeader === "127.0.0.1") return true;
  if (isLocalUrl(request.headers.get("origin"))) return true;
  return false;
}

export function sanitizeLogUrl(rawUrl: string | null | undefined): string {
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

export function computeVisitorKey(ip: string, userAgent: string): string | null {
  if (ip === "unknown" && !userAgent) return null;
  return createHash("sha256").update(`${ip}|${userAgent}`).digest("hex").slice(0, 32);
}

export function parseRequestAgent(userAgentRaw: string) {
  const userAgent = userAgentRaw.slice(0, 500);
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

  return {
    userAgent,
    isBot: detectBot(userAgent),
    device: normalizeDeviceLabel(rawDevice),
    browser: normalizeBrowserLabel(parsed.browser.name, userAgent),
    os: normalizeOsLabel(parsed.os.name),
  };
}
