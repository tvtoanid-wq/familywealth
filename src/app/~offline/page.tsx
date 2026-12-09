import { WifiOff } from "lucide-react";

export const metadata = { title: "Đang offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <WifiOff aria-hidden className="size-12 text-muted" />
      <h1 className="text-xl font-semibold">Đang không có mạng</h1>
      <p className="max-w-xs text-muted">
        Trang này chưa được lưu sẵn trên máy. Khi có mạng lại, hãy mở lại ứng dụng.
      </p>
    </main>
  );
}
