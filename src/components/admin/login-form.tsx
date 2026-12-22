"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkAdminAccess } from "@/features/auth/actions";
import { createClient } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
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
  if (code === "forbidden") return "This account does not have admin access.";
  if (code === "callback") return "Verification link is invalid or expired.";
  return "";
}

export function LoginForm() {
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
        setErrorMsg("Invalid email or password.");
        setBusy(false);
        return;
      }

      const access = await checkAdminAccess();
      if (!access.ok) {
        setErrorMsg("This account does not have admin access.");
        setBusy(false);
        return;
      }

      // Full navigation ensures fresh Supabase auth cookies reach the server without RSC cache races.
      window.location.assign(safeNext(searchParams.get("next")));
      return;
    } catch {
      setErrorMsg("Unable to sign in. Please try again.");
      setBusy(false);
    }
  }

  async function onForgot() {
    setErrorMsg("");
    const email = form.getValues("email").trim();
    if (!z.string().email().safeParse(email).success) {
      form.setError("email", { message: "Enter a valid email address." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/admin/reset-password`,
      });
      toast.success("Reset link sent");
      setMode("login");
    } catch {
      toast.error("Couldn't send reset link");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-surface w-full p-6 sm:p-7">
      <h2 className="mb-6 text-center text-[18px] font-semibold tracking-[-0.25px] text-[var(--lt-text-primary)]">
        {mode === "login" ? "Sign in" : "Reset password"}
      </h2>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-[var(--lt-radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit(onLogin)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@domain.com"
            className="h-11"
            {...form.register("email")}
          />
          {form.formState.errors.email ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        {mode === "login" ? (
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              className="h-11"
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-[12px] text-destructive">{form.formState.errors.password.message}</p>
            ) : null}
          </div>
        ) : null}

        <div className="pt-1">
          {mode === "login" ? (
            <button
              type="submit"
              disabled={busy}
              className="app-btn-accent flex h-11 w-full items-center justify-center text-[14px] font-semibold"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onForgot}
              className="app-btn-accent flex h-11 w-full items-center justify-center text-[14px] font-semibold"
            >
              {busy ? "Sending..." : "Send reset link"}
            </button>
          )}
        </div>

        <button
          type="button"
          className="flex min-h-[44px] w-full items-center justify-center text-[13px] text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
          onClick={() => {
            setErrorMsg("");
            setMode(mode === "login" ? "forgot" : "login");
          }}
        >
          {mode === "login" ? "Forgot password?" : "Back to sign in"}
        </button>
      </form>
    </div>
  );
}
