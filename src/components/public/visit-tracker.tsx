"use client";

import { useEffect, useRef } from "react";

const SESSION_KEY = "lt-session";
const ATTR_KEY = "lt-attribution";

export type VisitAttribution = {
  sessionId: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
};

export function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function getVisitAttribution(): VisitAttribution {
  const sessionId = getSessionId();
  const empty: VisitAttribution = {
    sessionId,
    referrer: typeof document !== "undefined" ? document.referrer : "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
  };
  try {
    const raw = sessionStorage.getItem(ATTR_KEY);
    if (!raw) return empty;
    const saved = JSON.parse(raw) as Partial<VisitAttribution>;
    return {
      sessionId,
      referrer: saved.referrer ?? empty.referrer,
      utmSource: saved.utmSource ?? "",
      utmMedium: saved.utmMedium ?? "",
      utmCampaign: saved.utmCampaign ?? "",
    };
  } catch {
    return empty;
  }
}

function captureAttribution(): VisitAttribution {
  const sessionId = getSessionId();
  const params = new URLSearchParams(window.location.search);
  const urlUtmSource = params.get("utm_source")?.trim() ?? "";
  const urlUtmMedium = params.get("utm_medium")?.trim() ?? "";
  const urlUtmCampaign = params.get("utm_campaign")?.trim() ?? "";
  const hasUrlUtm = Boolean(urlUtmSource || urlUtmMedium || urlUtmCampaign);

  const prev = getVisitAttribution();
  const currentReferrer = document.referrer ?? "";
  const isExternalRef =
    currentReferrer &&
    !currentReferrer.startsWith(window.location.origin);

  const next: VisitAttribution = hasUrlUtm
    ? {
        sessionId,
        referrer: isExternalRef ? currentReferrer : prev.referrer,
        utmSource: urlUtmSource,
        utmMedium: urlUtmMedium,
        utmCampaign: urlUtmCampaign,
      }
    : {
        sessionId,
        referrer: prev.referrer || (isExternalRef ? currentReferrer : ""),
        utmSource: prev.utmSource,
        utmMedium: prev.utmMedium,
        utmCampaign: prev.utmCampaign,
      };

  try {
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors (e.g. private mode restrictions).
  }
  return next;
}

export function VisitTracker() {
  const sentRef = useRef(false);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;

    const attr = captureAttribution();
    const payload = JSON.stringify({
      sessionId: attr.sessionId,
      path: window.location.pathname,
      referrer: attr.referrer,
      utmSource: attr.utmSource,
      utmMedium: attr.utmMedium,
      utmCampaign: attr.utmCampaign,
    });

    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/visit",
          new Blob([payload], { type: "application/json" }),
        );
      } else {
        void fetch("/api/visit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Non-blocking.
    }
  }, []);

  return null;
}
