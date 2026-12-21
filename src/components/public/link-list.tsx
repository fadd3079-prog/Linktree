"use client";

import Image from "next/image";
import { m } from "motion/react";
import type { LinkRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getVisitAttribution } from "@/components/public/visit-tracker";

const EASE = [0.22, 1, 0.36, 1] as const;

function track(link: LinkRow) {
  const attr = getVisitAttribution();
  const payload = JSON.stringify({
    linkId: link._id,
    sessionId: attr.sessionId,
    referer: attr.referrer,
    utmSource: attr.utmSource,
    utmMedium: attr.utmMedium,
    utmCampaign: attr.utmCampaign,
  });
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/track",
        new Blob([payload], { type: "application/json" }),
      );
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Non-blocking: navigation to destination URL is never delayed.
  }
}

function DiagonalArrow({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className={cn("scale-[0.85]", className)}
    >
      <path d="M5.83366 5C5.37343 5 5.00033 5.3731 5.00033 5.83333C5.00033 6.29357 5.37343 6.66667 5.83366 6.66667V5ZM14.167 5.83333H15.0003C15.0003 5.3731 14.6272 5 14.167 5V5.83333ZM13.3337 14.1667C13.3337 14.6269 13.7068 15 14.167 15C14.6272 15 15.0003 14.6269 15.0003 14.1667H13.3337ZM4.41108 14.4108C4.08563 14.7362 4.08563 15.2638 4.41108 15.5893C4.73651 15.9147 5.26415 15.9147 5.58958 15.5893L4.41108 14.4108ZM5.83366 6.66667H14.167V5H5.83366V6.66667ZM13.3337 5.83333V14.1667H15.0003V5.83333H13.3337ZM13.5777 5.24408L4.41108 14.4108L5.58958 15.5893L14.7562 6.42258L13.5777 5.24408Z" />
    </svg>
  );
}

export function SocialIcons({ links }: { links: LinkRow[] }) {
  if (!links.length) return null;
  return (
    <nav
      aria-label="Social links"
      className="flex flex-wrap items-center justify-center gap-3 pt-1.5 pb-3"
    >
      {links.map((link, index) => (
        <m.a
          key={link._id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.07 + index * 0.03, ease: EASE }}
          whileTap={{ scale: 0.95 }}
          href={link.url}
          target={link.url.startsWith("mailto:") || link.url.startsWith("tel:") ? undefined : "_blank"}
          rel="noreferrer"
          title={link.title}
          aria-label={link.title}
          onClick={() => track(link)}
          className="linktree-social-btn flex size-[38px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8] md:size-[40px]"
        >
          <Image
            src={link.icon || "/web.svg"}
            alt=""
            width={18}
            height={18}
            className="linktree-icon-adapt block size-4 md:size-[18px]"
          />
        </m.a>
      ))}
    </nav>
  );
}

export function LinkCards({ links, baseDelay = 0.11 }: { links: LinkRow[]; baseDelay?: number }) {
  return (
    <div className="flex flex-col">
      {links.map((link, index) => {
        const isExternal = !link.url.startsWith("mailto:") && !link.url.startsWith("tel:");
        const hasSubtitle = Boolean(link.subtitle && link.subtitle.trim().length > 0);
        return (
          <m.a
            key={link._id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: Math.min(baseDelay + index * 0.028, 0.34),
              ease: EASE,
            }}
            whileTap={{ scale: 0.988 }}
            href={link.url}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noreferrer" : undefined}
            onClick={() => track(link)}
            className={cn(
              "group mx-1 my-1 flex flex-row items-center justify-between rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8] md:mx-1.5",
              link.featured
                ? "linktree-card-featured px-[14px] py-[14px] md:px-[18px] md:py-[16px]"
                : "linktree-card px-[14px] py-[12px] md:px-[16px] md:py-[13px]",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex shrink-0 items-center justify-center">
                <Image
                  src={link.icon || "/web.svg"}
                  alt=""
                  width={20}
                  height={20}
                  className={cn(
                    "block size-5",
                    link.featured ? "brightness-0 invert" : "linktree-icon-adapt",
                  )}
                />
              </div>
              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "tracking-[-0.2px]",
                      link.featured
                        ? "text-[14px] font-bold tracking-[-0.3px] text-[var(--lt-featured-text)] md:text-[15px]"
                        : "text-[13.5px] font-medium text-[var(--lt-text-primary)] md:text-[14.5px]",
                    )}
                  >
                    {link.title}
                  </span>
                  {link.badge ? (
                    <span
                      className={cn(
                        "rounded-[6px] text-[11px]",
                        link.featured
                          ? "bg-[var(--lt-featured-badge-bg)] px-2 py-[2.5px] font-bold text-[var(--lt-featured-badge-text)] shadow-[0_1px_3px_rgba(0,0,0,0.2)]"
                          : "bg-[var(--lt-badge-bg)] px-[7px] py-[2px] font-semibold text-[var(--lt-text-primary)]",
                      )}
                    >
                      {link.badge}
                    </span>
                  ) : null}
                </div>
                {hasSubtitle ? (
                  <span
                    className={cn(
                      "mt-[3px] text-[11.5px] leading-[16px] tracking-[-0.1px] md:text-[12px]",
                      link.featured
                        ? "font-medium text-[var(--lt-featured-subtext)]"
                        : "font-normal text-[var(--lt-text-secondary)]",
                    )}
                  >
                    {link.subtitle}
                  </span>
                ) : null}
              </div>
            </div>
            <div
              className={cn(
                "ml-2 flex shrink-0 items-center justify-center transition-opacity",
                link.featured
                  ? "text-[var(--lt-featured-text)] opacity-95"
                  : "text-[var(--lt-text-secondary)] opacity-35 group-hover:opacity-85",
              )}
            >
              <DiagonalArrow />
            </div>
          </m.a>
        );
      })}
    </div>
  );
}
