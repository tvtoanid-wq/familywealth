"use client";
import { useState, useTransition } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Trash2, Undo2 } from "lucide-react";
import { Money } from "./Privacy";
import type { LedgerTx } from "@/lib/core/ledger";

/** Bảng tên (dữ liệu thuần để truyền từ server sang client). */
export interface TxNames { accounts: Record<string, string>; categories: Record<string, string> }
const acc = (n: TxNames, id?: string | null) => (id ? n.accounts[id] ?? "" : "");
const cat = (n: TxNames, k?: string | null) => (k ? n.categories[k] ?? "Chưa phân loại" : "Chưa phân loại");

/** Một dòng giao dịch: dấu +/−, biểu tượng và màu cùng báo loại (không dùng màu làm tín hiệu duy nhất). Chạm để xem chi tiết/xóa. */
export function TxRow({ t, names, onDelete, canDelete = false }: {
  t: LedgerTx; names: TxNames; onDelete?: (id: string) => Promise<{ ok: boolean; error?: string }>; canDelete?: boolean;
}) {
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
          <span className="block truncate text-[13px] text-muted">{sub}{t.note ? ` · ${t.note}` : ""}</span>
        </span>
        <Money amount={inflow ? t.amount : outflow ? -t.amount : t.amount} signed={inflow || outflow} className={`shrink-0 font-semibold ${tone}`} />
      </button>
      {open && interactive && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2 text-sm">
          <span className="text-muted">Ngày {t.occurredOn.split("-").reverse().join("/")}</span>
          <button type="button" disabled={pending} aria-label="Xóa giao dịch"
            onClick={() => start(async () => { const r = await onDelete!(t.id); if (!r.ok) setErr(r.error ?? "Không xóa được."); })}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 font-medium text-expense active:bg-card disabled:opacity-50"><Trash2 size={18} aria-hidden />{pending ? "Đang xóa…" : "Xóa"}</button>
        </div>
      )}
      {err && <p className="mb-2 text-sm text-expense" role="alert">{err}</p>}
    </li>
  );
}
