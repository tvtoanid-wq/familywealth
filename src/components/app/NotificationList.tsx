"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Bell, CalendarClock, Info } from "lucide-react";
import { Card } from "@/components/ui";
import { readKeys, writeKeys } from "./notify-store";
import type { Reminder } from "@/lib/core/reminders";

const ICON = { alert: AlertTriangle, warn: CalendarClock, info: Info } as const;
const TONE = { alert: "text-expense", warn: "text-warning", info: "text-brand" } as const;

export function NotificationList({ items }: { items: Reminder[] }) {
  const [read, setRead] = useState<Set<string>>(new Set());
  // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi mount
  useEffect(() => { setRead(readKeys()); }, []);
  const mark = (keys: string[]) => { const n = new Set([...read, ...keys]); setRead(n); writeKeys(n); window.dispatchEvent(new Event("fw-notify")); };
  const unread = items.filter((x) => !read.has(x.key));
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold">Thông báo</h1>
        {unread.length > 0 && <button type="button" onClick={() => mark(items.map((x) => x.key))} className="min-h-11 px-2 text-sm font-medium text-brand">Đánh dấu đã đọc hết</button>}</div>
      {items.length === 0 && <Card className="text-center"><Bell className="mx-auto text-muted" aria-hidden /><p className="mt-2 font-medium">Không có gì cần nhắc</p><p className="mt-1 text-sm text-muted">Hóa đơn, nợ, thẻ, sổ tiết kiệm đến hạn và nhắc chốt sổ sẽ hiện ở đây.</p></Card>}
      {items.map((x) => {
        const Icon = ICON[x.severity];
        return (
          <Link key={x.key} href={x.link} onClick={() => mark([x.key])} className="block">
            <Card className={`flex gap-3 ${read.has(x.key) ? "opacity-60" : ""}`}>
              <Icon size={22} className={`mt-0.5 shrink-0 ${TONE[x.severity]}`} aria-hidden />
              <span className="min-w-0"><span className="block font-medium">{x.title}{!read.has(x.key) && <span className="ml-2 inline-block size-2 rounded-full bg-expense align-middle" aria-label="Chưa đọc" />}</span>
                <span className="block text-sm text-muted">{x.body}</span></span>
            </Card>
          </Link>
        );
      })}
      <p className="text-center text-xs text-muted">Thông báo đẩy ra màn hình khóa chưa bật (cần thiết lập thêm).</p>
    </>
  );
}
