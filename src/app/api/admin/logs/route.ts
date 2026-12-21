import { NextResponse, type NextRequest } from "next/server";
import { getClickLogs } from "@/features/analytics/queries";
import { getAdminContext } from "@/lib/auth/admin";

export async function GET(request: NextRequest) {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Akses admin tidak diizinkan." }, { status: 401 });
  }

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? "1000");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 2000) : 1000;

  try {
    const logs = await getClickLogs(limit);
    return NextResponse.json({ success: true, data: logs });
  } catch {
    return NextResponse.json({ success: false, message: "Gagal memuat log klik." }, { status: 500 });
  }
}
