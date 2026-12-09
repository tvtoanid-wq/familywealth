import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { readPublicEnv } from "@/lib/env";
import { isPublicPath } from "@/lib/core/auth-routing";

/**
 * Làm mới phiên đăng nhập Supabase (cookie) trước mỗi lần tải trang và
 * đưa người chưa đăng nhập về /login. Điều hướng theo gia đình/wizard nằm ở từng trang (guardPage).
 * Kiểm tra quyền dữ liệu thật sự nằm ở RLS trong database.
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
  const { data } = await supabase.auth.getClaims();

  const path = request.nextUrl.pathname;
  if (!data?.claims && !isPublicPath(path) && request.method === "GET") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  return response;
}

export const config = {
  // Bỏ qua file tĩnh, icon, manifest và service worker
  matcher: ["/((?!_next/static|_next/image|icons/|serwist/|manifest.webmanifest|favicon.ico|~offline).*)"],
};
