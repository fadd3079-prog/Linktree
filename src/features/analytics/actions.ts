"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";

/** Clear Next.js cache for all admin views so Reload always serves fresh live data. */
export async function revalidateAdminViews() {
  await assertAdmin();
  revalidatePath("/admin");
  revalidatePath("/admin/links");
  revalidatePath("/admin/visitors");
  revalidatePath("/admin/logs");
}
