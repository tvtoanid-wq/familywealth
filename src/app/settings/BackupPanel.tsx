"use client";
import { useState, useTransition } from "react";
import { Card, Button } from "@/components/ui";
import { restoreBackupAction, type RestoreResult } from "./backup-actions";
import { RESTORE_PHRASE } from "@/lib/export/backup";

export function BackupPanel() {
  const [json, setJson] = useState<string | null>(null);
  const [res, setRes] = useState<RestoreResult | null>(null);
  const [phrase, setPhrase] = useState("");
  const [pending, start] = useTransition();
  const btn = "inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 text-[15px] font-medium text-brand active:bg-bg";

  async function pick(f: File | undefined) {
    if (!f) return;
    const text = await f.text(); setJson(text); setRes(null); setPhrase("");
    start(async () => setRes(await restoreBackupAction(text, false, "")));
  }
  const p = res?.preview;
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Sao lưu &amp; khôi phục</h2>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted">Sao lưu gồm dữ liệu bạn được xem (Chung + Riêng của mình), không có mật khẩu hay PIN. Khôi phục chỉ thêm lại giao dịch còn thiếu, không ghi đè; dữ liệu Chung chỉ người quản lý khôi phục được.</p>
        <div className="flex gap-2">
          <a className={btn} href="/api/backup" download>Tải sao lưu</a>
          <a className={btn} href="/api/backup?m=mine" download>Chỉ phần của tôi</a>
        </div>
        <label className={`${btn} cursor-pointer`}>Chọn tệp để khôi phục
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {pending && <p className="text-sm text-muted" role="status">Đang xử lý…</p>}
        {p && (
          <div className="rounded-xl bg-bg p-3 text-sm" role="status">
            {p.errors.map((e) => <p key={e} className="text-expense">{e}</p>)}
            {p.counts.transactions > 0 || p.ok ? (
              <ul className="space-y-0.5">
                <li>Tài khoản: {p.counts.accounts} · Danh mục: {p.counts.categories} · Mục tiêu: {p.counts.goals} · Sự kiện: {p.counts.events}</li>
                <li>Giao dịch trong tệp: {p.counts.transactions}</li>
                <li><b>Sẽ thêm lại: {p.toRestore}</b> · đã có: {p.skippedExisting} · bỏ qua (không có quyền/ví không còn): {p.skippedUnknownAccount}</li>
              </ul>
            ) : null}
          </div>
        )}
        {p?.ok && p.toRestore > 0 && res?.restored === undefined && (
          <>
            <input aria-label="Gõ KHÔI PHỤC để xác nhận" placeholder={`Gõ ${RESTORE_PHRASE}`} value={phrase} onChange={(e) => setPhrase(e.target.value)} className="min-h-11 rounded-xl border border-border bg-card px-3 outline-none focus:border-brand" />
            <Button disabled={pending || phrase.trim() !== RESTORE_PHRASE} onClick={() => json && start(async () => setRes(await restoreBackupAction(json, true, phrase)))}>Khôi phục {p.toRestore} giao dịch</Button>
          </>
        )}
        {res?.error && <p className="text-sm text-expense" role="alert">{res.error}</p>}
        {res?.restored !== undefined && <p className="text-sm text-income" role="status">Đã khôi phục {res.restored} giao dịch. Tải lại trang để xem.</p>}
      </Card>
    </section>
  );
}
