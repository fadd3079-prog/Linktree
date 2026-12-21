"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, LayoutDashboard, Link2, ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/links", label: "Tautan", icon: Link2, exact: false },
  { href: "/admin/logs", label: "Log Klik", icon: ListOrdered, exact: false },
];

export function AdminSidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="space-y-1" aria-label="Menu admin">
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
              "flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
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
        className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
        Halaman Publik
      </Link>
    </nav>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-2 overflow-x-auto border-b px-4 py-2 md:hidden" aria-label="Menu admin">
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
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent",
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
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-secondary px-3 text-sm font-medium text-secondary-foreground hover:bg-accent"
      >
        <ExternalLink className="size-3.5" aria-hidden="true" />
        Publik
      </Link>
    </nav>
  );
}
