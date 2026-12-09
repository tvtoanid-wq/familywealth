import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { readPublicEnv } from "@/lib/env";

/** Supabase client cho Server Component / Route Handler / Server Action. */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies(); // gọi trước để trang luôn render động (theo người dùng)
  const env = readPublicEnv();
  if (!env) throw new Error("Chưa cấu hình Supabase (.env.local).");
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Component không ghi được cookie — proxy.ts đã làm mới phiên trước đó.
        }
      },
    },
  });
}
