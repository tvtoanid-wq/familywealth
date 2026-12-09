import { NextResponse, type NextRequest } from "next/server";
import { getAppData } from "@/lib/data/app-data";
import { buildBackup } from "@/lib/export/backup";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let ctx;
  try { ctx = await getAppData(); } catch { return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }); }
  const mode = req.nextUrl.searchParams.get("m") === "mine" ? "MINE" : "FAMILY";
  const b = buildBackup(ctx.data, { familyName: ctx.m.familyName, mode, now: new Date().toISOString() });
  return new NextResponse(JSON.stringify(b, null, 1), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${ctx.data.today.replaceAll("-", "")}_FamilyWealth_backup.json"`, "Cache-Control": "no-store" },
  });
}
