"use client";
import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, ChartPie, House, Plus, ReceiptText, Wallet } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { PrivacyProvider, PrivacyToggle } from "./Privacy";
import { lunarLabel } from "@/lib/core/lunar";
import { BellLink } from "./BellLink";
import { PinGate } from "./PinGate";
import { SyncAgent } from "./SyncAgent";
import { QuickAddSheet, type QuickAddHandlers } from "./QuickAddSheet";
import type { QuickAddAccount } from "@/lib/core/quickadd/parser";

const TABS = [
  { path: "", label: "Tổng quan", icon: House },
  { path: "/thu-chi", label: "Thu chi", icon: ReceiptText },
  null,
  { path: "/tai-san", label: "Tài sản", icon: Wallet },
  { path: "/ngan-sach", label: "Ngân sách", icon: ChartPie },
] as const;

const WD = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const weekday = (ymd: string) => { const [y, m, d] = ymd.split("-").map(Number); return WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; };

function ModeSwitch() {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const mine = sp.get("m") === "mine";
  const go = (m: boolean) => { const q = new URLSearchParams(sp); if (m) q.set("m", "mine"); else q.delete("m"); router.replace(`${path}${q.size ? `?${q}` : ""}`); };
  const cls = (on: boolean) => `min-h-9 rounded-full px-3 text-sm font-medium ${on ? "bg-brand text-white" : "text-muted"}`;
  return (
    <div role="group" aria-label="Chế độ xem" className="flex rounded-full border border-border bg-card p-0.5">
      <button type="button" aria-pressed={!mine} className={cls(!mine)} onClick={() => go(false)}>Gia đình</button>
      <button type="button" aria-pressed={mine} className={cls(mine)} onClick={() => go(true)}>Của tôi</button>
    </div>
  );
}

function Tabs({ base }: { base: string }) {
  const path = usePathname(), sp = useSearchParams();
  const m = sp.get("m") === "mine" ? "?m=mine" : "";
  return (
    <>
      {TABS.map((t, i) => t === null ? <span key={i} className="w-16" aria-hidden /> : (
        <Link key={t.path} href={`${base + t.path || "/"}${m}`} aria-current={path === (base + t.path || "/") ? "page" : undefined}
          className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${path === (base + t.path || "/") ? "text-brand" : "text-muted"}`}>
          <t.icon size={22} />{t.label}
        </Link>
      ))}
    </>
  );
}

export function Shell(p: { children: ReactNode; name: string; avatar: string | null; today: string; accounts: QuickAddAccount[]; base: string; demo: boolean; familyId?: string; reminderKeys?: string[]; quickAdd?: QuickAddHandlers }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const handlers = p.quickAdd ? { ...p.quickAdd, onSaved: () => router.refresh() } : undefined;
  const body = (
    <PrivacyProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-1 border-b border-border bg-bg/95 px-3 pt-safe backdrop-blur">
          <div className="flex min-h-14 items-center"><Suspense fallback={null}><ModeSwitch /></Suspense></div>
          <div className="flex items-center">
            <PrivacyToggle />
            {p.demo ? <button type="button" aria-label="Thông báo" className="grid size-11 place-items-center rounded-full text-muted active:bg-card"><Bell size={22} /></button> : <BellLink keys={p.reminderKeys ?? []} />}
            <Link href="/settings" aria-label="Cài đặt" className="grid size-11 place-items-center"><Avatar name={p.name} src={p.avatar} size={32} /></Link>
          </div>
        </header>
        <p className="px-4 pt-2 text-center text-xs text-muted">{weekday(p.today)}, {p.today.split("-").reverse().join("/")} · Âm lịch {lunarLabel(p.today)}</p>
        {p.familyId && p.quickAdd && <SyncAgent familyId={p.familyId} save={p.quickAdd.save} />}
        {p.demo && <div className="bg-warning/15 px-4 py-1.5 text-center text-xs text-fg" role="note">Đang xem bản mẫu với dữ liệu giả — chưa phải số liệu thật của gia đình.</div>}
        <main className="flex flex-1 flex-col gap-4 px-4 pb-28 pt-4">{p.children}</main>
        <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-safe backdrop-blur">
          <div className="relative mx-auto flex max-w-md items-stretch">
            <Suspense fallback={null}><Tabs base={p.base} /></Suspense>
            <button type="button" onClick={() => setOpen(true)} aria-label="Thêm giao dịch"
              className="absolute left-1/2 -top-6 grid size-14 -translate-x-1/2 place-items-center rounded-full bg-brand text-white shadow-lg active:opacity-90"><Plus size={28} /></button>
          </div>
        </nav>
        {open && <QuickAddSheet onClose={() => setOpen(false)} today={p.today} accounts={p.accounts} handlers={handlers} />}
      </div>
    </PrivacyProvider>
  );
  return p.demo ? body : <PinGate>{body}</PinGate>;
}
