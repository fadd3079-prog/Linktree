"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const router = useRouter();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSubmit(values: Values) {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      toast.error("Failed to update password. Request a new link.");
      return;
    }
    toast.success("Password updated.");
    router.replace("/admin");
    router.refresh();
  }

  return (
    <div className="app-surface w-full p-6 sm:p-7">
      <h1 className="mb-6 text-center text-[18px] font-semibold tracking-[-0.25px] text-[var(--lt-text-primary)]">
        Set new password
      </h1>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">
            New password
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            className="h-11"
            {...form.register("password")}
          />
          {form.formState.errors.password ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.password.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">
            Confirm password
          </Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            className="h-11"
            {...form.register("confirm")}
          />
          {form.formState.errors.confirm ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.confirm.message}</p>
          ) : null}
        </div>
        <div className="pt-1">
          <button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="app-btn-accent flex h-11 w-full items-center justify-center text-[14px] font-semibold"
          >
            {form.formState.isSubmitting ? "Updating..." : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
}
