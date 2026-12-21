"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkAdminAccess } from "@/features/auth/actions";
import { createClient } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});
type LoginValues = z.infer<typeof loginSchema>;

function safeNext(value: string | null) {
  if (!value) return "/admin";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/admin";
  }
  return value.startsWith("/admin") ? value : "/admin";
}

function getInitialError(code: string | null): string {
  if (code === "forbidden") return "Akses admin tidak diizinkan untuk akun ini.";
  if (code === "callback") return "Tautan verifikasi tidak valid atau sudah kedaluwarsa.";
  return "";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(() => getInitialError(searchParams.get("error")));
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onLogin(values: LoginValues) {
    setBusy(true);
    setErrorMsg("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword(values);
      if (error) {
        setErrorMsg("Email atau password salah.");
        toast.error("Email atau password salah.");
        return;
      }

      // Pastikan akun terdaftar di allowlist public.admin_users sebelum redirect.
      const access = await checkAdminAccess();
      if (!access.ok) {
        const msg = access.message ?? "Akses admin tidak diizinkan untuk akun ini.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      router.replace(safeNext(searchParams.get("next")));
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kendala saat masuk. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function onForgot() {
    setErrorMsg("");
    const email = form.getValues("email").trim();
    if (!z.string().email().safeParse(email).success) {
      form.setError("email", { message: "Isi email yang valid untuk reset password." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/admin/reset-password`,
      });
      toast.success("Jika email terdaftar, tautan reset password sudah dikirim.");
      setMode("login");
    } catch {
      toast.error("Permintaan reset password gagal dikirim.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">
          {mode === "login" ? "Masuk ke Admin" : "Reset Password"}
        </CardTitle>
        <CardDescription>
          {mode === "login"
            ? "Gunakan akun admin yang terdaftar di sistem."
            : "Kami akan mengirim tautan pemulihan ke email Anda."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {errorMsg ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMsg}
          </div>
        ) : null}
        <form onSubmit={form.handleSubmit(onLogin)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Alamat Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@domain.com"
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
            ) : null}
          </div>
          {mode === "login" ? (
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Password"
                {...form.register("password")}
              />
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              ) : null}
            </div>
          ) : null}
          {mode === "login" ? (
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Memproses..." : "Masuk ke Admin"}
            </Button>
          ) : (
            <Button type="button" className="w-full" disabled={busy} onClick={onForgot}>
              {busy ? "Mengirim..." : "Kirim Tautan Reset"}
            </Button>
          )}
          <button
            type="button"
            className="w-full cursor-pointer text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => {
              setErrorMsg("");
              setMode(mode === "login" ? "forgot" : "login");
            }}
          >
            {mode === "login" ? "Lupa password?" : "Kembali ke login"}
          </button>
        </form>
      </CardContent>
    </Card>
  );
}
