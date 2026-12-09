"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, Button } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import type { ClosingSnapshot } from "@/lib/core/snapshot";
import { closeMonthAction, reopenMonthAction } from "./actions";

const STEPS = [
  { k: "reconcile", t: "Đối soát từng ví/tài khoản", d: "So số dư trong app với app ngân hàng / tiền mặt thực tế. Lệch thì ghi điều chỉnh ở Tài sản.", href: "/tai-san" },
  { k: "prices", t: "Cập nhật giá vàng, ngoại tệ, chứng khoán", d: "Để tài sản ròng cuối tháng đúng giá thị trường.", href: "/tai-san" },
  { k: "refunds", t: "Xử lý khoản “chờ hoàn tiền” quá 30 ngày", d: "Khoản chi hộ chưa thu về: nhắc người nợ hoặc ghi nhận không thu hồi.", href: "/tai-san?tab=cong-no" },
] as const;
const label = (m: string) => `tháng ${m.slice(5)}/${m.slice(0, 4)}`;

export function ChotSoClient({ scope, month, snapshot, closedList, canAct, isAdmin }: {
  scope: "SHARED" | "PRIVATE"; month: string | null; snapshot: ClosingSnapshot | null; closedList: string[]; canAct: boolean; isAdmin: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = STEPS.every((s) => done[s.k]);
  const tab = (on: boolean) => `min-h-9 rounded-full border px-3 text-sm ${on ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted"}`;
  return (
    <>
      <h1 className="text-xl font-semibold">Chốt sổ cuối tháng</h1>
      <div role="group" aria-label="Phần dữ liệu" className="flex gap-2">
        <Link href="/chot-so" className={tab(scope === "SHARED")} aria-current={scope === "SHARED" ? "page" : undefined}>Phần Chung</Link>
        <Link href="/chot-so?scope=private" className={tab(scope === "PRIVATE")} aria-current={scope === "PRIVATE" ? "page" : undefined}>Phần Riêng của tôi</Link>
      </div>
      {!month && <Card className="text-center"><p className="font-medium">Đã chốt hết các tháng đã qua</p><p className="mt-1 text-sm text-muted">Tháng đang chạy sẽ chốt được khi kết thúc.</p></Card>}
      {month && snapshot && (
        <>
          <Card>
            <h2 className="font-semibold">Tóm tắt {label(month)}</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-muted">Thu</dt><dd><Money amount={snapshot.income} className="font-semibold text-income" /></dd></div>
              <div><dt className="text-muted">Chi</dt><dd><Money amount={snapshot.expense} className="font-semibold text-expense" /></dd></div>
              <div><dt className="text-muted">Tài sản</dt><dd><Money amount={snapshot.total_assets} className="font-semibold" /></dd></div>
              <div><dt className="text-muted">Nợ</dt><dd><Money amount={snapshot.total_liabilities} className="font-semibold" /></dd></div>
              <div className="col-span-2"><dt className="text-muted">Tài sản ròng cuối tháng</dt><dd><Money amount={snapshot.net_worth} className="text-xl font-semibold" /></dd></div>
            </dl>
            <p className="mt-2 text-xs text-muted">Giá tài sản lấy theo ngày {snapshot.prices_as_of.split("-").reverse().join("/")}.</p>
          </Card>
          {STEPS.map((s, i) => (
            <Card key={s.k}>
              <p className="font-medium">{i + 1}. {s.t}</p><p className="mt-1 text-sm text-muted">{s.d}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <Link href={s.href} className="inline-flex min-h-11 items-center text-sm font-medium text-brand">Mở màn hình</Link>
                <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" className="size-5" checked={!!done[s.k]} onChange={(e) => setDone((d) => ({ ...d, [s.k]: e.target.checked }))} />Xong</label>
              </div>
            </Card>
          ))}
          <Card>
            <p className="font-medium">4. Xem tóm tắt ở trên · 5. Bấm Chốt sổ</p>
            <p className="mt-1 text-sm text-muted">Sau khi chốt, giao dịch {scope === "SHARED" ? "ví Chung" : "ví Riêng của bạn"} trong {label(month)} bị khóa. Chỉ người quản lý mở lại được phần Chung.</p>
            {!canAct && <p className="mt-2 text-sm text-warning">Chỉ người quản lý chốt phần Chung.</p>}
            <Button className="mt-3 w-full" disabled={!ready || !canAct || pending}
              onClick={() => start(async () => { const r = await closeMonthAction({ month, scope, checklist: done }); if (r.ok) { setMsg(`Đã chốt sổ ${label(month)}.`); setDone({}); router.refresh(); } else setMsg(r.error); })}>
              {pending ? "Đang chốt…" : `Chốt sổ ${label(month)}`}
            </Button>
            {!ready && <p className="mt-2 text-xs text-muted">Tick “Xong” cả 3 việc trên để chốt.</p>}
          </Card>
        </>
      )}
      {msg && <p className="text-center text-sm" role="status">{msg}</p>}
      {closedList.length > 0 && (
        <section><h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Đã chốt</h2>
          <Card className="mt-1 py-1"><ul className="divide-y divide-border">{closedList.map((c) => (
            <li key={c} className="flex min-h-12 items-center justify-between"><span>{label(c)}</span>
              {(scope === "PRIVATE" || isAdmin) && <button type="button" disabled={pending} onClick={() => start(async () => { const r = await reopenMonthAction({ month: c, scope }); setMsg(r.ok ? `Đã mở lại sổ ${label(c)}.` : r.error); if (r.ok) router.refresh(); })} className="min-h-11 px-3 text-sm font-medium text-expense">Mở lại</button>}
            </li>))}</ul></Card></section>
      )}
    </>
  );
}
