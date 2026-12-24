export const WIB_TIMEZONE = "Asia/Jakarta";

export const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegram|discord|slack|twitterbot|linkedinbot|pinterest|preview|curl\/|wget\/|python-requests|go-http-client|headlesschrome|lighthouse|uptimerobot|pingdom/i;

export function detectBot(userAgent: string): boolean {
  if (!userAgent) return false;
  return BOT_UA_PATTERN.test(userAgent);
}

/** Matches TikTok's real in-app WebView tokens (including SEA/ID `trill_` and `AppName/trill`). */
export const TIKTOK_UA_PATTERN =
  /\b(bytedancewebview|musical_ly|tiktok|aweme|trill_\d+)\b|\bappname\/(trill|musical_ly)\b|\bbytelocale\//i;

export function isTikTokUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return TIKTOK_UA_PATTERN.test(userAgent);
}

const LOCAL_IP_SET = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1", "0.0.0.0", "localhost"]);
const LOCAL_URL_RE = /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?(\/|$)/i;

export function isLocalIp(ip: string | null | undefined): boolean {
  if (!ip) return false;
  return LOCAL_IP_SET.has(ip.trim().toLowerCase());
}

export function isLocalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return LOCAL_URL_RE.test(url.trim());
}

export function isLocalTrafficEvent(row: {
  ip?: string | null;
  origin?: string | null;
  referer?: string | null;
  referrer?: string | null;
}): boolean {
  return (
    isLocalIp(row.ip) ||
    isLocalUrl(row.origin) ||
    isLocalUrl(row.referer) ||
    isLocalUrl(row.referrer)
  );
}

/**
 * Semua pemformatan WIB memakai Intl dengan timeZone eksplisit.
 * DILARANG menambah offset +7 jam manual: server lokal berjalan di zona
 * Asia/Jakarta, jadi offset manual + format lokal = konversi dobel (+7 jam).
 */

