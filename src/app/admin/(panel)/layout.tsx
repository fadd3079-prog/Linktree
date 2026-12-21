import Image from "next/image";
import { LogOut } from "lucide-react";
import { AdminMobileNav, AdminSidebarNav } from "@/components/admin/admin-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { logout } from "@/features/auth/actions";
import { requireAdmin } from "@/lib/auth/admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar p-4 text-sidebar-foreground md:flex">
        <div className="flex items-center gap-3 px-2 py-2">
          <Image
            src="/avatar.png"
            alt="Fadd Graphics"
            width={40}
            height={40}
            className="size-10 rounded-xl border border-border object-cover"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold">Fadd Graphics</p>
            <p className="truncate text-xs text-muted-foreground" title={admin.email}>
              {admin.email}
            </p>
          </div>
        </div>
        <Separator className="my-4" />
        <AdminSidebarNav />
        <div className="mt-auto space-y-2">
          <div className="flex items-center justify-between px-2 text-sm text-muted-foreground">
            <span className="capitalize">{admin.role}</span>
            <ThemeToggle size={34} />
          </div>
          <form action={logout}>
            <Button type="submit" variant="outline" className="w-full justify-start">
              <LogOut className="size-4" aria-hidden="true" /> Keluar
            </Button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/90 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/avatar.png"
              alt=""
              width={28}
              height={28}
              className="size-7 rounded-lg object-cover"
            />
            <span className="truncate font-semibold">Admin Fadd Graphics</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle size={34} />
            <form action={logout}>
              <Button type="submit" variant="outline" size="icon" className="size-[34px]" aria-label="Keluar">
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
