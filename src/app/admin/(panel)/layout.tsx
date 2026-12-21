import { LogOut } from "lucide-react";
import { AdminMobileNav, AdminSidebarNav } from "@/components/admin/admin-nav";
import { HexAvatar } from "@/components/hex-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { logout } from "@/features/auth/actions";
import { requireAdmin } from "@/lib/auth/admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="linktree-canvas flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] p-4 backdrop-blur-md md:flex">
        <div className="flex items-center gap-3 px-1.5 py-1.5">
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
        <Separator className="my-4 bg-[var(--lt-card-border)]" />
        <AdminSidebarNav />
        <div className="mt-auto space-y-2.5 pt-4">
          <div className="flex items-center justify-between px-1.5 text-[12px] font-medium text-[var(--lt-text-secondary)]">
            <span className="capitalize">{admin.role}</span>
            <ThemeToggle size={34} />
          </div>
          <form action={logout}>
            <Button
              type="submit"
              variant="outline"
              className="h-11 w-full justify-start rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-card)] text-[13.5px] font-medium hover:bg-[var(--lt-card-hover)]"
            >
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </Button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] px-4 py-2.5 backdrop-blur-md md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <HexAvatar size={32} clipId="mobile-hex-avatar" />
            <span className="linktree-name-gradient truncate text-[15px] font-extrabold">
              Fadd Graphics
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle size={36} />
            <form action={logout}>
              <Button
                type="submit"
                variant="outline"
                size="icon"
                className="size-9 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-card)]"
                aria-label="Sign out"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </header>
        <AdminMobileNav />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
