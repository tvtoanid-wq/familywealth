"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { TxRow, type TxNames } from "@/components/app/TxItem";
import type { LedgerTx, TxType } from "@/lib/core/ledger";
import { DEFAULT_FILTER, filterTxs, type TxFilter } from "@/lib/core/tx-filter";

const WEEKDAY = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const dayTitle = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
};
const TYPES: { v: "ALL" | TxType; t: string }[] = [{ v: "ALL", t: "Mọi loại" }, { v: "EXPENSE", t: "Chi" }, { v: "INCOME", t: "Thu" }, { v: "TRANSFER", t: "Chuyển khoản" }, { v: "REIMBURSEMENT", t: "Chi hộ" }, { v: "REFUND", t: "Hoàn tiền" }];
type Res = Promise<{ ok: boolean; error?: string }>;
const PAGE = 50;
const sel = "min-h-9 shrink-0 rounded-full border border-border bg-card px-3 text-sm";

export function TransactionsList({ txs, names, today, editable, onDelete, onEdit, note }: {
  txs: LedgerTx[]; names: TxNames; today: string; editable: boolean; onDelete?: (id: string) => Res; onEdit?: (id: string, p: { occurredOn: string; note: string }) => Res; note?: string;
}) {
  const [f, setF] = useState<TxFilter>(DEFAULT_FILTER);
  const [shown, setShown] = useState(PAGE);
  const all = useMemo(() => filterTxs(txs, f, today, names), [txs, f, today, names]);
  const list = all.slice(0, shown);
  const change = (nf: TxFilter) => { setF(nf); setShown(PAGE); };
  const groups = new Map<string, LedgerTx[]>();
  for (const t of list) groups.set(t.occurredOn, [...(groups.get(t.occurredOn) ?? []), t]);
  const accs = Object.entries(names.accounts);
  return (
    <>
      <h1 className="text-xl font-semibold">Thu chi</h1>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3"><Search size={18} className="text-muted" aria-hidden />
        <input aria-label="Tìm giao dịch" placeholder="Tìm theo ghi chú, danh mục, ví, số tiền…" value={f.q} onChange={(e) => change({ ...f, q: e.target.value })} className="min-h-11 flex-1 bg-transparent outline-none" /></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Lọc">
        <select aria-label="Thời gian" className={sel} value={f.period} onChange={(e) => change({ ...f, period: e.target.value as TxFilter["period"] })}><option value="month">Tháng này</option><option value="all">Tất cả</option></select>
        <select aria-label="Ví" className={sel} value={f.accountId} onChange={(e) => change({ ...f, accountId: e.target.value })}><option value="ALL">Tất cả ví</option>{accs.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
        <select aria-label="Loại" className={sel} value={f.type} onChange={(e) => change({ ...f, type: e.target.value as TxFilter["type"] })}>{TYPES.map((x) => <option key={x.v} value={x.v}>{x.t}</option>)}</select>
      </div>
      {list.length === 0 && <Card className="text-center"><p className="font-medium">{txs.length === 0 ? "Chưa có giao dịch" : "Không có giao dịch phù hợp"}</p><p className="mt-1 text-sm text-muted">{txs.length === 0 ? "Bấm nút [+] ở giữa và gõ, ví dụ “đi chợ 250k”." : "Thử bỏ bớt bộ lọc hoặc chọn “Tất cả”."}</p></Card>}
      {[...groups].map(([day, items]) => {
        const net = items.reduce((s, t) => s + (t.type === "INCOME" || t.type === "REFUND" ? t.amount : t.type === "EXPENSE" ? -t.amount : 0), 0);
        return (
          <section key={day}>
            <div className="flex items-baseline justify-between px-1 text-sm text-muted"><h2 className="font-medium">{dayTitle(day)}</h2><Money amount={net} signed /></div>
            <Card className="mt-1 py-1"><ul className="divide-y divide-border">{items.map((t) => <TxRow key={t.id} t={t} names={names} onDelete={onDelete} onEdit={onEdit} canDelete={editable} today={today} />)}</ul></Card>
          </section>
        );
      })}
      {all.length > shown && <button type="button" onClick={() => setShown(shown + PAGE)} className="min-h-11 w-full rounded-xl border border-border bg-card text-sm font-medium">Xem thêm ({all.length - shown} giao dịch)</button>}
      {note && <p className="text-center text-xs text-muted">{note}</p>}
    </>
  );
}
