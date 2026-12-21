import "server-only";
import { createPublicClient, createAdminClient } from "@/lib/supabase/admin";
import type { LinkRow } from "@/lib/types";

const COLUMNS =
  "_id,title,subtitle,badge,url,type,icon,featured,on,order,clicks,totalClicks,createdAt,updatedAt";

export async function getPublicLinks(): Promise<LinkRow[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("links")
    .select(COLUMNS)
    .eq("on", true)
    .order("order", { ascending: true });
  if (error) throw new Error(`Could not load links: ${error.message}`);
  return (data ?? []) as LinkRow[];
}

export async function getAllLinks(): Promise<LinkRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("links")
    .select(COLUMNS)
    .order("order", { ascending: true });
  if (error) throw new Error(`Could not load links: ${error.message}`);
  return (data ?? []) as LinkRow[];
}
