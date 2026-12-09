import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { readPublicEnv } from "@/lib/env";

/**
 * Làm mới phiên đăng nhập Supabase trước mỗi lần tải trang (cookie).
 * Chưa cấu hình Supabase (bản preview Phase 1) → bỏ qua.
 * Kiểm tra quyền thật sự nằm ở RLS trong database, không ở đây.
 */
export async function proxy(request: NextRequest) {
  const env = readPublicEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Bỏ qua file tĩnh, icon, manifest và service worker
  matcher: ["/((?!_next/static|_next/image|icons/|serwist/|manifest.webmanifest|favicon.ico|~offline).*)"],
};
