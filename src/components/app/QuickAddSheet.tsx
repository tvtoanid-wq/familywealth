"use client";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { parseQuickAdd, type QuickAddAccount } from "@/lib/core/quickadd/parser";
import { formatVnd } from "@/lib/core/money";
import { Button } from "@/components/ui";

const KIND: Record<string, string> = { INCOME: "Thu nhập", EXPENSE: "Chi tiêu", TRANSFER: "Chuyển khoản", REIMBURSEMENT: "Chi hộ (phải thu)", REFUND: "Hoàn tiền" };
const EXAMPLES = ["đi chợ 250k", "điện nước 1tr25", "hôm qua ăn phở 50k", "lương tháng 12 25tr", "chuyển vcb sang momo 2tr"];

export function QuickAddSheet({ onClose, today, accounts }: { onClose: () => void; today: string; accounts: QuickAddAccount[] }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const r = useMemo(() => (text.trim() ? parseQuickAdd(text, { today, accounts }) : null), [text, today, accounts]);
  const accName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? null;

  const rows: [string, string][] = r ? [
    ["Loại", KIND[r.kind]],
    ["Số tiền", r.amount === null ? "Chưa nhập" : formatVnd(r.amount)],
    ["Danh mục", r.categoryName ?? "Chưa chọn"],
    ["Ngày", r.date.split("-").reverse().join("/")],
    ...(r.kind === "TRANSFER" ? [["Từ → Đến", `${accName(r.fromAccountId) ?? "?"} → ${accName(r.toAccountId) ?? "?"}`] as [string, string]]
      : [["Ví", accName(r.accountId) ?? accName(r.suggestedAccountId) ?? "Chọn ví"] as [string, string]]),
    ...(r.counterparty ? [["Người nợ", r.counterparty] as [string, string]] : []),
  ] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" role="dialog" aria-modal="true" aria-label="Nhập nhanh" onClick={onClose}>
      <div className="mx-auto w-full max-w-md rounded-t-3xl bg-bg p-4 pb-safe" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Nhập nhanh</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-11 place-items-center rounded-full active:bg-card"><X size={22} /></button>
        </div>
        <input autoFocus autoComplete="off" autoCorrect="off" name="quick-add-demo" enterKeyHint="done" value={text} onChange={(e) => { setText(e.target.value); setSaved(null); }} placeholder="VD: đi chợ 250k"
          className="min-h-12 w-full rounded-xl border border-border bg-card px-3 outline-none focus:border-brand" aria-label="Câu nhập nhanh" />
        {!r && (
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" onClick={() => setText(ex)} className="min-h-9 rounded-full border border-border bg-card px-3 text-sm text-muted active:bg-bg">{ex}</button>
            ))}
          </div>
        )}
        {r && (
          <dl className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 px-3 py-2 text-[15px]"><dt className="text-muted">{k}</dt><dd className="money text-right font-medium">{v}</dd></div>
            ))}
          </dl>
        )}
        {r?.needsConfirm && r.amount !== null && <p className="mt-2 text-sm text-warning" role="status">Số nhỏ hơn 1.000 — em hiểu là {formatVnd(r.amount)}. Đúng không ạ?</p>}
        {r?.openForm && <p className="mt-2 text-sm text-muted">Chưa thấy số tiền. Nhập thêm, ví dụ “{text.trim()} 50k”.</p>}
        {saved && <p className="mt-2 text-sm text-income" role="status">{saved}</p>}
        <Button className="mt-3 w-full" disabled={!r || r.amount === null} onClick={() => setSaved("Bản mẫu: giao dịch chưa được lưu. Lưu thật có ở Phase 4b.")}>Lưu giao dịch</Button>
      </div>
    </div>
  );
}