/** Format YYYY-MM-DD pada zona waktu Asia/Jakarta (WIB). */
export function getWibDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Format tanggal & waktu lengkap Indonesia dengan sufiks WIB. */
export function formatWibDateTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${formatted} WIB`;
}

/** Format tanggal pendek untuk sumbu grafik harian, mis. "21 Des". */
export function formatShortDateId(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  }).format(date);
}

export const formatNumber = (value: number): string => new Intl.NumberFormat("en-US").format(value);

export function formatNumberId(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export const formatPercent = (value: number): string => value.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%";

export function formatPercentId(value: number): string {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

export function normalizeBrowserLabel(rawBrowser: string | null | undefined, userAgent = ""): string {
  const ua = userAgent.toLowerCase();
  if (isTikTokUserAgent(ua)) {
    return "TikTok In-App";
  }
  if (ua.includes("instagram")) return "Instagram In-App";
  if (ua.includes("barcelona") || ua.includes("threads")) return "Threads In-App";
  if (ua.includes("fban/") || ua.includes("fbav/")) return "Facebook In-App";
  if (ua.includes("line/")) return "LINE In-App";
  if (ua.includes("whatsapp/")) return "WhatsApp In-App";
  if (ua.includes("twitter") || /\sx\/\d/.test(ua)) return "X / Twitter In-App";
  if (ua.includes("gsa/")) return "Google App";
  if (ua.includes("; wv)") || ua.includes("version/4.0 chrome/")) return "Android WebView";

  const key = (rawBrowser ?? "").trim().toLowerCase();
  if (!key || key === "other" || key === "unknown" || key === "tidak diketahui") {
    return "Unknown";
  }
  if (key === "gsa" || key === "google search app" || key === "google app") return "Google App";
  if (key === "chrome webview" || key === "android webview" || key === "webview") return "Android WebView";
  if (key === "tiktok" || key === "tiktok in-app") return "TikTok In-App";
  if (key === "instagram" || key === "instagram in-app") return "Instagram In-App";
  if (key === "facebook" || key === "facebook in-app") return "Facebook In-App";
  if (key === "threads" || key === "threads in-app") return "Threads In-App";
  if (key === "line" || key === "line in-app") return "LINE In-App";
  if (key === "twitter" || key === "x / twitter in-app") return "X / Twitter In-App";
  if (key === "whatsapp" || key === "whatsapp in-app") return "WhatsApp In-App";
  if (key === "mobile chrome" || key === "chrome mobile" || key === "chromium") return "Chrome";
  if (key === "mobile safari" || key === "safari mobile") return "Safari";
  if (key === "mobile firefox" || key === "firefox mobile") return "Firefox";
  if (key === "edge" || key === "microsoft edge" || key === "edge mobile") return "Microsoft Edge";
  if (key === "samsung internet" || key === "samsung browser") return "Samsung Internet";
  if (key === "heytap" || key === "heytap browser" || key === "heytapbrowser") return "HeyTap Browser";
  if (key === "miui" || key === "miui browser" || key === "miuibrowser") return "MIUI Browser";
  if (key === "vivo" || key === "vivo browser" || key === "vivobrowser") return "Vivo Browser";
  if (key === "huawei" || key === "huawei browser") return "Huawei Browser";
  if (key === "ucbrowser" || key === "uc browser") return "UC Browser";
  return (rawBrowser ?? "").trim();
}

export function normalizeOsLabel(rawOs: string | null | undefined): string {
  const value = (rawOs ?? "").trim();
  const key = value.toLowerCase();
  if (!key || key === "unknown" || key === "other" || key === "tidak diketahui") {
    return "Unknown";
  }
  if (key === "mac os" || key === "macos" || key === "macintosh") return "macOS";
  if (key === "ios") return "iOS";
  if (key === "android") return "Android";
  if (key === "chrome os" || key === "chromium os" || key === "chromeos") return "Chrome OS";
  return value;
}

export function normalizeDeviceLabel(rawDevice: string | null | undefined): string {
  const key = (rawDevice ?? "").trim().toLowerCase();
  if (key === "mobile") return "Mobile";
  if (key === "tablet") return "Tablet";
  if (key === "desktop") return "Desktop";
  return "Unknown";
}

export type GroupedBreakdownItem = {
  name: string;
  value: number;
  pct: number;
  isOther?: boolean;
  children?: { name: string; value: number; pct: number }[];
};

/**
 * Gabungkan item breakdown (mis. 14 browser) menjadi maksimal `maxItems` slice utama
 * + satu slice "Other" untuk item kecil agar donut chart & legend tidak overflow.
 */
export function groupBreakdownWithOther(
  items: { name: string; value: number }[],
  options: {
    normalizer?: (name: string) => string;
    minPct?: number;
    maxItems?: number;
  } = {},
): { items: GroupedBreakdownItem[]; total: number } {
  const { normalizer = (n) => n, minPct = 2, maxItems = 6 } = options;

  // Agregasi ulang bila normalizer menyatukan dua label (mis. Mobile Chrome + Chrome).
  const merged = new Map<string, number>();
  for (const item of items) {
    const label = normalizer(item.name);
    merged.set(label, (merged.get(label) ?? 0) + (Number(item.value) || 0));
  }

  const sorted = [...merged.entries()]
    .map(([name, value]) => ({ name, value }))
    .filter((i) => i.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));

  const total = sorted.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return { items: [], total: 0 };

  const primary: GroupedBreakdownItem[] = [];
  const overflow: { name: string; value: number; pct: number }[] = [];

  for (const item of sorted) {
    const pct = (item.value / total) * 100;
    const isUnknown = item.name === "Unknown";
    if (!isUnknown && primary.length < maxItems && pct >= minPct) {
      primary.push({ name: item.name, value: item.value, pct });
    } else if (isUnknown && primary.length < maxItems) {
      primary.push({ name: item.name, value: item.value, pct });
    } else {
      overflow.push({ name: item.name, value: item.value, pct });
    }
  }

  if (overflow.length === 1) {
    primary.push(overflow[0]);
  } else if (overflow.length > 1) {
    const otherValue = overflow.reduce((sum, i) => sum + i.value, 0);
    primary.push({
      name: "Other",
      value: otherValue,
      pct: (otherValue / total) * 100,
      isOther: true,
      children: overflow,
    });
  }

  return { items: primary, total };
}


export const formatShortDate = (isoDate: string): string => { const m=isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return isoDate; return new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",day:"2-digit",month:"short"}).format(new Date(Date.UTC(+m[1],+m[2]-1,+m[3]))); };

export function shortDayLabel(day: string): string { const map: Record<string,string>={Senin:"Mon",Selasa:"Tue",Rabu:"Wed",Kamis:"Thu",Jumat:"Fri",Sabtu:"Sat",Minggu:"Sun"}; return map[day] ?? day.slice(0,3); }
