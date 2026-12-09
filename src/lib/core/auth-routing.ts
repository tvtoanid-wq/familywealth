/**
 * Quy tắc điều hướng theo trạng thái đăng nhập (thuần — không phụ thuộc Next/Supabase để test độc lập).
 */

/** Đường dẫn không cần đăng nhập. */
export const PUBLIC_PATHS = ["/login", "/auth/callback", "/auth/error", "/~offline"] as const;

export function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

/**
 * Chỉ chấp nhận đường dẫn nội bộ ("/..."), chống chuyển hướng mở (open redirect)
 * sang trang ngoài như "//evil.com" hay "https://evil.com".
 */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next) || next.includes("://")) return fallback;
  if (isPublicPath(next.split("?")[0])) return fallback;
  return next;
}

export type AppState =
  | { signedIn: false }
  | { signedIn: true; family: null }
  | { signedIn: true; family: { role: "ADMIN" | "MEMBER"; onboarded: boolean } };

/**
 * Trang người dùng nên ở, hoặc null nếu được ở lại trang hiện tại.
 * - Chưa đăng nhập → /login (trừ trang công khai)
 * - Chưa có gia đình → /onboarding
 * - Có gia đình nhưng chưa xong wizard → /onboarding/wizard (ADMIN) hoặc /onboarding/member
 */
export function redirectFor(state: AppState, path: string): string | null {
  const clean = path.split("?")[0];
  if (!state.signedIn) {
    if (isPublicPath(clean)) return null;
    return clean === "/" ? "/login" : `/login?next=${encodeURIComponent(path)}`;
  }
  if (clean === "/login") return "/";
  if (isPublicPath(clean)) return null;
  if (clean.startsWith("/settings")) return null; // luôn vào được Cài đặt (đăng xuất, rời gia đình)
  if (state.family === null) return clean === "/onboarding" ? null : "/onboarding";
  const wizard = state.family.role === "ADMIN" ? "/onboarding/wizard" : "/onboarding/member";
  if (!state.family.onboarded) return clean === wizard ? null : wizard;
  if (clean.startsWith("/onboarding")) return "/";
  return null;
}
