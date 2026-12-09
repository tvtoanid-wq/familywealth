import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Đăng xuất: scope=local (máy này) | global (mọi thiết bị — khi mất điện thoại). Chỉ nhận POST. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const scope = form?.get("scope") === "global" ? "global" : "local";
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope });
  return NextResponse.redirect(new URL("/login?signed_out=1", request.url), { status: 303 });
}
