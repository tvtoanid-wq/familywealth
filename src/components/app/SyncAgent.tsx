"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloudOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { flushQueue, readQueue } from "@/lib/offline-queue";
import type { SaveTxInput, TxResult } from "@/app/tx-actions";

/**
 * Đồng bộ nhiều máy: (1) nghe kênh Realtime của gia đình → làm mới dữ liệu; (2) dự phòng: làm mới khi mở lại/có mạng;
 * (3) gửi hàng đợi giao dịch offline. Hiện dải báo khi còn giao dịch chờ gửi.
 */
export function SyncAgent({ familyId, save }: { familyId: string; save: (i: SaveTxInput) => Promise<TxResult> }) {
  const router = useRouter();
  const [queued, setQueued] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);

  useEffect(() => {
    const refresh = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => router.refresh(), 400); };
    const flush = async () => {
      if (flushing.current || !navigator.onLine) { setQueued(readQueue(localStorage).length); return; }
      flushing.current = true;
      try {
        const r = await flushQueue<SaveTxInput>(localStorage, save);
        setQueued(r.left);
        if (r.sent > 0) router.refresh();
      } finally { flushing.current = false; }
    };
    const onVisible = () => { if (document.visibilityState === "visible") { void flush(); refresh(); } };
    const onOnline = () => { void flush(); refresh(); };
    const onQueue = () => setQueued(readQueue(localStorage).length);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("fw-queue", onQueue);
    void flush();

    let cleanup = () => {};
    try {
      const sb = createSupabaseBrowserClient();
      const channel = sb.channel(`family:${familyId}`, { config: { private: true } })
        .on("broadcast", { event: "change" }, refresh)
        .subscribe();
      cleanup = () => { void sb.removeChannel(channel); };
    } catch { /* chưa cấu hình: chỉ dùng cơ chế dự phòng */ }

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("fw-queue", onQueue);
      if (timer.current) clearTimeout(timer.current);
      cleanup();
    };
  }, [familyId, router, save]);

  if (!queued) return null;
  return (
    <div className="flex items-center justify-center gap-2 bg-warning/15 px-4 py-1.5 text-xs" role="status">
      <CloudOff size={14} aria-hidden />{queued} giao dịch đang chờ gửi — sẽ tự đồng bộ khi có mạng.
    </div>
  );
}
