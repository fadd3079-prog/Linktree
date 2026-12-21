import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { AdminMobileDrawer, AdminSidebarNav } from "@/components/admin/admin-nav";
import { HexAvatar } from "@/components/hex-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { logout } from "@/features/auth/actions";
import { requireAdmin } from "@/lib/auth/admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  const footerActions = (
    <div className="mt-auto pt-4">
      <Separator className="mb-3 bg-[var(--lt-border-subtle)]" />
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/"
          target="_blank"
          rel="noreferrer"
          title="View site"
          aria-label="View site"
          className="app-control inline-flex h-11 min-w-[100px] flex-1 items-center justify-center gap-2 px-3 text-[13px] font-medium whitespace-nowrap text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]"
        >
          <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
          <span>View site</span>
        </Link>
        <ThemeToggle
          showLabel
          className="h-11 min-w-[88px] flex-1 rounded-[var(--lt-radius-control)] border-[var(--lt-border-subtle)] bg-[var(--lt-surface-control)] px-3 text-[13px] font-medium text-[var(--lt-text-secondary)] shadow-none hover:scale-100 hover:border-[var(--lt-border-hover)] hover:bg-[var(--lt-surface-control-hover)] hover:text-[var(--lt-text-primary)]"
        />
        <form action={logout} className="min-w-[100px] flex-1">
          <button
            type="submit"
            title="Sign out"
            aria-label="Sign out"
            className="app-control inline-flex h-11 w-full items-center justify-center gap-2 px-3 text-[13px] font-medium whitespace-nowrap text-[var(--lt-text-secondary)] hover:text-destructive"
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="linktree-canvas admin-canvas flex min-h-screen">
      <aside className="app-chrome sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r p-4 md:flex">
        <div className="flex items-center gap-3 px-2 py-2">
          <HexAvatar size={42} clipId="sidebar-hex-avatar" priority />
          <div className="min-w-0">
            <p className="linktree-name-gradient truncate text-[15px] font-extrabold tracking-[-0.2px]">
              Fadd Graphics
            </p>
            <p
              className="truncate text-[12px] text-[var(--lt-text-secondary)]"
              title={admin.email}
            >
              {admin.email}
            </p>
          </div>
        </div>

        <Separator className="my-4 bg-[var(--lt-border-subtle)]" />
        <AdminSidebarNav />
        {footerActions}
      </aside>

      <div className="min-w-0 flex-1">
        <AdminMobileDrawer email={admin.email} footer={footerActions} />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
