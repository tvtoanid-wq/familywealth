import { readPublicEnv } from "@/lib/env";
import { guardPage } from "@/lib/session";
import { Shell } from "@/components/app/Shell";
import { DEMO_TODAY, quickAddAccounts } from "@/lib/mock/demo";

export const metadata = { title: "Bản mẫu giao diện" };

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  // Chưa cấu hình đăng nhập (môi trường thử) → vẫn xem được dữ liệu giả; có cấu hình thì bắt buộc đăng nhập
  const s = readPublicEnv() ? await guardPage("/preview") : null;
  const m = s?.membership;
  return (
    <Shell name={m?.displayName ?? "Bạn"} avatar={m?.avatarUrl || s?.avatarUrl || null} today={DEMO_TODAY} accounts={quickAddAccounts()} base="/preview" demo>
      {children}
    </Shell>
  );
}
