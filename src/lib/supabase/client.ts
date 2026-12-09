"use client";

import { createBrowserClient } from "@supabase/ssr";
import { readPublicEnv } from "@/lib/env";

/** Supabase client cho Client Component (phiên đăng nhập lưu trong cookie). */
export function createSupabaseBrowserClient() {
  const env = readPublicEnv();
  if (!env) throw new Error("Chưa cấu hình Supabase (.env.local).");
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
