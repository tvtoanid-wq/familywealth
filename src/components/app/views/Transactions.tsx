import { Search } from "lucide-react";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { TxRow, type TxNames } from "@/components/app/TxItem";
import type { LedgerTx } from "@/lib/core/ledger";

const WEEKDAY = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const dayTitle = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
};

export function TransactionsView({ txs, names, onDelete, editable, note }: {
  txs: LedgerTx[]; names: TxNames; onDelete?: (id: string) => Promise<{ ok: boolean; error?: string }>; editable: boolean; note?: string;
}) {
  const groups = new Map<string, LedgerTx[]>();
  for (const t of txs) groups.set(t.occurredOn, [...(groups.get(t.occurredOn) ?? []), t]);
  return (
    <>
      <h1 className="text-xl font-semibold">Thu chi</h1>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3"><Search size={18} className="text-muted" aria-hidden />
        <input aria-label="Tìm giao dịch" placeholder="Tìm theo ghi chú, danh mục…" className="min-h-11 flex-1 bg-transparent outline-none" /></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Lọc">
        {["Tháng này", "Tất cả ví", "Mọi loại", "Mọi người"].map((c, i) => (
          <button key={c} type="button" aria-pressed={i === 0} className={`min-h-9 shrink-0 rounded-full border px-3 text-sm ${i === 0 ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted"}`}>{c}</button>
        ))}
      </div>
      {txs.length === 0 && <Card className="text-center"><p className="font-medium">Chưa có giao dịch</p><p className="mt-1 text-sm text-muted">Bấm nút [+] ở giữa và gõ, ví dụ “đi chợ 250k”.</p></Card>}
      {[...groups].map(([day, list]) => {
        const net = list.reduce((s, t) => s + (t.type === "INCOME" || t.type === "REFUND" ? t.amount : t.type === "EXPENSE" ? -t.amount : 0), 0);
        return (
          <section key={day}>
            <div className="flex items-baseline justify-between px-1 text-sm text-muted"><h2 className="font-medium">{dayTitle(day)}</h2><Money amount={net} signed /></div>
            <Card className="mt-1 py-1"><ul className="divide-y divide-border">{list.map((t) => <TxRow key={t.id} t={t} names={names} onDelete={onDelete} canDelete={editable} />)}</ul></Card>
          </section>
        );
      })}
      {note && <p className="text-center text-xs text-muted">{note}</p>}
    </>
  );
}
