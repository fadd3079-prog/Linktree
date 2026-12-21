import { NextResponse } from "next/server";
import { getAllLinks } from "@/features/links/queries";
import { getAdminContext } from "@/lib/auth/admin";

export async function GET() {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Akses admin tidak diizinkan." }, { status: 401 });
  }

  try {
    const links = await getAllLinks();
    return NextResponse.json({ success: true, data: links });
  } catch {
    return NextResponse.json({ success: false, message: "Gagal memuat tautan." }, { status: 500 });
  }
}
