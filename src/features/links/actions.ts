"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { linkSchema, type LinkInput } from "./schema";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/links");
}

export async function createLink(input: LinkInput) {
  await assertAdmin();
  const values = linkSchema.parse(input);
  const supabase = createAdminClient();
  const { data: last } = await supabase
    .from("links")
    .select("order")
    .order("order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("links").insert({
    ...values,
    order: (last?.order ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  refresh();
}

export async function updateLink(id: string, input: LinkInput) {
  await assertAdmin();
  const linkId = z.string().uuid().parse(id);
  const values = linkSchema.parse(input);
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("links")
    .update({ ...values, updatedAt: new Date().toISOString() })
    .eq("_id", linkId);
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteLink(id: string) {
  await assertAdmin();
  const linkId = z.string().uuid().parse(id);
  const supabase = createAdminClient();
  const { error } = await supabase.from("links").delete().eq("_id", linkId);
  if (error) throw new Error(error.message);
  refresh();
}

export async function toggleLink(id: string, field: "on" | "featured", value: boolean) {
  await assertAdmin();
  const linkId = z.string().uuid().parse(id);
  const safeField = z.enum(["on", "featured"]).parse(field);
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("links")
    .update({ [safeField]: value, updatedAt: new Date().toISOString() })
    .eq("_id", linkId);
  if (error) throw new Error(error.message);
  refresh();
}

export async function reorderLinks(ids: string[]) {
  await assertAdmin();
  const ordered = z.array(z.string().uuid()).min(1).max(500).parse(ids);
  const supabase = createAdminClient();
  for (const [index, id] of ordered.entries()) {
    const { error } = await supabase
      .from("links")
      .update({ order: index + 1, updatedAt: new Date().toISOString() })
      .eq("_id", id);
    if (error) throw new Error(error.message);
  }
  refresh();
}
