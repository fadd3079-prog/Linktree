import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? "1000");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 2000) : 1000;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("visitor_events")
    .select(
      "id,session_id,created_at,event_type,path,link_title,source,source_domain,utm_source,utm_medium,utm_campaign,device,browser,os,ip,is_bot",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ success: false, message: "Failed to load visitor activity." }, { status: 500 });
  }
  return NextResponse.json({ success: true, data: data ?? [] });
}
