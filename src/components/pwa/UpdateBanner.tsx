"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useSerwist } from "@serwist/turbopack/react";

/** Hiện "Có bản cập nhật — Tải lại" khi service worker mới đang chờ (PLAN 7.6). */
export function UpdateBanner() {
  const { serwist } = useSerwist();
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!serwist) return;
    const onWaiting = () => setWaiting(true);
    const onControlling = () => window.location.reload();
    serwist.addEventListener("waiting", onWaiting);
    serwist.addEventListener("controlling", onControlling);
    return () => {
      serwist.removeEventListener("waiting", onWaiting);
      serwist.removeEventListener("controlling", onControlling);
    };
  }, [serwist]);

  if (!waiting) return null;

  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 pt-safe">
      <div className="mx-3 mt-2 flex items-center justify-between gap-3 rounded-2xl bg-brand px-4 py-3 text-white shadow-lg">
        <span className="text-[15px]">Có bản cập nhật mới</span>
        <button
          type="button"
          onClick={() => serwist?.messageSkipWaiting()}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-white/15 px-4 font-medium"
        >
          <RefreshCw aria-hidden className="size-4" /> Tải lại
        </button>
      </div>
    </div>
  );
}
