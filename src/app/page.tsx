import Image from "next/image";
import { APP_NAME } from "@/lib/app-config";

/** Màn tạm của Phase 1 — để kiểm tra cài app lên màn hình chính. Giao diện thật làm ở Phase 4a. */
export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 pt-safe pb-safe text-center">
      <Image src="/icons/icon-192.png" alt="" width={96} height={96} priority className="rounded-3xl" />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
        <p className="text-muted">Bản thử nghiệm nền tảng (Phase 1).</p>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-4 text-left text-[15px] leading-relaxed">
        <p className="font-medium">Thử cài lên màn hình chính:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li>iPhone (Safari): nút Chia sẻ → “Thêm vào MH chính”.</li>
          <li>Samsung (Chrome): menu ⋮ → “Thêm vào màn hình chính / Cài đặt ứng dụng”.</li>
        </ul>
      </div>
      <p className="money text-sm text-muted">Phiên bản {process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0"}</p>
    </main>
  );
}
