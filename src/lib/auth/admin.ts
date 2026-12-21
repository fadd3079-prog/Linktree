import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AdminContext = {
  userId: string;
  email: string;
  role: string;
  displayName: string;
};

/** Helper redirect aman: hanya izinkan path internal yang dimulai '/'. */
export function safeInternalPath(value: string | null | undefined, fallback = "/admin"): string {
  if (!value || typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

/** Verifikasi user Supabase Auth + allowlist public.admin_users (fail-closed). */
export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const admin = createAdminClient();
  const { data, error: allowlistError } = await admin
    .from("admin_users")
    .select("user_id,email,role,display_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (allowlistError || !data) return null;

  return {
    userId: user.id,
    email: user.email ?? data.email,
    role: data.role,
    displayName: data.display_name || "Admin",
  };
}

export async function requireAdmin(nextPath = "/admin"): Promise<AdminContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/admin/login?next=${encodeURIComponent(safeInternalPath(nextPath))}`);
  }
  const context = await getAdminContext();
  if (!context) {
    redirect("/admin/login?error=forbidden");
  }
  return context;
}

/** Untuk server action/API: lempar error generik bila bukan admin. */
export async function assertAdmin(): Promise<AdminContext> {
  const context = await getAdminContext();
  if (!context) throw new Error("Akses admin tidak diizinkan.");
  return context;
}
