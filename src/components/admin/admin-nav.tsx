"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, LayoutDashboard, Link2, ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/links", label: "Links", icon: Link2, exact: false },
  { href: "/admin/logs", label: "Click Logs", icon: ListOrdered, exact: false },
];

export function AdminSidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="space-y-1" aria-label="Admin navigation">
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 w-full items-center gap-2.5 rounded-[8px] px-3 text-[13.5px] font-medium transition",
              active
                ? "app-btn-accent font-semibold"
                : "text-[var(--lt-text-secondary)] hover:bg-[var(--lt-card-hover)] hover:text-[var(--lt-text-primary)]",
            )}
          >
            <item.icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/"
        target="_blank"
        rel="noreferrer"
        className="flex h-11 w-full items-center gap-2.5 rounded-[8px] px-3 text-[13.5px] font-medium text-[var(--lt-text-secondary)] transition hover:bg-[var(--lt-card-hover)] hover:text-[var(--lt-text-primary)]"
      >
        <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
        View Site
      </Link>
    </nav>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  return (
    <nav
      className="flex gap-2 overflow-x-auto border-b border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] px-4 py-2 backdrop-blur-md md:hidden"
      aria-label="Admin navigation"
    >
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition",
              active
                ? "app-btn-accent font-semibold"
                : "border border-[var(--lt-card-border)] bg-[var(--lt-card)] text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]",
            )}
          >
            <item.icon className="size-3.5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/"
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--lt-card-border)] bg-[var(--lt-card)] px-3 text-[13px] font-medium text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]"
      >
        <ExternalLink className="size-3.5" aria-hidden="true" />
        Site
      </Link>
    </nav>
  );
}
