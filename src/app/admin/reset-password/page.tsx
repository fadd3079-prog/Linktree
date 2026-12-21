import Link from "next/link";
import { ResetPasswordForm } from "@/components/admin/reset-password-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      {user ? (
        <ResetPasswordForm />
      ) : (
        <Card className="w-full max-w-sm text-center">
          <CardHeader>
            <CardTitle className="text-xl">Tautan Tidak Valid</CardTitle>
            <CardDescription>
              Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Minta tautan reset baru dari halaman login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/login" className={cn(buttonVariants(), "w-full")}>
              Kembali ke Login
            </Link>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
