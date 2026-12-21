import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminContext } from "@/lib/auth/admin";

export default async function LoginPage() {
  // Redirect hanya jika session Supabase Auth valid DAN user ada di allowlist public.admin_users.
  const admin = await getAdminContext();
  if (admin) {
    redirect("/admin");
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/avatar.png"
            alt="Fadd Graphics"
            width={68}
            height={68}
            priority
            className="size-[68px] rounded-2xl border border-border object-cover shadow-sm"
          />
          <div>
            <p className="text-lg font-bold tracking-tight">Fadd Graphics</p>
            <p className="text-xs text-muted-foreground">Panel Administrasi</p>
          </div>
        </div>
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
          <LoginForm />
        </Suspense>
        <Link
          href="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Kembali ke halaman publik
        </Link>
      </div>
    </main>
  );
}
