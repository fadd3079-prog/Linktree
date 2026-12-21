"use server";

import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function checkAdminAccess(): Promise<{ ok: boolean; message?: string }> {
  const context = await getAdminContext();
  if (!context) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "Akses admin tidak diizinkan untuk akun ini.",
    };
  }
  return { ok: true };
}
