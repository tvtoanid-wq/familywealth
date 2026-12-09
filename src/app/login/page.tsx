import Image from "next/image";
import type { Metadata } from "next";
import { APP_NAME } from "@/lib/app-config";
import { guardPage } from "@/lib/session";
import { safeNextPath } from "@/lib/core/auth-routing";
import { GoogleButton } from "./GoogleButton";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await guardPage("/login");
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null);
  const error = typeof sp.error === "string" ? sp.error : null;
  const signedOut = sp.signed_out === "1";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-6 px-6 pt-safe pb-safe text-center">
      <Image src="/icons/icon-192.png" alt="" width={88} height={88} priority className="rounded-3xl" />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
        <p className="text-muted">Thu chi, ngân sách và tài sản của cả nhà ở một nơi.</p>
      </div>
      {error && (
        <p className="w-full rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense" role="alert">
          Đăng nhập chưa thành công, vui lòng thử lại.
        </p>
      )}
      {signedOut && !error && <p className="text-sm text-muted">Bạn đã đăng xuất.</p>}
      <GoogleButton next={next} />
      <p className="text-xs text-muted">🔒 Dữ liệu chỉ gia đình bạn xem được.</p>
    </main>
  );
}
