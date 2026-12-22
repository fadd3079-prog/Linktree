import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { HexAvatar } from "@/components/hex-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { getAdminContext } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const admin = await getAdminContext();
  if (admin) {
    redirect("/admin");
  }

  return (
    <main className="linktree-canvas login-canvas relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute top-5 right-5">
        <ThemeToggle size={34} />
      </div>

      <div className="flex w-full max-w-[380px] flex-col items-center gap-6">
        <div className="flex flex-col items-center text-center">
          <HexAvatar size={76} clipId="login-hex-avatar" priority />
          <h1 className="linktree-name-gradient mt-3 text-[22px] leading-tight font-extrabold tracking-[-0.4px]">
            Fadd Graphics
          </h1>
          <p className="mt-0.5 text-[13px] font-medium text-[var(--lt-text-secondary)]">
            Admin
          </p>
        </div>

        <Suspense
          fallback={
            <div className="app-surface flex h-[316px] w-full items-center justify-center">
              <Loader2 className="size-5 text-[var(--lt-text-secondary)] motion-safe:animate-spin" aria-hidden="true" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>

        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center px-3 text-[13px] font-medium text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
        >
          Back to site
        </Link>
      </div>
    </main>
  );
}
