import { NextResponse, type NextRequest } from "next/server";
import { getAppData } from "@/lib/data/app-data";
import { buildWorkbook, exportFileName } from "@/lib/export/excel";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Xuất Excel theo chế độ xem (?m=mine). Dữ liệu đã qua RLS: chỉ gồm phần người xuất được phép xem. */
export async function GET(req: NextRequest) {
  let ctx;
  try { ctx = await getAppData(); } catch { return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }); }
  const { m, data } = ctx;
  const mode = req.nextUrl.searchParams.get("m") === "mine" ? "MINE" : "FAMILY";
  const sb = await createSupabaseServerClient();
  const { data: mem } = await sb.from("family_members").select("user_id, display_name").eq("family_id", m.familyId);
  const memberNames = Object.fromEntries((mem ?? []).map((r) => [String(r.user_id), String(r.display_name)]));
  const wb = buildWorkbook(data.viewFor(mode), { familyName: m.familyName, mode, today: data.today, names: data.names, viewerName: m.displayName, memberNames });
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${exportFileName(data.today, m.familyName)}"`,
      "Cache-Control": "no-store",
    },
  });
}
