"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, LayoutDashboard, Link2, ListOrdered, Menu, X } from "lucide-react";
import { HexAvatar } from "@/components/hex-avatar";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/links", label: "Links", icon: Link2, exact: false },
  { href: "/admin/visitors", label: "Visitor Activity", icon: Activity, exact: false },
  { href: "/admin/logs", label: "Click Logs", icon: ListOrdered, exact: false },
];

export function AdminSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1.5" aria-label="Admin navigation">
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 w-full items-center gap-2.5 rounded-[var(--lt-radius-control)] px-3.5 text-[13.5px] font-medium transition",
              active
                ? "app-btn-accent font-semibold"
                : "text-[var(--lt-text-secondary)] hover:bg-[var(--lt-surface-card-hover)] hover:text-[var(--lt-text-primary)]",
            )}
          >
            <item.icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminMobileDrawer({
  email,
  footer,
}: {
  email: string;
  footer: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="app-chrome sticky top-0 z-20 flex items-center gap-3 border-b px-4 py-2.5 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-mobile-drawer"
          className="app-control flex size-11 shrink-0 items-center justify-center text-[var(--lt-text-primary)]"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <HexAvatar size={32} clipId="mobile-hex-avatar" priority />
          <span className="linktree-name-gradient truncate text-[15px] font-extrabold tracking-[-0.2px]">
            Fadd Graphics
          </span>
        </div>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          id="admin-mobile-drawer"
          side="left"
          showCloseButton={false}
          className="w-[280px] max-w-[85vw] gap-0 border-r border-[var(--lt-border-subtle)] bg-[var(--lt-bg-primary)]/95 p-4 shadow-[var(--lt-shadow-popover)] backdrop-blur-xl sm:max-w-[280px]"
        >
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Navigation links and account actions
          </SheetDescription>

          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <div className="flex min-w-0 items-center gap-3">
              <HexAvatar size={40} clipId="drawer-hex-avatar" />
              <div className="min-w-0">
                <p className="linktree-name-gradient truncate text-[15px] font-extrabold tracking-[-0.2px]">
                  Fadd Graphics
                </p>
                <p
                  className="truncate text-[12px] text-[var(--lt-text-secondary)]"
                  title={email}
                >
                  {email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="app-control flex size-11 shrink-0 items-center justify-center text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <Separator className="my-4 bg-[var(--lt-border-subtle)]" />
          <AdminSidebarNav onNavigate={() => setOpen(false)} />
          {footer}
        </SheetContent>
      </Sheet>
    </>
  );
}
