import Link from "next/link";
import { ResetPasswordForm } from "@/components/admin/reset-password-form";
import { HexAvatar } from "@/components/hex-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="linktree-canvas login-canvas relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute top-5 right-5">
        <ThemeToggle size={34} />
      </div>
      <div className="flex w-full max-w-[380px] flex-col items-center gap-6">
        <HexAvatar size={68} clipId="reset-hex-avatar" priority />
        {user ? (
          <ResetPasswordForm />
        ) : (
          <div className="app-surface w-full p-6 text-center">
            <h1 className="text-[17px] font-semibold text-[var(--lt-text-primary)]">
              Link expired
            </h1>
            <p className="mt-1.5 text-[13px] text-[var(--lt-text-secondary)]">
              Request a new reset link to continue.
            </p>
            <Link
              href="/admin/login"
              className="app-btn-accent mt-5 flex h-11 w-full items-center justify-center text-[14px] font-semibold"
            >
              Back to sign in
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
