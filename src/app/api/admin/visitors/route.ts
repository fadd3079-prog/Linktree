import { NextResponse, type NextRequest } from "next/server";
import { getFilteredVisitorEvents, parseRangeParams } from "@/features/analytics/queries";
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
    bots: sp.get("bots"),
    from: sp.get("from"),
    to: sp.get("to"),
  });

  try {
    const { events, summary } = await getFilteredVisitorEvents({
      range,
      includeBots,
      customFrom,
      customTo,
      limit,
    });
    return NextResponse.json({ success: true, data: events, summary });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to load visitor activity." },
      { status: 500 },
    );
  }
}
