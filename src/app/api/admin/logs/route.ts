import { NextResponse, type NextRequest } from "next/server";
import { getClickLogs, parseRangeParams } from "@/features/analytics/queries";
import { getAdminContext } from "@/lib/auth/admin";

export async function GET(request: NextRequest) {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const rawLimit = Number(sp.get("limit") ?? "1000");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 2000) : 1000;
  const { range, includeBots, customFrom, customTo } = parseRangeParams({
    range: sp.get("range") ?? "all",
    bots: sp.get("bots") ?? "1",
    from: sp.get("from"),
    to: sp.get("to"),
  });

  try {
    const logs = await getClickLogs(limit, { range, includeBots, customFrom, customTo });
    return NextResponse.json({ success: true, data: logs });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load click logs." }, { status: 500 });
  }
}
