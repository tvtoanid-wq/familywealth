import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/core/auth-routing";

/**
 * Google → Supabase → quay về đây kèm ?code= (PKCE). Đổi code lấy phiên (cookie).
 * iPhone (app đã cài lên màn hình chính) có thể gọi trang này 2 lần — lần 2 đổi code sẽ lỗi
 * vì code đã dùng. Khi đó nếu đã có phiên thì vẫn coi là thành công (D-90).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  const { data } = await supabase.auth.getUser();
  if (data.user) return NextResponse.redirect(`${origin}${next}`);

  const reason = searchParams.get("error_description") ?? searchParams.get("error") ?? "exchange_failed";
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(reason.slice(0, 120))}`);
}
