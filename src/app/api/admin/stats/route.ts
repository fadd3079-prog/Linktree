import { NextResponse, type NextRequest } from "next/server";
import { getDashboardStats, isValidIsoDate, type RangeKey } from "@/features/analytics/queries";
import { getAdminContext } from "@/lib/auth/admin";

const ALLOWED_RANGES: RangeKey[] = ["today", "7d", "30d", "90d", "all", "custom"];

export async function GET(request: NextRequest) {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Akses admin tidak diizinkan." }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const rawRange = sp.get("range") as RangeKey | null;
  const range: RangeKey = rawRange && ALLOWED_RANGES.includes(rawRange) ? rawRange : "30d";
  const includeBots = sp.get("bots") === "1";
  const from = sp.get("from") ?? undefined;
  const to = sp.get("to") ?? undefined;

  if (range === "custom" && (!isValidIsoDate(from) || !isValidIsoDate(to))) {
    return NextResponse.json(
      { success: false, message: "Rentang tanggal kustom tidak valid." },
      { status: 400 },
    );
  }

  try {
    const data = await getDashboardStats(range, includeBots, from, to);
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ success: false, message: "Gagal memuat statistik." }, { status: 500 });
  }
}
