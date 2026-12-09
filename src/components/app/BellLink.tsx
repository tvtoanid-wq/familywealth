"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { readKeys } from "./notify-store";

/** Chuông thông báo + số chưa đọc (trạng thái đã đọc lưu trên từng máy). */
export function BellLink({ keys }: { keys: string[] }) {
  const [read, setRead] = useState<Set<string> | null>(null);
  useEffect(() => {
    const sync = () => setRead(readKeys());
    sync();
    window.addEventListener("fw-notify", sync);
    return () => window.removeEventListener("fw-notify", sync);
  }, []);
  const n = read ? keys.filter((k) => !read.has(k)).length : 0;
  return (
    <Link href="/thong-bao" aria-label={n ? `Thông báo, ${n} chưa đọc` : "Thông báo"} className="relative grid size-11 place-items-center rounded-full text-muted active:bg-card">
      <Bell size={22} />
      {n > 0 && <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-expense px-1 text-[11px] font-semibold leading-5 text-white" aria-hidden>{n > 9 ? "9+" : n}</span>}
    </Link>
  );
}
