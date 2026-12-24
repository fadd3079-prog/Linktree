import { isTikTokUserAgent } from "@/lib/analytics/utils";

const UTM_RULES: Array<[RegExp, string]> = [
  [/^(instagram|ig|insta|l\.instagram|instagram\.com)/i, "Instagram"],
  [/^(github|gh|github\.com|gist\.github\.com)/i, "GitHub"],
  [/^(google|google\.)/i, "Google"],
  [/^(tiktok|tt|tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)/i, "TikTok"],
  [/^(whatsapp|wa|wa\.me|whatsapp\.com|api\.whatsapp\.com)/i, "WhatsApp"],
  [/^(youtube|yt|youtube\.com|youtu\.be)/i, "YouTube"],
  [/^(linkedin|li|linkedin\.com|lnkd\.in)/i, "LinkedIn"],
  [/^(threads|threads\.net|threads\.com)/i, "Threads"],
  [/^(twitter|x|x\/twitter|twitter\.com|x\.com|t\.co)/i, "X/Twitter"],
  [/^(facebook|fb|facebook\.com|fb\.com|l\.facebook\.com)/i, "Facebook"],
];

const DOMAIN_RULES: Array<[RegExp, string]> = [
  [/(^|\.)instagram\.com$/i, "Instagram"],
  [/(^|\.)github\.com$/i, "GitHub"],
  [/(^|\.)google\.[a-z.]+$/i, "Google"],
  [/(^|\.)(tiktok|tiktokv)\.com$/i, "TikTok"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/i, "WhatsApp"],
  [/(^|\.)(youtube\.com|youtu\.be)$/i, "YouTube"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/i, "LinkedIn"],
  [/(^|\.)threads\.(net|com)$/i, "Threads"],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/i, "X/Twitter"],
  [/(^|\.)(facebook\.com|fb\.com)$/i, "Facebook"],
];

export function extractDomain(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function classifySource(input: {
  referrer?: string | null;
  utmSource?: string | null;
  selfHost?: string | null;
  userAgent?: string | null;
}): { source: string; domain: string | null } {
  const domain = extractDomain(input.referrer);
  const selfHost = (input.selfHost ?? "").toLowerCase().replace(/^www\./, "");
  const isSelfReferrer = Boolean(domain && selfHost && domain === selfHost);
  const externalDomain = isSelfReferrer ? null : domain;

  const utm = (input.utmSource ?? "").trim().replace(/\s+/g, " ");
  if (utm) {
    const match = UTM_RULES.find(([re]) => re.test(utm));
    if (match) return { source: match[1], domain: externalDomain };
    return {
      source: utm.charAt(0).toUpperCase() + utm.slice(1).toLowerCase(),
      domain: externalDomain,
    };
  }

  if (externalDomain) {
    const match = DOMAIN_RULES.find(([re]) => re.test(externalDomain));
    return { source: match ? match[1] : "Other", domain: externalDomain };
  }

  // TikTok's "Open anyway" interstitial strips document.referrer, so fall back
  // to unambiguous TikTok in-app WebView tokens when both UTM and referrer are absent.
  if (isTikTokUserAgent(input.userAgent)) {
    return { source: "TikTok", domain: null };
  }

  return { source: "Direct", domain: null };
}
