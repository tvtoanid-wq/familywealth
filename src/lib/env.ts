import { z } from "zod";

/** Biến môi trường công khai (an toàn để lộ phía trình duyệt). KHÔNG đặt service_role key ở đây. */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url().refine((u) => u.startsWith("https://") || u.startsWith("http://localhost") || u.startsWith("http://127.0.0.1"), {
    message: "URL Supabase phải là https://...",
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20, "Thiếu khóa publishable/anon của Supabase"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Đọc & kiểm tra cấu hình Supabase. Trả về null nếu chưa cấu hình (vd bản preview chưa nối database). */
export function readPublicEnv(source: Record<string, string | undefined> = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
}): PublicEnv | null {
  if (!source.NEXT_PUBLIC_SUPABASE_URL && !source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const parsed = publicEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Cấu hình .env.local chưa đúng: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  }
  if (parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
    throw new Error("Đang dùng nhầm khóa bí mật (sb_secret_). Chỉ dùng khóa publishable ở phía client.");
  }
  return parsed.data;
}
