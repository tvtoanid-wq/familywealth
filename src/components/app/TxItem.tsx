"use client";
import { useState, useTransition } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Trash2, Undo2 } from "lucide-react";
import { Money } from "./Privacy";
import type { LedgerTx } from "@/lib/core/ledger";

/** Bảng tên (dữ liệu thuần để truyền từ server sang client). */
export interface TxNames { accounts: Record<string, string>; categories: Record<string, string>; members?: Record<string, string> }
const acc = (n: TxNames, id?: string | null) => (id ? n.accounts[id] ?? "" : "");
const cat = (n: TxNames, k?: string | null) => (k ? n.categories[k] ?? "Chưa phân loại" : "Chưa phân loại");

/** Một dòng giao dịch: dấu +/−, biểu tượng và màu cùng báo loại (không dùng màu làm tín hiệu duy nhất). Chạm để xem chi tiết/xóa. */
export function TxRow({ t, names, onDelete, onEdit, canDelete = false, today }: {
  t: LedgerTx; names: TxNames; onDelete?: (id: string) => Promise<{ ok: boolean; error?: string }>; onEdit?: (id: string, p: { occurredOn: string; note: string }) => Promise<{ ok: boolean; error?: string }>; canDelete?: boolean; today?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(t.occurredOn);
  const [note, setNote] = useState(t.note ?? "");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const inflow = t.type === "INCOME" || t.type === "REFUND";
  const outflow = t.type === "EXPENSE";
  const Icon = inflow ? (t.type === "REFUND" ? Undo2 : ArrowDownLeft) : outflow ? ArrowUpRight : ArrowLeftRight;
  const title = t.type === "TRANSFER" ? "Chuyển khoản" : t.type === "REIMBURSEMENT" ? "Chi hộ" : t.type === "ADJUSTMENT" ? "Điều chỉnh số dư" : cat(names, t.categoryKey);
  const sub = t.type === "TRANSFER" || t.type === "REIMBURSEMENT" ? `${acc(names, t.fromAccountId)} → ${acc(names, t.toAccountId)}` : acc(names, t.fromAccountId || t.toAccountId);
  const tone = inflow ? "text-income" : outflow ? "text-expense" : "text-brand";
  const interactive = canDelete && !!onDelete && t.type !== "ADJUSTMENT";
  return (
    <li>
      <button type="button" onClick={() => interactive && setOpen((o) => !o)} aria-expanded={interactive ? open : undefined}
        className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full bg-bg ${tone}`}><Icon size={20} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}{t.eventId ? " · Sự kiện" : ""}</span>
          <span className="block truncate text-[13px] text-muted">{sub}{outflow && t.paidById && names.members?.[t.paidById] ? ` · ${names.members[t.paidById]} chi` : ""}{t.note ? ` · ${t.note}` : ""}</span>
        </span>
        <Money amount={inflow ? t.amount : outflow ? -t.amount : t.amount} signed={inflow || outflow} className={`shrink-0 font-semibold ${tone}`} />
      </button>
      {open && interactive && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2 text-sm">
          {editing ? (
            <span className="flex flex-1 flex-col gap-2">
              <input type="date" aria-label="Ngày" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="min-h-11 rounded-lg border border-border bg-card px-2" />
              <input aria-label="Ghi chú" placeholder="Ghi chú" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-11 rounded-lg border border-border bg-card px-2" />
              <span className="flex gap-2">
                <button type="button" disabled={pending} onClick={() => start(async () => { const r = await onEdit!(t.id, { occurredOn: date, note }); if (r.ok) setEditing(false); else setErr(r.error ?? "Không sửa được."); })} className="min-h-11 flex-1 rounded-lg bg-brand font-medium text-white disabled:opacity-50">{pending ? "Đang lưu…" : "Lưu"}</button>
                <button type="button" onClick={() => setEditing(false)} className="min-h-11 flex-1 rounded-lg border border-border">Hủy</button>
              </span>
            </span>
          ) : (<>
          <span className="text-muted">Ngày {t.occurredOn.split("-").reverse().join("/")}</span>
          {onEdit && <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-lg px-3 font-medium text-brand active:bg-card">Sửa ngày/ghi chú</button>}
          <button type="button" disabled={pending} aria-label="Xóa giao dịch"
            onClick={() => start(async () => { const r = await onDelete!(t.id); if (!r.ok) setErr(r.error ?? "Không xóa được."); })}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 font-medium text-expense active:bg-card disabled:opacity-50"><Trash2 size={18} aria-hidden />{pending ? "Đang xóa…" : "Xóa"}</button>
          </>)}
        </div>
      )}
      {err && <p className="mb-2 text-sm text-expense" role="alert">{err}</p>}
    </li>
  );
}
